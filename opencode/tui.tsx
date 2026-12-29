/** @jsxImportSource @opentui/solid */
// TUI half: the plan in the sidebar, its comments and "Start the plan".
import type { TuiPlugin, TuiPluginModule } from "@opencode-ai/plugin/tui"
import { createSignal, For, Show } from "solid-js"
import { clearPlan, linesOf, moveNotes, type Notes, readPlan, titleOf } from "./plan.ts"
import { textFor } from "./text.ts"

const POLL_MS = 1000

const tui: TuiPlugin = async (api, options) => {
  const text = textFor(options)
  const [plan, setPlan] = createSignal({ sessionID: "", body: "" })
  const [notes, setNotes] = createSignal<Notes>({})
  // Comments of the sessions not on screen, so coming back to one finds them.
  const saved = new Map<string, { body: string; notes: Notes }>()

  const current = () => {
    const route = api.route.current
    return route.name === "session" ? String(route.params?.sessionID ?? "") : ""
  }

  function refresh() {
    const sessionID = current()
    if (!sessionID) return
    const before = plan()
    const body = readPlan(sessionID)
    if (before.sessionID === sessionID && before.body === body) return
    const same = before.sessionID === sessionID
    if (!same && before.sessionID) saved.set(before.sessionID, { body: before.body, notes: notes() })
    const past = same ? { body: before.body, notes: notes() } : (saved.get(sessionID) ?? { body: "", notes: {} })
    setNotes(moveNotes(past.body, body, past.notes))
    setPlan({ sessionID, body })
    if (same && body !== "" && titleOf(before.body) !== titleOf(body)) api.ui.toast({ message: text.ready, variant: "info" })
  }

  // Goes out with the agent and model in use; a busy session takes it into the running turn.
  async function send(sessionID: string, message: string, begin = false) {
    try {
      const last = api.state.session.messages(sessionID).findLast((m) => m.role === "user")
      const user = last?.role === "user" ? last : undefined
      // The read-only `plan` agent cannot carry the plan out.
      const agent = begin && user?.agent === "plan" ? "build" : user?.agent
      const { error } = await api.client.session.promptAsync({
        sessionID,
        agent,
        model: user && { providerID: user.model.providerID, modelID: user.model.modelID },
        parts: [{ type: "text", text: message }],
      })
      if (error) throw error
      return true
    } catch {
      api.ui.toast({ message: text.failed, variant: "error" })
      return false
    }
  }

  function comment(sessionID: string, line: string, at: number) {
    // The plan may change while the comment is typed: find the line again, the nearest with the same text.
    const find = () => {
      if (plan().sessionID !== sessionID) return -1
      const same = linesOf(plan().body).flatMap((l, k) => (l === line ? [k] : []))
      return same.sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0] ?? -1
    }
    const before = notes()[find()] ?? ""
    api.ui.dialog.replace(() => (
      <api.ui.DialogPrompt
        title={line.trim()}
        placeholder={text.placeholder}
        value={before}
        onCancel={() => api.ui.dialog.clear()}
        onConfirm={async (value) => {
          api.ui.dialog.clear()
          const note = value.trim()
          if (note === before) return
          const sent = await send(sessionID, note === "" ? text.discard(line.trim()) : text.comment(line.trim(), note))
          const i = find()
          if (!sent || i < 0) return
          const next = { ...notes() }
          if (note === "") delete next[i]
          else next[i] = note
          setNotes(next)
        }}
      />
    ))
  }

  async function begin(sessionID: string) {
    if (await send(sessionID, text.begin, true)) setNotes({})
  }

  // The same actions from the keyboard, also where the sidebar is hidden.
  function openList() {
    refresh()
    const { sessionID, body } = plan()
    if (!current() || body === "") return api.ui.toast({ message: text.none, variant: "info" })
    const lines = linesOf(body)
    api.ui.dialog.replace(() => (
      <api.ui.DialogSelect<number>
        title={text.title}
        options={[
          ...lines.flatMap((line, i) =>
            line.trim() === "" ? [] : [{ title: line, value: i, description: notes()[i] && `💬 ${notes()[i]}` }],
          ),
          { title: `▶ ${text.start}`, value: lines.length },
        ]}
        onSelect={({ value }) => {
          if (value < lines.length) return comment(sessionID, lines[value]!, value)
          api.ui.dialog.clear()
          void begin(sessionID)
        }}
      />
    ))
  }

  api.keymap.registerLayer({
    commands: [
      {
        name: "plan-lateral.open",
        title: text.command,
        category: "Plan",
        namespace: "palette",
        slashName: "plan-lateral",
        run: openList,
      },
      {
        name: "plan-lateral.clear",
        title: text.clearCommand,
        category: "Plan",
        namespace: "palette",
        slashName: "plan-lateral-clear",
        run() {
          const sessionID = current()
          const had = sessionID !== "" && clearPlan(sessionID)
          refresh()
          api.ui.toast({ message: had ? text.cleared : text.none, variant: "info" })
        },
      },
    ],
  })

  api.slots.register({
    order: 50,
    slots: {
      sidebar_content(ctx, props) {
        const theme = () => ctx.theme.current
        const body = () => (plan().sessionID === props.session_id ? plan().body : "")
        return (
          <Show when={body() !== ""}>
            <box flexDirection="column">
              <For each={linesOf(body())}>
                {(line, i) => (
                  <box flexDirection="column" onMouseUp={() => line.trim() !== "" && comment(props.session_id, line, i())}>
                    <text fg={line.startsWith("#") ? theme().text : theme().textMuted}>
                      {line.startsWith("#") ? <b>{line}</b> : line || " "}
                    </text>
                    <Show when={notes()[i()]}>
                      <text fg={theme().warning}>  💬 {notes()[i()]}</text>
                    </Show>
                  </box>
                )}
              </For>
              <box marginTop={1} onMouseUp={() => void begin(props.session_id)}>
                <text fg={theme().primary}>
                  <b>▶ {text.start}</b>
                </text>
              </box>
              <text fg={theme().textMuted}>{text.hint}</text>
            </box>
          </Show>
        )
      },
    },
  })

  const timer = setInterval(() => {
    try {
      refresh()
    } catch {
      // the file changed while being read: the next tick tries again
    }
  }, POLL_MS)
  api.lifecycle.onDispose(() => clearInterval(timer))
}

export default { id: "plan-lateral", tui } satisfies TuiPluginModule
