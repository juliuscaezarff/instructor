import { Component, useMemo, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { Provider as JotaiProvider } from "jotai"
import { TooltipProvider } from "../../src/renderer/components/ui/tooltip"
import { MemoizedMarkdown } from "../../src/renderer/components/chat-markdown-renderer"
import { TextShimmer } from "../../src/renderer/components/ui/text-shimmer"
import { CodeBlock } from "../../src/renderer/components/ui/code-block-clean"
import { AgentActivityGroup, AgentActivitySteps } from "../../src/renderer/features/agents/ui/agent-activity-steps"
import { AgentContextIndicator } from "../../src/renderer/features/agents/ui/agent-context-indicator"
import { AgentFileItem } from "../../src/renderer/features/agents/ui/agent-file-item"
import { AgentImageItem } from "../../src/renderer/features/agents/ui/agent-image-item"
import { AgentPastedTextItem } from "../../src/renderer/features/agents/ui/agent-pasted-text-item"
import { AgentQueueIndicator } from "../../src/renderer/features/agents/ui/agent-queue-indicator"
import { AgentTextContextItem } from "../../src/renderer/features/agents/ui/agent-text-context-item"
import { AgentThinkingTool } from "../../src/renderer/features/agents/ui/agent-thinking-tool"
import { AgentUserMessageBubble } from "../../src/renderer/features/agents/ui/agent-user-message-bubble"
import { AgentWebSearchCollapsible } from "../../src/renderer/features/agents/ui/agent-web-search-collapsible"
import { UserMessageActions } from "../../src/renderer/features/agents/ui/user-message-actions"
import { VoiceWaveIndicator } from "../../src/renderer/features/agents/ui/voice-wave-indicator"
import { ChatTitleEditor } from "../../src/renderer/features/agents/ui/chat-title-editor"
import { ExplorePrototype, FileEditPrototype, McpPrototype, PlanPrototype, QuestionPrototype, TerminalPrototype, TodoPrototype, ToolPrototype } from "./ai-work-prototypes"
import { HomeToolsPrototype } from "./home-tools-prototype"
import "../../src/renderer/styles/globals.css"
import "./gallery.css"

type Category = "Home" | "Mensagens" | "Trabalho da IA" | "Elementos de apoio"
type Entry = { title: string; description: string; category: Category; file: string; refined?: boolean; prototype?: boolean; content: ReactNode; wide?: boolean }

class PreviewBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() { return this.state.error ? <span className="text-xs text-muted-foreground">Este componente precisa do contexto do aplicativo para ser exibido.</span> : this.props.children }
}

const sources = [
  { id: "react", title: "Documentação do React", url: "https://react.dev/" },
  { id: "vite", title: "Guia de introdução ao Vite", url: "https://vite.dev/" },
  { id: "ts", title: "TypeScript para projetos", url: "https://www.typescriptlang.org/" },
  { id: "mdn", title: "Referência para desenvolvedores", url: "https://developer.mozilla.org/" },
]
const exampleImage = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190"><rect width="320" height="190" fill="#252b34"/><circle cx="232" cy="49" r="21" fill="#d6b985"/><path d="M0 165 75 85l53 52 50-57 142 110H0Z" fill="#557b76"/></svg>')}`

function SearchExample() {
  const [loading, setLoading] = useState(false)
  return <><div className="demo-actions"><button type="button" aria-pressed={!loading} onClick={() => setLoading(false)}>Concluída</button><button type="button" aria-pressed={loading} onClick={() => setLoading(true)}>Carregando</button></div><AgentWebSearchCollapsible parts={[{ type: "tool-WebSearch", state: loading ? "input-available" : "output-available", input: { query: "componentes de interface" } }]} sources={loading ? [] : sources} chatStatus={loading ? "streaming" : "ready"} turnInProgress={loading} /></>
}

function TitleExample() {
  const [title, setTitle] = useState("Revisão do projeto")
  return <ChatTitleEditor name={title} hasMessages onSave={async value => setTitle(value)} />
}

function App() {
  const [filter, setFilter] = useState("Home")
  const [query, setQuery] = useState("")
  const entries: Entry[] = [
    { title: "Ferramentas no input da home", description: "Prévia da faixa de ferramentas disponíveis abaixo do input, com dados fictícios.", category: "Home", file: "home-tools-prototype.tsx · prévia local", prototype: true, wide: true, content: <HomeToolsPrototype /> },
    { title: "Mensagem do usuário", description: "Balão, horário e ação de copiar.", category: "Mensagens", file: "agent-user-message-bubble.tsx · user-message-actions.tsx", refined: true, content: <div className="group/user-message"><AgentUserMessageBubble messageId="exemplo" textContent="Pode revisar os componentes do chat?" /><UserMessageActions text="Pode revisar os componentes do chat?" createdAt="2026-01-01T14:32:00" isMobile={false} /></div> },
    { title: "Markdown da resposta", description: "Texto, ênfase, lista, link e código em uma resposta.", category: "Mensagens", file: "chat-markdown-renderer.tsx", content: <MemoizedMarkdown id="example-markdown" content={'Vou revisar os componentes e sugerir melhorias.\n\n- **Espaçamento** entre os elementos\n- Cores e estados de interação\n\nUse `npm run dev` para iniciar o projeto.'} /> },
    { title: "Worked for", description: "Resumo recolhível das etapas da resposta.", category: "Trabalho da IA", file: "agent-activity-steps.tsx", refined: true, content: <AgentActivitySteps stepsCount={3} durationMs={131000}><div className="text-sm">Vou conferir os arquivos e os testes existentes.</div><AgentActivityGroup label="1 edição · 2 comandos"><div className="text-xs text-muted-foreground">Leu o arquivo principal</div><div className="text-xs text-muted-foreground">Executou os testes</div></AgentActivityGroup></AgentActivitySteps> },
    { title: "Busca na web", description: "Fontes, expansão e estado de carregamento.", category: "Trabalho da IA", file: "agent-web-search-collapsible.tsx · web-search.tsx", refined: true, wide: true, content: <SearchExample /> },
    { title: "Thinking", description: "Etapa de raciocínio disponibilizada pelo provedor.", category: "Trabalho da IA", file: "agent-thinking-tool.tsx", refined: true, content: <AgentThinkingTool part={{ type: "tool-Thinking", state: "output-available", input: { text: "Vou comparar os estados existentes e verificar como o componente se comporta." } }} chatStatus="ready" /> },
    { title: "Comando de terminal", description: "Comando e saída integrados ao fluxo da conversa.", category: "Trabalho da IA", file: "agent-bash-tool.tsx", prototype: true, content: <TerminalPrototype /> },
    { title: "Comando sugerido", description: "Comando apresentado na resposta para o usuário copiar e executar.", category: "Trabalho da IA", file: "code-block-clean.tsx · Affect UI", prototype: true, content: <div className="suggested-command"><p>Para verificar os tipos do projeto, use:</p><CodeBlock language="bash" code="bun run ts:check" /></div> },
    { title: "Edição de arquivo", description: "Resumo de arquivos editados com revisão do diff e ação de desfazer simulada.", category: "Trabalho da IA", file: "agent-edit-tool.tsx · @pierre/diffs", prototype: true, content: <FileEditPrototype /> },
    { title: "Exploração do projeto", description: "Leituras e buscas apresentadas em uma sequência compacta.", category: "Trabalho da IA", file: "agent-exploring-group.tsx", prototype: true, content: <ExplorePrototype /> },
    { title: "Plano", description: "Etapas e progresso sem um card de plano.", category: "Trabalho da IA", file: "agent-plan-tool.tsx", prototype: true, content: <PlanPrototype /> },
    { title: "Lista de tarefas", description: "Progresso e tarefas diretamente na conversa.", category: "Trabalho da IA", file: "agent-todo-tool.tsx", prototype: true, content: <TodoPrototype /> },
    { title: "Ferramenta MCP", description: "Chamada de integração com detalhes sob demanda.", category: "Trabalho da IA", file: "agent-mcp-tool-call.tsx", prototype: true, content: <McpPrototype /> },
    { title: "Ação genérica", description: "Resultados integrados para outras ferramentas.", category: "Trabalho da IA", file: "agent-tool-call.tsx", prototype: true, content: <ToolPrototype /> },
    { title: "Pergunta da IA", description: "Uma caixa para destacar a escolha próxima ao campo de mensagem.", category: "Trabalho da IA", file: "agent-user-question.tsx", prototype: true, wide: true, content: <QuestionPrototype /> },
    { title: "Anexos", description: "Arquivo e imagem adicionados à conversa.", category: "Elementos de apoio", file: "agent-file-item.tsx · agent-image-item.tsx", content: <div className="flex flex-wrap items-start gap-2"><AgentFileItem id="file" filename="especificacao.md" url="#" size={2345} /><AgentImageItem id="image" filename="referencia.png" url={exampleImage} /></div> },
    { title: "Trechos de contexto", description: "Texto selecionado e conteúdo colado junto à mensagem.", category: "Elementos de apoio", file: "agent-text-context-item.tsx · agent-pasted-text-item.tsx", content: <div className="flex flex-wrap items-start gap-2"><AgentTextContextItem text="Uma seleção de exemplo" preview="Uma seleção de exemplo" onRemove={() => {}} /><AgentPastedTextItem filePath="example.txt" filename="example.txt" size={240} preview="Texto colado para análise" onRemove={() => {}} /></div> },
    { title: "Título do chat", description: "Nome editável no cabeçalho da conversa.", category: "Elementos de apoio", file: "chat-title-editor.tsx", content: <TitleExample /> },
    { title: "Indicador de contexto", description: "Uso estimado de contexto da conversa.", category: "Elementos de apoio", file: "agent-context-indicator.tsx", content: <AgentContextIndicator tokenData={{ totalInputTokens: 48000, totalOutputTokens: 4000, totalCostUsd: 0, messageCount: 8 }} modelId="sonnet" /> },
    { title: "Fila de mensagens", description: "Mensagem aguardando enquanto o agente trabalha.", category: "Elementos de apoio", file: "agent-queue-indicator.tsx", content: <AgentQueueIndicator queue={[{ id: "queued-example", message: "Depois confira os testes do projeto.", timestamp: new Date("2026-01-01T12:00:00"), status: "pending" }]} isStreaming onRemoveItem={() => {}} onSendNow={() => {}} /> },
    { title: "Entrada por voz", description: "Indicador visual com nível de áudio demonstrativo.", category: "Elementos de apoio", file: "voice-wave-indicator.tsx", content: <VoiceWaveIndicator isRecording audioLevel={0.6} /> },
    { title: "Text shimmer", description: "Texto animado durante o carregamento.", category: "Elementos de apoio", file: "text-shimmer.tsx", refined: true, content: <TextShimmer as="span" className="text-sm">Analisando o projeto</TextShimmer> },
  ]
  const categories: Category[] = ["Home", "Mensagens", "Trabalho da IA", "Elementos de apoio"]
  const visible = useMemo(() => entries.filter(entry => (filter === "Todos" || (filter === "Para revisar" ? !entry.refined : entry.category === filter)) && `${entry.title} ${entry.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())), [filter, query])

  return <main className="gallery" data-agents-page>
    <header className="gallery-header"><div className="eyebrow"><span className="eyebrow-dot" /> Instructor · laboratório visual</div><h1>Componentes do chat</h1><p>Explore os componentes da conversa e as propostas para o trabalho da IA. Os itens marcados como proposta existem somente nesta vitrine e usam conteúdo de exemplo.</p></header>
    <div className="toolbar"><div className="filters" aria-label="Filtrar componentes">{["Todos", "Para revisar", ...categories].map(option => <button type="button" key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>)}</div><input className="search" aria-label="Buscar componentes" placeholder="Buscar componente..." value={query} onChange={event => setQuery(event.target.value)} /></div>
    {categories.map(category => { const group = visible.filter(entry => entry.category === category); if (!group.length) return null; return <section key={category}><div className="section-heading"><h2>{category}</h2><span>{group.length} {group.length === 1 ? "componente" : "componentes"}</span></div><div className="gallery-grid">{group.map(entry => <article className={`card${entry.prototype ? " card-prototype" : ""}`} key={entry.title}><div className="card-head"><div><h3>{entry.title}</h3><p>{entry.description}</p></div>{entry.prototype ? <span className="tag tag-proposal">Proposta</span> : entry.refined ? <span className="tag">Já refinado</span> : null}</div><div className={`preview${entry.wide ? " preview-wide" : ""}`}><PreviewBoundary>{entry.content}</PreviewBoundary></div><div className="card-foot">{entry.file}</div></article>)}</div></section> })}
    {!visible.length && <p className="gallery-empty">Nenhum componente encontrado para essa busca.</p>}
    <p className="gallery-note">Conteúdo de demonstração · Nenhuma conversa é enviada ou alterada.</p>
  </main>
}

const root = import.meta.hot?.data.root ?? createRoot(document.getElementById("root")!)
if (import.meta.hot) import.meta.hot.data.root = root
root.render(<JotaiProvider><TooltipProvider><App /></TooltipProvider></JotaiProvider>)
