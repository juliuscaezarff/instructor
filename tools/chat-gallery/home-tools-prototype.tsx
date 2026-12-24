import { useMemo, useState } from "react"
import { ArrowUp, ChevronDown } from "lucide-react"
import { HomeIntegrationsStrip } from "../../src/renderer/features/agents/components/home-integrations-strip"
import { getHomeIntegrations, type HomeMcpGroup, type HomePlugin } from "../../src/renderer/features/agents/lib/home-integrations"
import "./home-tools-prototype.css"

const groups: HomeMcpGroup[] = [{ groupName: "Global", projectPath: null, mcpServers: [{ name: "GitHub", status: "connected" }, { name: "Documentation", status: "connected" }, { name: "Unavailable", status: "needs-auth" }] }]
const plugins: HomePlugin[] = [{ name: "Linear", source: "linear@demo", isDisabled: false, components: { mcpServers: [] } }]

/** Uses the production strip and selection logic with fictional data. */
export function HomeToolsPrototype() {
  const [visible, setVisible] = useState(true)
  const [provider, setProvider] = useState<"claude-code" | "codex" | "future">("codex")
  const integrations = useMemo(() => getHomeIntegrations({ connectionEvidence: provider === "claude-code" ? "verified" : "configured", projectPath: "/demo", groups: provider === "future" ? [] : provider === "codex" ? [{ ...groups[0], mcpServers: groups[0].mcpServers.filter(server => server.name !== "GitHub") }] : groups, plugins, githubCliAuthenticated: true }), [provider])
  return <div className="home-tools-example">
    <div className="demo-actions"><button type="button" aria-pressed={provider === "claude-code"} onClick={() => setProvider("claude-code")}>Claude · exemplo</button><button type="button" aria-pressed={provider === "codex"} onClick={() => setProvider("codex")}>Codex · exemplo</button><button type="button" aria-pressed={provider === "future"} onClick={() => setProvider("future")}>Outro agente · exemplo</button></div>
    <div className={visible ? "home-tools-integrations-surface" : undefined}>
    <div className="home-tools-composer">
      <label className="home-tools-label" htmlFor="home-tools-example-input">Mensagem de exemplo</label>
      <textarea id="home-tools-example-input" placeholder="Plan, @ for context, / for commands" rows={2} />
      <div className="home-tools-controls"><span>∞ &nbsp;Agent <ChevronDown /></span><span>◉ &nbsp;Modelo <ChevronDown /></span><button type="button" disabled aria-label="Enviar exemplo"><ArrowUp /></button></div>
    </div>
    {visible && <HomeIntegrationsStrip agentName={provider === "codex" ? "Codex" : provider === "claude-code" ? "Claude Code" : "Outro agente"} integrations={integrations} onDismiss={() => setVisible(false)} />}
    </div>
    {!visible && <button type="button" className="home-tools-restore" onClick={() => setVisible(true)}>Mostrar faixa novamente</button>}
    <p className="home-tools-project">◉ &nbsp; Instructor <ChevronDown /> <span>▣ &nbsp; Local <ChevronDown /></span></p>
    <p className="home-tools-disclaimer">Dados fictícios para avaliar o visual; o aplicativo usa suas integrações reais.</p>
  </div>
}
