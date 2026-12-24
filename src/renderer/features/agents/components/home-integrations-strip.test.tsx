import { describe, expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { HomeIntegrationsStrip } from "./home-integrations-strip"
import type { HomeIntegration } from "../lib/home-integrations"

describe("home integrations strip", () => {
  test("does not render for an empty list", () => {
    expect(renderToStaticMarkup(<HomeIntegrationsStrip agentName="Codex" integrations={[]} onDismiss={() => {}} />)).toBe("")
  })

  test("exposes an accessible count and an overflow indicator", () => {
    const entries: HomeIntegration[] = Array.from({ length: 6 }, (_, index) => ({ id: `mcp:${index}`, name: `Server ${index}`, kind: "mcp", availability: "agent", status: "configured" }))
    const html = renderToStaticMarkup(<HomeIntegrationsStrip agentName="Codex" integrations={entries} onDismiss={() => {}} />)
    expect(html).toContain('aria-label="View 6 integrations"')
    expect(html).toContain('aria-label="Hide integrations"')
    expect(html).toContain("+2")
  })
})
