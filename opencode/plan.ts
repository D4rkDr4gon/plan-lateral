// The plan file and what both halves of the plugin (server and TUI) know about it.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"

// One file per session, so a session never shows or overwrites another one's plan.
export function planFile(sessionID: string) {
  if (!/^[\w-]+$/.test(sessionID)) throw new Error("Invalid session id")
  const state = process.env.XDG_STATE_HOME || join(homedir(), ".local", "state")
  return join(state, "opencode-plan-lateral", `${sessionID}.md`)
}

export function readPlan(sessionID: string) {
  const file = planFile(sessionID)
  if (!existsSync(file)) return ""
  const body = readFileSync(file, "utf8")
  return body.trim() === "" ? "" : body
}

export function writePlan(sessionID: string, body: string) {
  const file = planFile(sessionID)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, body)
}

export function clearPlan(sessionID: string) {
  const had = readPlan(sessionID) !== ""
  rmSync(planFile(sessionID), { force: true })
  return had
}

// Replaces text that must occur exactly once.
export function editPlan(body: string, oldText: string, newText: string) {
  const times = oldText === "" ? 0 : body.split(oldText).length - 1
  if (times !== 1) throw new Error(`oldText must occur exactly once in the plan; it occurs ${times} times`)
  return body.replace(oldText, () => newText)
}

export const linesOf = (body: string) => body.split("\n")
export const titleOf = (body: string) => linesOf(body).find((l) => l.trim() !== "")?.trim() ?? ""

export type Notes = Record<number, string>

// Within one plan, a comment follows its line to the nearest one with the same text; a corrected line drops it.
export function moveNotes(before: string, now: string, notes: Notes): Notes {
  if (now === "" || titleOf(before) !== titleOf(now)) return {}
  const old = linesOf(before)
  const lines = linesOf(now)
  const moved: Notes = {}
  for (const [key, note] of Object.entries(notes)) {
    const i = Number(key)
    const same = lines.flatMap((l, k) => (l === old[i] ? [k] : []))
    const k = same.sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0]
    if (k !== undefined) moved[k] = note
  }
  return moved
}
