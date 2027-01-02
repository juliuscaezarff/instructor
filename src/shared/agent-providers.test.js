import { describe, expect, it } from "bun:test"
import { GROK_BUILD_PROVIDER, getAcpAgentProviderFromModel } from "./agent-providers"

describe("stored agent provider routing", () => {
  it("routes the Grok Build model marker through ACP", () => {
    expect(getAcpAgentProviderFromModel(GROK_BUILD_PROVIDER)).toBe(GROK_BUILD_PROVIDER)
  })

  it("recognizes Codex chats saved with legacy and current model IDs", () => {
    expect(getAcpAgentProviderFromModel("codex-mini-latest")).toBe("codex")
    expect(getAcpAgentProviderFromModel("gpt-6.2-astra/high")).toBe("codex")
  })

  it("leaves other providers and missing metadata to the caller's default", () => {
    expect(getAcpAgentProviderFromModel("sonnet")).toBeNull()
    expect(getAcpAgentProviderFromModel(undefined)).toBeNull()
  })
})
