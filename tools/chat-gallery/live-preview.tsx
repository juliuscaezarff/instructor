import { useState } from "react"
import { createRoot } from "react-dom/client"
import { Provider, useAtomValue } from "jotai"
import { TooltipProvider } from "../../src/renderer/components/ui/tooltip"
import { ChatMarkdownRenderer } from "../../src/renderer/components/chat-markdown-renderer"
import { AgentBashTool } from "../../src/renderer/features/agents/ui/agent-bash-tool"
import { AgentEditGroup } from "../../src/renderer/features/agents/ui/agent-edit-group"
import { AgentEditTool } from "../../src/renderer/features/agents/ui/agent-edit-tool"
import { AgentPlanTool } from "../../src/renderer/features/agents/ui/agent-plan-tool"
import { AgentTodoTool } from "../../src/renderer/features/agents/ui/agent-todo-tool"
import { AgentMcpToolCall } from "../../src/renderer/features/agents/ui/agent-mcp-tool-call"
import { AgentUserQuestion } from "../../src/renderer/features/agents/ui/agent-user-question"
import { diffSidebarOpenAtomFamily, agentsFocusedDiffFileAtom } from "../../src/renderer/features/agents/atoms"
import "../../src/renderer/styles/globals.css"
import "./gallery.css"

function Preview() {
  const [state, setState] = useState<"running" | "success" | "failed" | "interrupted">("success")
  const [answer, setAnswer] = useState("")
  const diffOpen = useAtomValue(diffSidebarOpenAtomFamily("gallery-demo"))
  const diffFile = useAtomValue(agentsFocusedDiffFileAtom)
  const status = state === "running" ? "streaming" : "ready"
  const part = { type: "tool-Bash", toolCallId: "demo-bash", state: state === "running" || state === "interrupted" ? "input-available" : state === "failed" ? "output-error" : "output-available", input: { command: "bun run ts:check" }, output: state === "success" ? { stdout: "Type check complete", exitCode: 0 } : state === "failed" ? { stderr: "Example failure", exitCode: 1 } : undefined }
  const edits = ["src/components/button.tsx", "src/styles/chat.css"].map(file_path => ({ type: "tool-Edit", state: "output-available", input: { file_path }, output: { structuredPatch: [{ lines: ["-old", "+new"] }] } }))
  const plan = { id: "plan", title: "Refine the interface", status: "in_progress" as const, summary: "Review the chat controls", steps: [{ id: "one", title: "Review components", status: "completed" as const, description: "Inspect existing controls" }, { id: "two", title: "Update styles", status: "in_progress" as const }] }
  return <main className="gallery"><header className="gallery-header"><h1>AI work · live components</h1><p>Real chat components with sample data; no messages or files are changed.</p></header>
    <section className="section-heading"><h2>Command states</h2></section><div className="demo-actions">{(["running", "success", "failed", "interrupted"] as const).map(value => <button type="button" key={value} aria-pressed={state === value} onClick={() => setState(value)}>{value}</button>)}</div><div className="preview"><AgentBashTool part={part} chatStatus={status} /></div>
    <section className="section-heading"><h2>File changes</h2></section><div className="preview"><AgentEditGroup parts={edits} chatId="gallery-demo" /><AgentEditTool part={{ ...edits[0], toolCallId: "single-edit" }} chatId="gallery-demo" chatStatus="ready" /><p className="text-xs text-muted-foreground" role="status">{diffOpen ? `Diff selected: ${diffFile}` : "Diff closed"}</p></div>
    <section className="section-heading"><h2>Plan and tasks</h2></section><div className="preview"><AgentPlanTool part={{ type: "tool-PlanWrite", toolCallId: "plan", state: part.state, input: { plan }, output: state === "failed" ? { success: false, message: "Example failure" } : undefined }} chatStatus={status} /><AgentTodoTool subChatId="gallery-demo" part={{ type: "tool-TodoWrite", toolCallId: "todos", state: part.state, input: { todos: [{ content: "Review components", status: "completed" }, { content: "Update styles", status: "in_progress" }, { content: "Check result", status: "pending" }] } }} chatStatus={status} /></div>
    <section className="section-heading"><h2>Integration</h2></section><div className="preview"><AgentMcpToolCall part={{ type: "tool-mcp__docs__search", toolCallId: "mcp", state: part.state, input: { query: "components" }, output: state === "failed" ? { success: false, message: "Example failure" } : state === "success" ? { results: ["Getting started"] } : undefined }} mcpInfo={{ serverName: "docs", toolName: "search", displayName: "Search", category: "search" }} chatStatus={status} /></div>
    <section className="section-heading"><h2>Suggested command</h2></section><div className="preview"><ChatMarkdownRenderer content={'Run the check:\n\n```bash\nbun run ts:check\n```'} /></div>
    <section className="section-heading"><h2>Question</h2></section><div className="preview"><AgentUserQuestion pendingQuestions={{ subChatId: "demo", parentChatId: "demo", toolUseId: "question", questions: [{ header: "Approach", question: "Which approach?", multiSelect: false, options: [{ label: "Review", description: "Review the changes" }, { label: "Refine", description: "Improve the interface" }] }] }} onAnswer={value => setAnswer(JSON.stringify(value))} onSkip={() => setAnswer("Skipped")} /><p role="status" className="text-xs text-muted-foreground">{answer}</p></div>
  </main>
}

createRoot(document.getElementById("root")!).render(<Provider><TooltipProvider><Preview /></TooltipProvider></Provider>)
