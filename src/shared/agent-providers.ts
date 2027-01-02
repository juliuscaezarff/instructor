export const GROK_BUILD_PROVIDER = "grok-build"
export const GROK_BUILD_NAME = "Grok Build"

export type AcpAgentProvider = "codex" | typeof GROK_BUILD_PROVIDER
export type AgentProviderId = "claude-code" | AcpAgentProvider

export function getAcpAgentProviderFromModel(model: unknown): AcpAgentProvider | null {
  if (typeof model !== "string") return null
  const normalized = model.toLowerCase()
  if (normalized === GROK_BUILD_PROVIDER) return GROK_BUILD_PROVIDER
  if (normalized.includes("codex") || normalized.startsWith("gpt-")) return "codex"
  return null
}
