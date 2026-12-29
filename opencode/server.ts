// Server half: the tools the agent writes the plan with, and the instruction to use them.
import type { Plugin, PluginModule } from "@opencode-ai/plugin"
import { z } from "zod"
import { clearPlan, editPlan, readPlan, writePlan } from "./plan.ts"
import { textFor } from "./text.ts"

// What `tool` from "@opencode-ai/plugin" does; importing it would install that whole package.
const tool = ((input) => input) as typeof import("@opencode-ai/plugin").tool

const server: Plugin = async ({ client }, options) => {
  const text = textFor(options)
  const subagent = new Map<string, boolean>()

  // A subagent's session has no sidebar of its own, so it gets no instruction.
  async function isSubagent(id: string) {
    const known = subagent.get(id)
    if (known !== undefined) return known
    const { data } = await client.session.get({ path: { id } })
    if (!data) return false
    subagent.set(id, Boolean(data.parentID))
    return Boolean(data.parentID)
  }

  return {
    "experimental.chat.system.transform": async ({ sessionID }, output) => {
      if (sessionID && !(await isSubagent(sessionID).catch(() => false))) output.system.push(text.system)
    },
    event: async ({ event }) => {
      if (event.type !== "session.deleted") return
      subagent.delete(event.properties.info.id)
      clearPlan(event.properties.info.id)
    },
    tool: {
      plan_panel_write: tool({
        description:
          "Write the work plan shown in the user's sidebar, replacing the one there. Only for a new plan; use plan_panel_edit for corrections.",
        args: { content: z.string().describe("The whole plan: a title line and short Markdown lines, no tables") },
        async execute({ content }, { sessionID }) {
          writePlan(sessionID, content)
          return "The plan is in the sidebar."
        },
      }),
      plan_panel_edit: tool({
        description: "Correct lines of the plan in the user's sidebar by replacing text that occurs exactly once in it.",
        args: {
          oldText: z.string().describe("Exact text to replace"),
          newText: z.string().describe("Text to put in its place"),
        },
        async execute({ oldText, newText }, { sessionID }) {
          const body = editPlan(readPlan(sessionID), oldText, newText)
          writePlan(sessionID, body)
          return `The plan now reads:\n${body}`
        },
      }),
      plan_panel_clear: tool({
        description: "Empty the plan in the user's sidebar, once its last step is finished and verified.",
        args: {},
        async execute(_, { sessionID }) {
          return clearPlan(sessionID) ? "Plan cleared." : "There was no plan."
        },
      }),
    },
  }
}

export default { id: "plan-lateral", server } satisfies PluginModule
