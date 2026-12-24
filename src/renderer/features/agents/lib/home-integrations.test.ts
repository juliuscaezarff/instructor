import { describe, expect, test } from "bun:test"
import { getHomeIntegrations, type HomeMcpGroup, type HomePlugin } from "./home-integrations"

const group = (projectPath: string | null, mcpServers: HomeMcpGroup["mcpServers"]): HomeMcpGroup => ({ groupName: projectPath || "Global", projectPath, mcpServers })
const plugin = (name: string, servers: string[] = [], isDisabled = false): HomePlugin => ({ name, source: `${name}@example`, isDisabled, components: { mcpServers: servers } })
const select = (connectionEvidence: "verified" | "configured", groups: HomeMcpGroup[], plugins: HomePlugin[] = []) => getHomeIntegrations({ connectionEvidence, projectPath: "C:\\Projects\\App", groups, plugins })

describe("home integrations", () => {
  test("respects project overrides and classifies authorization or failure separately", () => {
    const entries = select("verified", [
      group(null, [{ name: "Shared", status: "connected" }, { name: "Global", status: "connected" }]),
      group("c:/projects/app/", [{ name: "Shared", status: "failed" }, { name: "Local", status: "connected" }, { name: "Auth", status: "connected", needsAuth: true }]),
      group("c:/projects/elsewhere", [{ name: "Other", status: "connected" }]),
    ])
    expect(entries.map(({ name, availability, status }) => ({ name, availability, status }))).toEqual([
      { name: "Auth", availability: "other", status: "needs-auth" },
      { name: "Global", availability: "agent", status: "connected" },
      { name: "Local", availability: "agent", status: "connected" },
      { name: "Shared", availability: "other", status: "unavailable" },
    ])
  })

  test("shows enabled plugins as unconfirmed for any agent and deduplicates an associated MCP", () => {
    const entries = select("configured", [group(null, [{ name: "github", status: "connected" }])], [plugin("GitHub", ["github"]), plugin("Linear"), plugin("Disabled", [], true)])
    expect(entries).toEqual([
      { id: "mcp:github", name: "github", kind: "mcp", availability: "agent", status: "configured" },
      { id: "plugin:linear@example", name: "Linear", kind: "plugin", availability: "other", status: "enabled" },
    ])
  })

  test("uses provider-supplied evidence and never claims an unknown status is available", () => {
    const entries = select("configured", [group(null, [{ name: "Docs", status: "connected" }, { name: "Waiting", status: "pending" }, { name: "Off", status: "connected", config: { enabled: false } }])])
    expect(entries).toEqual([
      { id: "mcp:docs", name: "Docs", kind: "mcp", availability: "agent", status: "configured" },
      { id: "mcp:waiting", name: "Waiting", kind: "mcp", availability: "other", status: "unknown" },
    ])
  })

  test("preserves an associated plugin server's approval requirement without duplication", () => {
    const entries = select("verified", [group(null, [{ name: "linear", status: "pending-approval" }])], [plugin("Linear", ["linear"])])
    expect(entries).toEqual([{ id: "mcp:linear", name: "linear", kind: "mcp", availability: "other", status: "pending-approval" }])
  })

  test("returns no entries without a project or eligible data", () => {
    expect(getHomeIntegrations({ connectionEvidence: "configured", projectPath: "", groups: [group(null, [{ name: "Docs", status: "connected" }])], plugins: [] })).toEqual([])
    expect(select("configured", [], [])).toEqual([])
  })

  test("keeps case-sensitive project paths distinct", () => {
    const entries = getHomeIntegrations({ connectionEvidence: "verified", projectPath: "/projects/App", groups: [group("/projects/app", [{ name: "Wrong project", status: "connected" }])], plugins: [] })
    expect(entries).toEqual([])
  })

  test("shows GitHub CLI authentication as an environment integration", () => {
    expect(getHomeIntegrations({ connectionEvidence: "configured", projectPath: "/project", groups: [], plugins: [], githubCliAuthenticated: true })).toEqual([
      { id: "github-cli", name: "GitHub", kind: "github-cli", availability: "other", status: "authenticated" },
    ])
  })

  test("combines GitHub MCP and CLI status without duplicating icons", () => {
    const entries = getHomeIntegrations({ connectionEvidence: "configured", projectPath: "/project", groups: [group(null, [{ name: "github", status: "connected" }])], plugins: [], githubCliAuthenticated: true })
    expect(entries).toEqual([{ id: "mcp:github", name: "github", kind: "mcp", availability: "agent", status: "configured", githubCliAuthenticated: true }])
  })
})
