export type HomeMcpServer = {
  name: string
  status: string
  needsAuth?: boolean
  config?: unknown
}

export type HomeMcpGroup = {
  groupName: string
  projectPath: string | null
  mcpServers: readonly HomeMcpServer[]
}

export type HomePlugin = {
  name: string
  source: string
  isDisabled: boolean
  components: { mcpServers: readonly string[] }
}

export type HomeIntegration = {
  id: string
  name: string
  kind: "mcp" | "plugin" | "github-cli"
  availability: "agent" | "other"
  status: "connected" | "configured" | "enabled" | "authenticated" | "needs-auth" | "pending-approval" | "unavailable" | "unknown"
  githubCliAuthenticated?: boolean
}

function normalizePath(path: string): string {
  const normalized = path.trim().replace(/\\/g, "/").replace(/\/+$/, "") || "/"
  return /^(?:[a-z]:(?:\/|$)|\/\/)/i.test(normalized) ? normalized.toLowerCase() : normalized
}

/** Select only integrations applicable to this provider and project. */
export function getHomeIntegrations({ connectionEvidence, projectPath, groups, plugins, githubCliAuthenticated = false }: {
  connectionEvidence: "verified" | "configured"
  projectPath: string
  groups: readonly HomeMcpGroup[]
  plugins: readonly HomePlugin[]
  githubCliAuthenticated?: boolean
}): HomeIntegration[] {
  if (!projectPath) return []
  const project = normalizePath(projectPath)
  const globalGroups = groups.filter(group => group.projectPath === null)
  const projectGroups = groups.filter(group => group.projectPath && normalizePath(group.projectPath) === project)
  const effective = new Map<string, HomeMcpServer>()

  // A project-specific server replaces the global server, even when disabled.
  for (const group of [...globalGroups, ...projectGroups]) {
    for (const server of group.mcpServers) {
      const key = server.name.trim().toLowerCase()
      if (key) effective.set(key, server)
    }
  }

  const entries: HomeIntegration[] = []
  for (const [key, server] of effective) {
    const config = server.config && typeof server.config === "object" ? server.config as { enabled?: unknown } : undefined
    if (config?.enabled === false) continue
    const status = server.needsAuth || server.status === "needs-auth" ? "needs-auth"
      : server.status === "pending-approval" ? "pending-approval"
      : server.status === "connected" ? (connectionEvidence === "verified" ? "connected" : "configured")
      : server.status === "failed" ? "unavailable" : "unknown"
    entries.push({ id: `mcp:${key}`, name: server.name.trim(), kind: "mcp", availability: status === "connected" || status === "configured" ? "agent" : "other", status })
  }

  // Enabled plugins alone do not establish availability for any agent. Match
  // a known server to avoid duplicates while keeping its actual status.
  const claimedNames = new Set(entries.map(entry => entry.name.toLowerCase()))
  for (const plugin of plugins) {
    const name = plugin.name.trim()
    const key = name.toLowerCase()
    if (plugin.isDisabled || !key || claimedNames.has(key)) continue
    if (plugin.components.mcpServers.some(server => claimedNames.has(server.trim().toLowerCase()))) continue
    entries.push({ id: `plugin:${plugin.source.toLowerCase()}`, name, kind: "plugin", availability: "other", status: "enabled" })
    claimedNames.add(key)
  }

  if (githubCliAuthenticated) {
    const github = entries.find(entry => entry.name.toLowerCase() === "github")
    if (github) github.githubCliAuthenticated = true
    else entries.push({ id: "github-cli", name: "GitHub", kind: "github-cli", availability: "other", status: "authenticated" })
  }

  return entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
}
