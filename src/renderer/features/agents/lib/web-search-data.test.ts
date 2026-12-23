import { describe, expect, it } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { getWebSearchMessageSources, getWebSearchSources, normalizeWebSearchPart } from "./web-search-data"
import { AgentWebSearchCollapsible } from "../ui/agent-web-search-collapsible"
import { WebSearchCitation } from "../../../components/ui/web-search"

describe("web search tool data", () => {
  it("normalizes Codex ACP searches without changing local searches", () => {
    const part = { type: "tool-acp.acp_provider_agent_dynamic_tool", input: { toolName: "Web search: current weather", args: { type: "webSearch", query: "current weather" } } }
    expect(normalizeWebSearchPart(part)).toMatchObject({ type: "tool-WebSearch", input: { query: "current weather" } })
    const local = { type: "tool-acp.acp_provider_agent_dynamic_tool", input: { toolName: "Search source files", args: { pattern: "weather" } } }
    expect(normalizeWebSearchPart(local)).toBe(local)
  })

  it("recognizes web search events when the tool name and displayed title differ", () => {
    const parts = [
      { type: "tool-Web search", input: { toolName: "acp_provider_agent_dynamic_tool", args: { query: "first query" } } },
      { type: "tool-acp.acp_provider_agent_dynamic_tool", input: { toolName: "web_search", args: { query: "second query" } } },
      { type: "tool-Web search", input: "{" },
    ]
    const normalized = parts.map(normalizeWebSearchPart)
    expect(normalized.map((part) => part.type)).toEqual(["tool-WebSearch", "tool-WebSearch", "tool-WebSearch"])
    expect(normalized[0].input.query).toBe("first query")
    expect(normalized[1].input.query).toBe("second query")
    expect(getWebSearchMessageSources([...normalized, { type: "text", text: "[Source](https://example.com)" }]))
      .toHaveLength(1)
  })

  it("reads and deduplicates actual search results from structured and text output", () => {
    expect(getWebSearchSources({ results: [{ title: "Example", url: "https://example.com" }, { content: [{ text: "[Example](https://example.com/) and [Docs](https://docs.example.com/a)" }] }] }))
      .toEqual([{ id: "https://example.com/", url: "https://example.com/", title: "Example" }, { id: "https://docs.example.com/a", url: "https://docs.example.com/a", title: "Docs" }])
  })

  it("does not invent sources or accept non-web links", () => {
    expect(getWebSearchSources({ results: [{ title: "Bad", url: "javascript:alert(1)" }] })).toEqual([])
    expect(getWebSearchSources(null)).toEqual([])
    expect(getWebSearchMessageSources([{ type: "text", text: "[Link](https://example.com)" }])).toEqual([])
  })

  it("preserves parentheses in cited URLs without adding a truncated duplicate", () => {
    expect(getWebSearchSources("[Article](https://example.com/wiki/Test_(example))"))
      .toEqual([{ id: "https://example.com/wiki/Test_(example)", url: "https://example.com/wiki/Test_(example)", title: "Article" }])
  })

  it("does not block on an unfinished streamed markdown link", () => {
    const modulePath = fileURLToPath(new URL("./web-search-data.ts", import.meta.url))
    const script = `import { getWebSearchSources } from ${JSON.stringify(modulePath)}; getWebSearchSources('[Source](https://' + 'a'.repeat(20000) + ' '); getWebSearchSources('https://example.com/' + ')'.repeat(20000));`
    const result = spawnSync(process.execPath, ["--eval", script], { timeout: 3000 })
    expect(result.error).toBeUndefined()
    expect(result.status).toBe(0)
  })

  it("keeps the loading state between searches while the turn is running", () => {
    const html = renderToStaticMarkup(React.createElement(AgentWebSearchCollapsible, {
      parts: [{ state: "result", input: { query: "first query" } }],
      sources: [],
      chatStatus: "streaming",
      turnInProgress: true,
    }))
    expect(html).toContain('data-status="searching"')
    expect(html).not.toContain("Searched web")
  })

  it("shows an honest completion label when a provider returns no sources", () => {
    const html = renderToStaticMarkup(React.createElement(AgentWebSearchCollapsible, {
      parts: [{ state: "result", input: { query: "weather" }, result: [] }],
      sources: [],
      chatStatus: "ready",
    }))
    expect(html).toContain("Searched web")
    expect(html).not.toContain("Searched 0 sites")
  })

  it("shows real source counts and a failure state", () => {
    const render = (part: unknown, sources = [] as ReturnType<typeof getWebSearchSources>) => renderToStaticMarkup(React.createElement(AgentWebSearchCollapsible, {
      parts: [part],
      sources,
      chatStatus: "ready",
    }))
    const sources = getWebSearchSources({ results: [{ title: "Example", url: "https://example.com" }] })
    const html = render({ state: "result" }, sources)
    expect(html).toContain("1 source found")
    expect(html).toContain('href="https://example.com/"')
    expect(render({ state: "output-error" })).toContain("Web search failed")
  })

  it("merges multiple searches and answer citations without collecting links from code", () => {
    const parts = [
      { type: "tool-WebSearch", output: null },
      { type: "tool-WebSearch", output: { results: [{ title: "Docs", url: "https://docs.example.com" }] } },
      { type: "text", text: "[Official site](https://example.com) and [Docs](https://docs.example.com). `https://code.example.com`\n```\nhttps://hidden.example.com\n```" },
    ]
    const sources = getWebSearchMessageSources(parts)
    expect(sources.map((source) => source.url)).toEqual(["https://docs.example.com/", "https://example.com/"])
    const html = renderToStaticMarkup(React.createElement(WebSearchCitation, { source: sources[1]! }))
    expect(html).toContain('data-slot="web-search-citation"')
    expect(html).toContain('href="https://example.com/"')
  })
})
