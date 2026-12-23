import { describe, expect, it } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { formatActivityDuration, groupActivityParts, summarizeToolActivity } from "./activity-summary"
import { AgentActivityGroup, AgentActivitySteps } from "../ui/agent-activity-steps"

describe("chat activity summaries", () => {
  it("formats only recorded, valid durations", () => {
    expect(formatActivityDuration(131_000)).toBe("2m 11s")
    expect(formatActivityDuration(60_000)).toBe("1m")
    expect(formatActivityDuration(undefined)).toBeNull()
    expect(formatActivityDuration(-1)).toBeNull()
  })

  it("summarizes tool events without inventing file counts", () => {
    expect(summarizeToolActivity([
      { type: "tool-Edit" },
      { type: "tool-Write" },
      { type: "tool-Bash" },
      { type: "exploring-group", parts: [{ type: "tool-Read" }, { type: "tool-Grep" }] },
    ])).toBe("2 file edits · 1 command · 2 actions")
  })

  it("keeps text between consecutive activity groups in order", () => {
    const parts = [{ type: "tool-Bash" }, { type: "tool-Edit" }, { type: "text" }, { type: "tool-Read" }]
    expect(groupActivityParts(parts)).toEqual([
      { kind: "activity", parts: parts.slice(0, 2) },
      { kind: "content", part: parts[2] },
      { kind: "activity", parts: parts.slice(3) },
    ])
  })

  it("keeps a web search in the activity sequence instead of grouping it as a command", () => {
    const parts = [{ type: "text" }, { type: "tool-WebSearch" }, { type: "tool-Bash" }]
    expect(groupActivityParts(parts)).toEqual([
      { kind: "content", part: parts[0] },
      { kind: "content", part: parts[1] },
      { kind: "activity", parts: [parts[2]] },
    ])
  })

  it("renders compact keyboard-accessible disclosures with real duration and activity", () => {
    const steps = renderToStaticMarkup(React.createElement(AgentActivitySteps, { stepsCount: 2, durationMs: 131_000, children: "Details" }))
    const group = renderToStaticMarkup(React.createElement(AgentActivityGroup, { label: "1 command", children: "Command" }))
    expect(steps).toContain("Worked for 2m 11s")
    expect(steps).toContain('aria-expanded="false"')
    expect(group).toContain("1 command")
    expect(group).toContain('aria-expanded="false"')
  })
})
