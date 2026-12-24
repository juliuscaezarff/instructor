import { useId, useState, type ComponentType, type ReactNode, type SVGProps } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { PatchDiff } from "@pierre/diffs/react"
import { Check, CheckCircle2, ChevronDown, Circle, CircleDashed, Clipboard, FileCode2, FolderSearch, LoaderCircle, Pencil, Plug, RotateCcw, Search, TerminalSquare } from "lucide-react"
import { PIERRE_DIFFS_THEME_CSS } from "../../src/renderer/lib/themes/pierre-diffs"
import { ChainOfThought, ChainOfThoughtContent, ChainOfThoughtItem, ChainOfThoughtStep, ChainOfThoughtTrigger } from "../../src/renderer/components/ui/chain-of-thought"
import "./ai-work-prototypes.css"

type Icon = ComponentType<SVGProps<SVGSVGElement>>

function WorkDisclosure({ icon: Icon, label, meta, children, defaultOpen = false }: {
  icon: Icon
  label: ReactNode
  meta?: ReactNode
  children: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const reduced = useReducedMotion()
  const id = useId()
  return <div className="work-item">
    <button type="button" className="work-trigger" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <Icon className="work-icon" aria-hidden="true" />
      <span className="work-label">{label}</span>
      {meta && <span className="work-meta">{meta}</span>}
      <ChevronDown className={`work-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
    </button>
    <AnimatePresence initial={false}>
      {open && <motion.div id={id} className="work-expand" initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduced ? undefined : { height: 0, opacity: 0 }} transition={reduced ? { duration: 0 } : { height: { duration: 0.24, ease: [0.2, 0, 0, 1] }, opacity: { duration: 0.15, ease: "easeOut" } }}><div className="work-detail">{children}</div></motion.div>}
    </AnimatePresence>
  </div>
}

const fileEdits = [{ path: "src/components/button.tsx", patch: `--- a/src/components/button.tsx
+++ b/src/components/button.tsx
@@ -1,5 +1,5 @@
 export function Button({ children }) {
   return (
-    <button className="rounded-md px-3 py-1">
+    <button className="rounded-lg px-3 py-1.5">
       {children}
     </button>
` }, { path: "src/components/input.tsx", patch: `--- a/src/components/input.tsx
+++ b/src/components/input.tsx
@@ -1,3 +1,3 @@
 export function Input() {
-  return <input className="rounded-md px-2" />
+  return <input className="rounded-lg px-3" />
 }
` }, { path: "src/styles/chat.css", patch: `--- a/src/styles/chat.css
+++ b/src/styles/chat.css
@@ -1,3 +1,3 @@
 .chat-input {
-  gap: 8px;
+  gap: 12px;
 }
` }]

export function FileEditPrototype() {
  const [selected, setSelected] = useState<number | null>(null)
  const [reverted, setReverted] = useState(false)
  const reduced = useReducedMotion()
  return <div className="work-demo edit-review">
    <div className="edit-review-header"><div className="edit-review-title"><Pencil aria-hidden="true" /><span>{reverted ? "Alterações desfeitas" : "Editou 3 arquivos"}</span>{!reverted && <span className="work-diff-stats" aria-label="3 linhas adicionadas e 3 removidas"><span>+3</span><span>−3</span></span>}</div>
      <div className="edit-review-actions"><button type="button" className="edit-action" onClick={() => { setReverted(value => !value); setSelected(null) }}><RotateCcw aria-hidden="true" />{reverted ? "Restaurar exemplo" : "Desfazer"}</button>{!reverted && <button type="button" className="edit-action edit-action-primary" aria-expanded={selected !== null} onClick={() => setSelected(value => value === null ? 0 : null)}>{selected === null ? "Visualizar alterações" : "Fechar alterações"}</button>}</div>
    </div>
    {reverted ? <p className="edit-review-note" role="status">Simulação: nenhum arquivo do projeto foi alterado.</p> : <><div className="edit-file-list" aria-label="Arquivos editados">{fileEdits.map((file, index) => { const slash = file.path.lastIndexOf("/"); return <button type="button" className="edit-file" key={file.path} aria-expanded={selected === index} onClick={() => setSelected(value => value === index ? null : index)}><FileCode2 aria-hidden="true" /><span className="edit-file-path">{file.path.slice(0, slash + 1)}<strong>{file.path.slice(slash + 1)}</strong></span><span className="work-diff-stats" aria-label="1 linha adicionada e 1 removida"><span>+1</span><span>−1</span></span><ChevronDown className={`edit-file-chevron${selected === index ? " is-open" : ""}`} aria-hidden="true" /></button> })}</div>
      <AnimatePresence initial={false}>{selected !== null && <motion.div className="edit-review-expand" initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduced ? undefined : { height: 0, opacity: 0 }} transition={reduced ? { duration: 0 } : { duration: .2, ease: [0.2, 0, 0, 1] }}><div className="edit-review-diff"><div className="work-detail-heading"><span>{fileEdits[selected].path}</span><span>1 alteração</span></div><div className="work-diff" aria-label={`Alterações em ${fileEdits[selected].path}`}><PatchDiff patch={fileEdits[selected].patch} options={{ diffStyle: "unified", diffIndicators: "bars", themeType: "dark", theme: "github-dark", overflow: "scroll", disableFileHeader: true, unsafeCSS: PIERRE_DIFFS_THEME_CSS }} /></div></div></motion.div>}</AnimatePresence>
    </>}
  </div>
}

export function TerminalPrototype() {
  const [copied, setCopied] = useState(false)
  return <div className="work-demo"><WorkDisclosure icon={TerminalSquare} label="Ran command" meta={<><span className="work-success-dot" />Completed · 1.2s</>} defaultOpen>
    <div className="work-command"><code>bun test src/components</code><button type="button" className="work-icon-button" aria-label={copied ? "Command copied" : "Copy command"} title={copied ? "Copied" : "Copy command"} onClick={async () => { try { await navigator.clipboard.writeText("bun test src/components"); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { setCopied(false) } }}>{copied ? <Check /> : <Clipboard />}</button></div>
    <pre className="work-output">{`12 tests passed\n0 failures\nCompleted in 1.2s`}</pre>
  </WorkDisclosure></div>
}

export function ExplorePrototype() {
  return <ChainDemo steps={[
    { icon: FileCode2, title: "Read src/app.tsx", detail: "Reviewed the application entry point." },
    { icon: Search, title: "Searched for button", detail: "Found 3 matching components." },
    { icon: FolderSearch, title: "Found files matching *.tsx", detail: "src/components/button.tsx · src/components/input.tsx" },
  ]} />
}

type ChainStep = { icon: Icon; title: string; detail: string; open?: boolean; spinning?: boolean }

function ChainDemo({ steps }: { steps: ChainStep[] }) {
  return <div className="work-demo prompt-chain"><ChainOfThought>
    {steps.map(({ icon: StepIcon, title, detail, open = false, spinning = false }) => <ChainOfThoughtStep key={title} defaultOpen={open}>
      <ChainOfThoughtTrigger leftIcon={<StepIcon className={spinning ? "prompt-chain-icon work-spinner" : "prompt-chain-icon"} aria-hidden="true" />}>
        {title}
      </ChainOfThoughtTrigger>
      <ChainOfThoughtContent className="prompt-chain-content"><ChainOfThoughtItem>{detail}</ChainOfThoughtItem></ChainOfThoughtContent>
    </ChainOfThoughtStep>)}
  </ChainOfThought></div>
}

export function PlanPrototype() {
  return <ChainDemo steps={[
    { icon: CheckCircle2, title: "Review existing components", detail: "Reviewed the chat's current work indicators.", open: true },
    { icon: LoaderCircle, title: "Refine interaction states", detail: "Updating spacing, motion and disclosure states.", spinning: true },
    { icon: Circle, title: "Verify in the application", detail: "Check the result in the chat." },
  ]} />
}

export function TodoPrototype() {
  return <ChainDemo steps={[
    { icon: CheckCircle2, title: "Review existing components", detail: "Completed the initial review." },
    { icon: LoaderCircle, title: "Refine interaction states", detail: "In progress · checking hover and loading states.", open: true, spinning: true },
    { icon: Circle, title: "Verify in the application", detail: "Waiting for the changes to be ready." },
  ]} />
}

export function McpPrototype() {
  return <ChainDemo steps={[
    { icon: Plug, title: "Connected to documentation", detail: "Documentation · search" },
    { icon: Search, title: "Searched for components", detail: "Found: Getting started", open: true },
  ]} />
}

export function ToolPrototype() {
  return <ChainDemo steps={[
    { icon: Search, title: "Searched files", detail: "3 results in src/components", open: true },
    { icon: FileCode2, title: "Read button.tsx", detail: "src/components/button.tsx" },
    { icon: FileCode2, title: "Read input.tsx", detail: "src/components/input.tsx" },
  ]} />
}

export function QuestionPrototype() {
  const [selected, setSelected] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const options = [{ id: "interface", title: "Refine the interface", detail: "Adjust styles and spacing" }, { id: "behavior", title: "Review behavior", detail: "Check the existing states" }]
  return <div className="work-demo work-question"><div className="work-question-heading"><CircleDashed className="work-icon" aria-hidden="true" /><span>Needs your input</span></div><p className="work-question-text">Which approach would you prefer?</p>
    {submitted ? <div className="work-confirmation"><CheckCircle2 aria-hidden="true" />Response recorded for this example <button type="button" onClick={() => { setSelected(""); setSubmitted(false) }}>Reset</button></div> : <><fieldset className="work-choices"><legend className="sr-only">Choose an approach</legend>{options.map(option => <label key={option.id} className="work-choice"><input type="radio" name="preview-question" value={option.id} checked={selected === option.id} onChange={() => setSelected(option.id)} /><span><strong>{option.title}</strong><small>{option.detail}</small></span></label>)}</fieldset><button type="button" className="work-submit" disabled={!selected} onClick={() => setSubmitted(true)}>Continue</button></>}
  </div>
}
