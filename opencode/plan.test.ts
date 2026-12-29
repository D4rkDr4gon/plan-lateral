import assert from "node:assert/strict"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { clearPlan, editPlan, moveNotes, planFile, readPlan, writePlan } from "./plan.ts"

process.env.XDG_STATE_HOME = mkdtempSync(join(tmpdir(), "plan-lateral-"))

test("each session has its own plan", () => {
  writePlan("ses_a", "# A")
  writePlan("ses_b", "# B")
  assert.equal(clearPlan("ses_a"), true)
  assert.equal(clearPlan("ses_a"), false)
  assert.equal(readPlan("ses_a"), "")
  assert.equal(readPlan("ses_b"), "# B")
  assert.throws(() => planFile("../x"))
})

test("an edit needs text that occurs once, and takes $ literally", () => {
  assert.equal(editPlan("# A\n- one", "one", "$& two"), "# A\n- $& two")
  assert.throws(() => editPlan("a a", "a", "b"))
  assert.throws(() => editPlan("a", "", "b"))
})

test("comments follow their line, and leave with it or with the plan", () => {
  const before = "# A\n- one\n- two"
  assert.deepEqual(moveNotes(before, "# A\n- new\n- one fixed\n- two", { 1: "x", 2: "y" }), { 3: "y" })
  assert.deepEqual(moveNotes(before, "# B\n- one\n- two", { 1: "x" }), {})
})
