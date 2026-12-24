"use client"

import { memo, useState, useMemo } from "react"
import { Check, X, ChevronDown, Copy, TerminalSquare } from "lucide-react"
import { useAtomValue } from "jotai"
import { IconSpinner } from "../../../components/ui/icons"
import { TextShimmer } from "../../../components/ui/text-shimmer"
import { getToolStatus } from "./agent-tool-registry"
import { AgentToolInterrupted } from "./agent-tool-interrupted"
import { areToolPropsEqual } from "./agent-tool-utils"
import { cn } from "../../../lib/utils"
import { selectedProjectAtom } from "../atoms"

interface AgentBashToolProps {
  part: any
  messageId?: string
  partIndex?: number
  chatStatus?: string
}

// Extract command summary - first word of each command in a pipeline
function extractCommandSummary(command: string): string {
  if (!command || typeof command !== "string") return ""
  // First, normalize line continuations (backslash + newline) into single line
  const normalizedCommand = command.replace(/\\\s*\n\s*/g, " ")
  const parts = normalizedCommand.split(/\s*(?:&&|\|\||;|\|)\s*/)
  const firstWords = parts.map((p) => p.trim().split(/\s+/)[0]).filter(Boolean)
  // Limit to first 4 commands to keep it concise
  const limited = firstWords.slice(0, 4)
  if (firstWords.length > 4) {
    return limited.join(", ") + "..."
  }
  return limited.join(", ")
}

// Replace absolute project paths with relative paths in a string
function shortenPaths(text: string, projectPath: string | undefined): string {
  if (!text || !projectPath || typeof text !== "string") return text || ""
  // Replace project path (with trailing slash) with empty string
  return text.replaceAll(projectPath + "/", "").replaceAll(projectPath, ".")
}

export const AgentBashTool = memo(function AgentBashTool({
  part,
  messageId,
  partIndex,
  chatStatus,
}: AgentBashToolProps) {
  const [isOutputExpanded, setIsOutputExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const { isPending, isInterrupted, isError: toolError } = getToolStatus(part, chatStatus)
  const selectedProject = useAtomValue(selectedProjectAtom)
  const projectPath = selectedProject?.path

  const rawCommand = part.input?.command
  const command = typeof rawCommand === "string" ? rawCommand : rawCommand ? String(rawCommand) : ""
  const stdout = part.output?.stdout || part.output?.output || ""
  const stderr = part.output?.stderr || ""
  const exitCode = part.output?.exitCode ?? part.output?.exit_code

  // For bash tools, success/error is determined by exitCode, not by state
  // exitCode 0 = success, anything else (or undefined if no output yet) = error
  const isSuccess = exitCode === 0
  const isError = toolError || (exitCode !== undefined && exitCode !== 0)

  // Determine if we have any output
  const hasOutput = stdout || stderr

  // Shorten paths in the displayed command
  const displayCommand = useMemo(
    () => shortenPaths(command, projectPath),
    [command, projectPath],
  )

  // Memoize command summary to avoid recalculation on every render
  const commandSummary = useMemo(
    () => extractCommandSummary(displayCommand),
    [displayCommand],
  )

  // Check if command input is still being streamed
  // Only consider streaming if chat is actively streaming (prevents hang on stop)
  // Include "submitted" status - this is when request was sent but streaming hasn't started yet
  const isActivelyStreaming = chatStatus === "streaming" || chatStatus === "submitted"
  const isInputStreaming = part.state === "input-streaming" && isActivelyStreaming

  // If command is still being generated (input-streaming state), show loading state
  if (isInputStreaming) {
    return (
      <div className="flex items-start gap-1.5 rounded-md py-0.5 px-2">
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
            <span className="font-medium whitespace-nowrap flex-shrink-0">
              <TextShimmer
                as="span"
                className="inline-flex items-center text-xs leading-none h-4 m-0"
              >
                Generating command
              </TextShimmer>
            </span>
          </div>
        </div>
      </div>
    )
  }

  // If no command and not streaming, tool was interrupted
  if (!command) {
    return <AgentToolInterrupted toolName="Command" />
  }

  return (
    <div data-message-id={messageId} data-part-index={partIndex} data-part-type="tool-Bash" className="px-2 py-1 text-xs">
      <button type="button" aria-expanded={isOutputExpanded} onClick={() => setIsOutputExpanded(value => !value)} className="inline-flex max-w-full items-center gap-2 rounded-md py-1 text-left text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        <TerminalSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate font-medium">{isPending ? "Running command" : isInterrupted ? "Command interrupted" : isError ? "Command failed" : "Ran command"}: {commandSummary}</span>
        {isPending ? <IconSpinner className="h-3 w-3 shrink-0" /> : isSuccess ? <Check className="h-3 w-3 shrink-0" aria-label="Success" /> : isError ? <X className="h-3 w-3 shrink-0 text-destructive" aria-label="Failed" /> : null}
        <ChevronDown className={cn("h-3 w-3 shrink-0 transition-transform motion-reduce:transition-none", isOutputExpanded && "rotate-180")} aria-hidden="true" />
      </button>
      {isOutputExpanded && <div className="ml-1.5 mt-1 min-w-0 border-l border-border pl-4">
        <div className="flex items-start gap-2"><code className="min-w-0 flex-1 whitespace-pre-wrap break-all text-foreground">$ {displayCommand}</code><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(command); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { setCopied(false) } }} className="rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" aria-label={copied ? "Command copied" : "Copy command"}>{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}</button></div>
        {hasOutput && <div className="mt-2 max-h-60 overflow-auto font-mono text-muted-foreground">{stdout && <pre className="whitespace-pre-wrap break-all">{stdout}</pre>}{stderr && <pre className={cn("whitespace-pre-wrap break-all", isError && "text-destructive")}>{stderr}</pre>}</div>}
        {toolError && !stderr && <p className="mt-2 break-words text-destructive">{String(part.errorText || part.error || "Command failed.")}</p>}
      </div>}
    </div>
  )
}, areToolPropsEqual)
