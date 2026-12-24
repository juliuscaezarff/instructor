import { describe, expect, test } from "bun:test"
import { groupAdjacentEdits } from "./edit-groups"

const edit = (path: string) => ({ type: "tool-Edit", state: "output-available", input: { file_path: path }, output: { success: true } })

describe("groupAdjacentEdits", () => {
  test("groups only consecutive completed edits and retains event order", () => {
    const first = edit("src/a.ts")
    const second = edit("src/b.ts")
    const text = { type: "text" }
    const last = edit("src/c.ts")
    expect(groupAdjacentEdits([first, second, text, last])).toEqual([{ type: "edit-group", parts: [first, second] }, text, last])
  })

  test("keeps failures, pending edits and plan files out of groups", () => {
    const failed = { ...edit("src/a.ts"), output: { success: false } }
    const pending = { ...edit("src/b.ts"), state: "input-available" }
    const plan = edit("docs/plan.md")
    const windowsPlan = edit("C:\\projects\\docs\\plan.md")
    const done = edit("src/c.ts")
    expect(groupAdjacentEdits([failed, pending, plan, windowsPlan, done])).toEqual([failed, pending, plan, windowsPlan, done])
  })

  test("does not expose nested tool calls through a top-level edit group", () => {
    const nested = { ...edit("src/nested.ts"), toolCallId: "nested" }
    const first = edit("src/a.ts")
    const second = edit("src/b.ts")
    expect(groupAdjacentEdits([first, nested, second], new Set(["nested"]))).toEqual([first, nested, second])
  })
})
