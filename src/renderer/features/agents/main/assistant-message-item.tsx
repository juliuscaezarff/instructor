"use client"

import { useAtomValue } from "jotai"
import { GitFork } from "lucide-react"
import { memo, useCallback, useContext, useMemo } from "react"

import { PlanIcon } from "../../../components/ui/icons"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../../components/ui/dropdown-menu"
import { TextShimmer } from "../../../components/ui/text-shimmer"
import { cn } from "../../../lib/utils"
import { selectedProjectAtom, showMessageJsonAtom } from "../atoms"
import { MessageJsonDisplay } from "../ui/message-json-display"
import { AgentAskUserQuestionTool } from "../ui/agent-ask-user-question-tool"
import { AgentBashTool } from "../ui/agent-bash-tool"
import { AgentEditTool } from "../ui/agent-edit-tool"
import { AgentEditGroup } from "../ui/agent-edit-group"
import { groupAdjacentEdits } from "../lib/edit-groups"
import { AgentExploringGroup } from "../ui/agent-exploring-group"
import { AgentTaskToolsGroup } from "../ui/agent-task-tools"
import { AgentPlanFileTool } from "../ui/agent-plan-file-tool"
import { isPlanFile } from "../ui/agent-tool-utils"
import {
  AgentMessageUsage,
  type AgentMessageMetadata,
} from "../ui/agent-message-usage"
import { AgentPlanTool } from "../ui/agent-plan-tool"
import { AgentTaskTool } from "../ui/agent-task-tool"
import { AgentThinkingTool } from "../ui/agent-thinking-tool"
import { AgentTodoTool } from "../ui/agent-todo-tool"
import { AgentMcpToolCall } from "../ui/agent-mcp-tool-call"
import { AgentToolCall } from "../ui/agent-tool-call"
import { AgentToolRegistry, getToolStatus, parseMcpToolType } from "../ui/agent-tool-registry"
import { AgentWebFetchTool } from "../ui/agent-web-fetch-tool"
import { AgentWebSearchCollapsible } from "../ui/agent-web-search-collapsible"
import {
  CopyButton,
  PlayButton,
  getMessageTextContent,
} from "../ui/message-action-buttons"
import { useFileOpen } from "../mentions"
import { GitActivityBadges } from "../ui/git-activity-badges"
import { ForkContext } from "./isolated-message-group"
import { MemoizedTextPart } from "./memoized-text-part"
import { getMessageTime } from "../lib/message-time"
import { getWebSearchMessageSources, normalizeWebSearchPart } from "../lib/web-search-data"
import { groupActivityParts, summarizeToolActivity } from "../lib/activity-summary"
import { AgentActivityGroup, AgentActivitySteps } from "../ui/agent-activity-steps"

// Map first word of an ACP tool title to a canonical Claude Code tool type.
// Codex tool calls arrive with type = "tool-Read README.md", "tool-Run echo ---",
// "tool-List /Users/...", "tool-Search *.test.ts in backend", etc.
// input.toolName contains the full ACP title, input.args the raw codex parameters.
const ACP_VERB_TO_TOOL_TYPE: Record<string, string> = {
  Read: "Read",
  Run: "Bash",
  List: "Glob",
  Search: "Grep",
  Grep: "Grep",
  Glob: "Glob",
  Edit: "Edit",
  Write: "Write",
  Thought: "Thinking",
  Fetch: "WebFetch",
}

// Check if a part.type looks like an ACP title-based type (e.g. "tool-Read README.md")
// Returns the verb if matched, null otherwise
function getAcpVerb(partType: string): string | null {
  if (!partType.startsWith("tool-")) return null
  const afterTool = partType.slice(5) // strip "tool-"
  // Check if it starts with a known verb followed by space or end-of-string
  for (const verb of Object.keys(ACP_VERB_TO_TOOL_TYPE)) {
    if (afterTool === verb || afterTool.startsWith(verb + " ")) {
      return verb
    }
  }
  return null
}

// Normalize ACP/codex tool parts into canonical types so grouping and rendering work.
// Handles two formats:
// 1. Streaming: type="tool-acp.acp_provider_agent_dynamic_tool", input={toolName, args}
// 2. Persisted/live: type="tool-Read README.md", input={toolName, args}
function normalizeAcpParts(parts: any[]): any[] {
  return parts.map((rawPart) => {
    const part = normalizeWebSearchPart(rawPart)
    if (part.type === "tool-WebSearch") return part
    if (!part.type?.startsWith("tool-")) return part

    // Guard: only process ACP parts, not Claude Code parts.
    // ACP parts have: input.toolName, or space in type (e.g. "tool-Read README.md"),
    // or the proxy tool name. Claude Code parts have exact types like "tool-Read".
    const isAcpPart = part.input?.toolName || part.type.includes(" ") || part.type === "tool-acp.acp_provider_agent_dynamic_tool"
    if (!isAcpPart) return part

    // Determine the ACP title — either from the type itself or from input.toolName
    let title: string | null = null
    let args: Record<string, any> = {}

    // Case 1: type is already the title-based type (e.g. "tool-Read README.md")
    const verb = getAcpVerb(part.type)
    if (verb) {
      title = part.input?.toolName || part.type.slice(5)
      args = part.input?.args ?? {}
    }

    // Case 2: type is the ACP proxy tool name
    if (!verb && part.type === "tool-acp.acp_provider_agent_dynamic_tool") {
      let input = part.input
      if (typeof input === "string") {
        try { input = JSON.parse(input) } catch { return part }
      }
      if (input?.toolName) {
        title = input.toolName
        args = input.args ?? {}
      }
    }

    if (!title) return part

    // Parse the first word of the title to get canonical tool type
    const spaceIdx = title.indexOf(" ")
    const titleVerb = spaceIdx === -1 ? title : title.slice(0, spaceIdx)
    const detail = spaceIdx === -1 ? "" : title.slice(spaceIdx + 1)
    const canonicalType = ACP_VERB_TO_TOOL_TYPE[titleVerb]

    if (!canonicalType) return part

    // Enrich input with fields that the tool registry expects for display
    const enrichedInput: Record<string, any> = { ...args, _acpTitle: title, _acpDetail: detail }
    if (canonicalType === "Read" && !enrichedInput.file_path && detail) {
      enrichedInput.file_path = detail
    }
    if (canonicalType === "Bash") {
      // Codex passes command as array ['/bin/zsh', '-lc', 'actual command'] — extract shell string
      if (Array.isArray(enrichedInput.command)) {
        enrichedInput.command = enrichedInput.command[enrichedInput.command.length - 1] || detail
      } else if (!enrichedInput.command && detail) {
        enrichedInput.command = detail
      }
    }
    if (canonicalType === "Grep" && !enrichedInput.pattern && detail) {
      enrichedInput.pattern = detail
    }
    if (canonicalType === "Glob" && !enrichedInput.pattern && detail) {
      enrichedInput.pattern = detail
    }

    return {
      ...part,
      type: `tool-${canonicalType}`,
      input: enrichedInput,
      output: part.output,
    }
  })
}

// Exploring tools - these get grouped when 3+ consecutive
const EXPLORING_TOOLS = new Set([
  "tool-Read",
  "tool-Grep",
  "tool-Glob",
  "tool-WebFetch",
])

// Task management tools - these get grouped when consecutive
const TASK_TOOLS = new Set([
  "tool-TaskCreate",
  "tool-TaskUpdate",
  "tool-TaskGet",
  "tool-TaskList",
])

const STREAMING_REASONING_STATES = new Set(["streaming", "in_progress", "input-streaming"])
const DONE_REASONING_STATES = new Set(["done", "completed", "result", "output-available"])
const ERROR_REASONING_STATES = new Set(["error", "output-error"])

function mapReasoningStateToThinkingState(state: unknown): string {
  if (typeof state !== "string") {
    return "output-available"
  }

  const normalized = state.trim().toLowerCase()
  if (STREAMING_REASONING_STATES.has(normalized)) return "input-streaming"
  if (DONE_REASONING_STATES.has(normalized)) return "output-available"
  if (ERROR_REASONING_STATES.has(normalized)) return "output-error"
  return "output-available"
}

function getThinkingText(part: any): string {
  if (typeof part?.input?.text === "string") return part.input.text
  if (typeof part?.text === "string") return part.text
  return ""
}

function toThinkingToolPart(part: any, messageId: string | undefined, index: number): any {
  const normalizedState = mapReasoningStateToThinkingState(part.state)
  const text = getThinkingText(part)
  const normalizedPart = {
    ...part,
    type: "tool-Thinking",
    toolCallId:
      typeof part.toolCallId === "string" && part.toolCallId.length > 0
        ? part.toolCallId
        : typeof part.id === "string" && part.id.length > 0
          ? part.id
          : `reasoning-${messageId || "message"}-${index}`,
    toolName: typeof part.toolName === "string" ? part.toolName : "Thinking",
    input: {
      ...(part.input && typeof part.input === "object" ? part.input : {}),
      text,
    },
    state: normalizedState,
  }

  if (normalizedState !== "output-available") {
    return normalizedPart
  }

  const completedResult = { completed: true }
  return {
    ...normalizedPart,
    result: normalizedPart.result ?? completedResult,
    output: normalizedPart.output ?? completedResult,
  }
}


// Group consecutive exploring tools into exploring-group
function groupExploringTools(parts: any[], nestedToolIds: Set<string>): any[] {
  const result: any[] = []
  let currentGroup: any[] = []

  for (const part of parts) {
    const isNested = part.toolCallId && nestedToolIds.has(part.toolCallId)

    if (EXPLORING_TOOLS.has(part.type) && !isNested) {
      currentGroup.push(part)
    } else {
      if (currentGroup.length >= 3) {
        result.push({ type: "exploring-group", parts: currentGroup })
      } else {
        result.push(...currentGroup)
      }
      currentGroup = []
      result.push(part)
    }
  }
  if (currentGroup.length >= 3) {
    result.push({ type: "exploring-group", parts: currentGroup })
  } else {
    result.push(...currentGroup)
  }
  return result
}

// Group consecutive task tools into task-group
function groupTaskTools(parts: any[], nestedToolIds: Set<string>): any[] {
  const result: any[] = []
  let currentGroup: any[] = []

  for (const part of parts) {
    const isNested = part.toolCallId && nestedToolIds.has(part.toolCallId)

    if (TASK_TOOLS.has(part.type) && !isNested) {
      currentGroup.push(part)
    } else {
      if (currentGroup.length >= 1) {
        result.push({ type: "task-group", parts: currentGroup })
      }
      currentGroup = []
      result.push(part)
    }
  }
  if (currentGroup.length >= 1) {
    result.push({ type: "task-group", parts: currentGroup })
  }
  return result
}

// ============================================================================
// ASSISTANT MESSAGE ITEM - MEMOIZED BY MESSAGE ID + PARTS LENGTH
// ============================================================================

export interface AssistantMessageItemProps {
  message: any
  isLastMessage: boolean
  isStreaming: boolean
  status: string
  isMobile: boolean
  subChatId: string
  chatId: string
  sandboxSetupStatus?: "cloning" | "ready" | "error"
}

// Cache for tracking previous message state per message (to detect AI SDK in-place mutations)
// Stores both text lengths and tool states for complete change detection
interface MessageStateSnapshot {
  textLengths: number[]
  partStates: (string | undefined)[]
  lastPartInputJson: string | undefined
  metadataJson: string | undefined
  createdAt: string | undefined
}
const messageStateCache = new Map<string, MessageStateSnapshot>()

function getTrackedPartTextLength(part: any): number {
  if (part?.type === "text") {
    return typeof part.text === "string" ? part.text.length : 0
  }

  if (part?.type === "reasoning") {
    return typeof part.text === "string" ? part.text.length : 0
  }

  if (part?.type === "tool-Thinking") {
    if (typeof part?.input?.text === "string") return part.input.text.length
    if (typeof part?.text === "string") return part.text.length
    return 0
  }

  return -1
}

// Custom comparison - check if message content actually changed
// CRITICAL: AI SDK mutates objects in-place! So prev.message.parts[i].text === next.message.parts[i].text
// even when text HAS changed (they're the same mutated object).
// Solution: Cache state externally and compare those.
function areMessagePropsEqual(
  prev: AssistantMessageItemProps,
  next: AssistantMessageItemProps
): boolean {
  const msgId = next.message?.id

  // Different message ID = different message
  if (prev.message?.id !== next.message?.id) {
    return false
  }

  // Check other props first (cheap comparisons)
  if (prev.status !== next.status) return false
  if (prev.isStreaming !== next.isStreaming) return false
  if (prev.isLastMessage !== next.isLastMessage) return false
  if (prev.isMobile !== next.isMobile) return false
  if (prev.subChatId !== next.subChatId) return false
  if (prev.chatId !== next.chatId) return false
  if (prev.sandboxSetupStatus !== next.sandboxSetupStatus) return false

  // Get current message state from parts
  const nextParts = next.message?.parts || []
  const lastPart = nextParts[nextParts.length - 1]

  const currentState: MessageStateSnapshot = {
    textLengths: nextParts.map((p: any) => getTrackedPartTextLength(p)),
    // Track ALL part states - critical for detecting Edit plan file streaming!
    partStates: nextParts.map((p: any) => p.state),
    // Track tool input changes - this is critical for tool streaming!
    lastPartInputJson: lastPart?.input ? JSON.stringify(lastPart.input) : undefined,
    metadataJson: next.message?.metadata ? JSON.stringify(next.message.metadata) : undefined,
    createdAt: next.message?.createdAt ? String(next.message.createdAt) : undefined,
  }

  // Get cached state from previous render
  const cachedState = msgId ? messageStateCache.get(msgId) : undefined

  // If no cache, this is first comparison - cache and allow render
  if (!cachedState) {
    if (msgId) messageStateCache.set(msgId, currentState)
    return false  // First render - must render
  }

  // Compare parts count
  if (cachedState.textLengths.length !== currentState.textLengths.length) {
    messageStateCache.set(msgId!, currentState)
    return false  // Parts count changed
  }

  // Compare text lengths (detects streaming text changes!)
  for (let i = 0; i < currentState.textLengths.length; i++) {
    if (cachedState.textLengths[i] !== currentState.textLengths[i]) {
      messageStateCache.set(msgId!, currentState)
      return false  // Text length changed = content changed
    }
  }

  // Compare last part's input (detects tool input streaming!)
  if (cachedState.lastPartInputJson !== currentState.lastPartInputJson) {
    messageStateCache.set(msgId!, currentState)
    return false  // Tool input changed
  }

  if (cachedState.metadataJson !== currentState.metadataJson || cachedState.createdAt !== currentState.createdAt) {
    messageStateCache.set(msgId!, currentState)
    return false
  }

  // Compare ALL part states (detects Edit plan file streaming!)
  for (let i = 0; i < currentState.partStates.length; i++) {
    if (cachedState.partStates[i] !== currentState.partStates[i]) {
      messageStateCache.set(msgId!, currentState)
      return false  // Part state changed
    }
  }

  // Nothing changed - skip re-render
  return true
}

export const AssistantMessageItem = memo(function AssistantMessageItem({
  message,
  isLastMessage,
  isStreaming,
  status,
  isMobile,
  subChatId,
  chatId,
  sandboxSetupStatus = "ready",
}: AssistantMessageItemProps) {
  const showMessageJson = useAtomValue(showMessageJsonAtom)
  const selectedProject = useAtomValue(selectedProjectAtom)
  const projectPath = selectedProject?.path
  const onOpenFile = useFileOpen()
  const onFork = useContext(ForkContext)
  const isDev = import.meta.env.DEV
  // Normalize ACP/codex tool parts into canonical types (e.g. "tool-Read README.md" → "tool-Read").
  // Note: no useMemo — AI SDK mutates parts in-place, so the array reference
  // doesn't change and useMemo would return stale results.
  const messageParts = normalizeAcpParts(message?.parts || [])

  const contentParts = useMemo(() =>
    messageParts.filter((p: any) => p.type !== "step-start"),
    [messageParts]
  )

  const shouldShowPlanning =
    sandboxSetupStatus === "ready" &&
    isStreaming &&
    isLastMessage &&
    contentParts.length === 0

  const { nestedToolsMap, nestedToolIds, orphanTaskGroups, orphanToolCallIds, orphanFirstToolCallIds } = useMemo(() => {
    const nestedToolsMap = new Map<string, any[]>()
    const nestedToolIds = new Set<string>()
    const taskPartIds = new Set(
      messageParts
        .filter((p: any) => p.type === "tool-Task" && p.toolCallId)
        .map((p: any) => p.toolCallId)
    )
    const orphanTaskGroups = new Map<string, { parts: any[]; firstToolCallId: string }>()
    const orphanToolCallIds = new Set<string>()
    const orphanFirstToolCallIds = new Set<string>()

    for (const part of messageParts) {
      if (part.toolCallId?.includes(":")) {
        const parentId = part.toolCallId.split(":")[0]
        if (taskPartIds.has(parentId)) {
          if (!nestedToolsMap.has(parentId)) {
            nestedToolsMap.set(parentId, [])
          }
          nestedToolsMap.get(parentId)!.push(part)
          nestedToolIds.add(part.toolCallId)
        } else {
          let group = orphanTaskGroups.get(parentId)
          if (!group) {
            group = { parts: [], firstToolCallId: part.toolCallId }
            orphanTaskGroups.set(parentId, group)
            orphanFirstToolCallIds.add(part.toolCallId)
          }
          group.parts.push(part)
          orphanToolCallIds.add(part.toolCallId)
        }
      }
    }

    return { nestedToolsMap, nestedToolIds, orphanTaskGroups, orphanToolCallIds, orphanFirstToolCallIds }
  }, [messageParts])

  // Collect all plan operations (Write/Edit) for unified handling
  const planOpsSummary = useMemo(() => {
    const operations: Array<{ type: "write" | "edit"; part: any; index: number }> = []

    for (let i = 0; i < messageParts.length; i++) {
      const part = messageParts[i]
      const filePath = part.input?.file_path || ""

      if ((part.type === "tool-Write" || part.type === "tool-Edit") && isPlanFile(filePath.replace(/\\/g, "/"))) {
        operations.push({
          type: part.type === "tool-Write" ? "write" : "edit",
          part,
          index: i,
        })
      }
    }

    if (operations.length === 0) {
      return { operations: [], hasAnyPlanOperation: false, isStreaming: false, lastOperationType: null as "write" | "edit" | null }
    }

    const isStreaming = operations.some(op =>
      op.part.state === "input-streaming" || op.part.state === "pending"
    )

    const lastOp = operations[operations.length - 1]

    return {
      operations,
      hasAnyPlanOperation: true,
      isStreaming,
      lastOperationType: lastOp.type,
    }
  }, [messageParts])

  // Collapsing logic: collapse only if final text exists after tools
  const { shouldCollapse, visibleStepsCount, collapseBeforeIndex } = useMemo(() => {
    let lastToolIndex = -1
    let lastTextIndex = -1

    for (let i = 0; i < messageParts.length; i++) {
      const part = messageParts[i]
      // Ignore ExitPlanMode - it's not a real tool for the user
      if (part.type?.startsWith("tool-") && part.type !== "tool-ExitPlanMode") {
        lastToolIndex = i
      }
      if (part.type === "text" && part.text?.trim()) {
        lastTextIndex = i
      }
    }

    const hasToolsAndFinalText = lastToolIndex !== -1 && lastTextIndex > lastToolIndex
    const finalTextIndex = hasToolsAndFinalText ? lastTextIndex : -1
    const hasFinalText = finalTextIndex !== -1 && (!isStreaming || !isLastMessage)

    // Collapse only when there's final text after tools
    const shouldCollapse = hasFinalText
    const collapseBeforeIndex = hasFinalText ? finalTextIndex : -1

    // Calculate visible steps count for collapsible header
    const stepParts = shouldCollapse && collapseBeforeIndex !== -1 ? messageParts.slice(0, collapseBeforeIndex) : []
    const visibleStepsCount = stepParts.filter((p: any) => {
      if (p.type === "step-start") return false
      if (p.type === "tool-TaskOutput") return false
      if (p.type === "tool-ExitPlanMode") return false
      if (p.toolCallId && nestedToolIds.has(p.toolCallId)) return false
      if (p.toolCallId && orphanToolCallIds.has(p.toolCallId) && !orphanFirstToolCallIds.has(p.toolCallId)) return false
      if (p.type === "text" && !p.text?.trim()) return false
      return true
    }).length

    return { shouldCollapse, visibleStepsCount, collapseBeforeIndex }
  }, [messageParts, isStreaming, isLastMessage, nestedToolIds, orphanToolCallIds, orphanFirstToolCallIds])

  // Check if any plan operation is in collapsed steps (before collapseBeforeIndex)
  const hasPlanInCollapsedSteps = useMemo(() => {
    if (!shouldCollapse || collapseBeforeIndex === -1) return false
    return planOpsSummary.operations.some(op => op.index < collapseBeforeIndex)
  }, [shouldCollapse, collapseBeforeIndex, planOpsSummary.operations])

  // Get the last plan operation from collapsed steps for showing card
  const lastCollapsedPlanOp = useMemo(() => {
    if (!hasPlanInCollapsedSteps) return null
    const collapsedOps = planOpsSummary.operations.filter(op => op.index < collapseBeforeIndex)
    return collapsedOps[collapsedOps.length - 1] || null
  }, [hasPlanInCollapsedSteps, planOpsSummary.operations, collapseBeforeIndex])

  const stepParts = useMemo(() => {
    if (!shouldCollapse || collapseBeforeIndex === -1) return []
    return messageParts.slice(0, collapseBeforeIndex)
  }, [messageParts, shouldCollapse, collapseBeforeIndex])

  const webSearchParts = messageParts.filter((part: any) =>
    part.type === "tool-WebSearch" && !nestedToolIds.has(part.toolCallId),
  )
  const sources = getWebSearchMessageSources(messageParts)
  const sourcesKey = JSON.stringify(sources)
  const webSearchSources = useMemo(() => sources, [sourcesKey])

  const finalParts = useMemo(() => {
    if (!shouldCollapse || collapseBeforeIndex === -1) return messageParts
    return messageParts.slice(collapseBeforeIndex)
  }, [messageParts, shouldCollapse, collapseBeforeIndex])

  const hasTextContent = useMemo(() =>
    messageParts.some((p: any) => p.type === "text" && p.text?.trim()),
    [messageParts]
  )

  const msgMetadata = message?.metadata as AgentMessageMetadata
  const messageTime = getMessageTime(msgMetadata?.createdAt ?? message?.createdAt)

  const renderPart = useCallback((part: any, idx: number, isFinal = false) => {
    if (part.type === "step-start") return null
    if (part.type === "tool-TaskOutput") return null

    if (part.toolCallId && orphanToolCallIds.has(part.toolCallId)) {
      if (!orphanFirstToolCallIds.has(part.toolCallId)) return null
      const parentId = part.toolCallId.split(":")[0]
      const group = orphanTaskGroups.get(parentId)
      if (group) {
        return (
          <AgentTaskTool
            key={idx}
            part={{
              type: "tool-Task",
              toolCallId: parentId,
              input: { subagent_type: "unknown-agent", description: "Incomplete task" },
            }}
            nestedTools={group.parts}
            chatStatus={status}
          />
        )
      }
    }

    if (part.toolCallId && nestedToolIds.has(part.toolCallId)) return null
    if (part.type === "exploring-group") return null

    if (part.type === "text") {
      if (!part.text?.trim()) return null
      const isFinalText = isFinal && idx === collapseBeforeIndex
      const isTextStreaming = isLastMessage && isStreaming
      return (
        <MemoizedTextPart
          key={idx}
          text={part.text}
          messageId={message.id}
          partIndex={idx}
          isFinalText={isFinalText}
          visibleStepsCount={webSearchParts.length ? 0 : visibleStepsCount}
          isStreaming={isTextStreaming}
          citationSources={webSearchParts.length ? webSearchSources : undefined}
        />
      )
    }

    if (part.type === "tool-Task") {
      const nestedTools = nestedToolsMap.get(part.toolCallId) || []
      return <AgentTaskTool key={idx} part={part} nestedTools={nestedTools} chatStatus={status} />
    }

    if (part.type === "tool-Bash") return <AgentBashTool key={idx} part={part} messageId={message.id} partIndex={idx} chatStatus={status} />
    if (part.type === "reasoning" || part.type === "tool-Thinking") {
      return (
        <AgentThinkingTool
          key={idx}
          part={toThinkingToolPart(part, message?.id, idx)}
          chatStatus={status}
        />
      )
    }

    // Plan files: unified handling
    // - In collapsed steps: all show mini indicator, last collapsed op's card shown separately after finalParts
    // - In final parts: all but last show mini indicator, last shows full card
    if (part.type === "tool-Write" || part.type === "tool-Edit") {
      const filePath = part.input?.file_path || ""
      if (isPlanFile(filePath.replace(/\\/g, "/"))) {
        // Use part.toolCallId to find operation since idx may be adjusted for collapsed parts
        const opIndex = planOpsSummary.operations.findIndex(op => op.part.toolCallId === part.toolCallId)
        if (opIndex === -1) return null

        const originalIndex = planOpsSummary.operations[opIndex]?.index ?? -1
        const isInCollapsedSteps = shouldCollapse && collapseBeforeIndex !== -1 && originalIndex < collapseBeforeIndex
        const isLastCollapsedOp = lastCollapsedPlanOp?.part.toolCallId === part.toolCallId
        const isLastOperation = opIndex === planOpsSummary.operations.length - 1

        // If this is the last collapsed plan op, hide it here (card shown after CollapsibleSteps)
        if (isInCollapsedSteps && isLastCollapsedOp) {
          return null
        }

        // Show mini indicator for:
        // - All operations in collapsed steps (except last collapsed, handled above)
        // - All operations except last in final parts
        const showMiniIndicator = isInCollapsedSteps || !isLastOperation

        if (showMiniIndicator) {
          const isWrite = part.type === "tool-Write"
          const { isPending } = getToolStatus(part, status)
          const isOpStreaming = isPending || (part.state === "input-streaming" && isStreaming && isLastMessage)

          return (
            <div key={idx} className="flex items-center gap-1.5 px-2 py-0.5">
              <span className="text-xs text-muted-foreground">
                {isOpStreaming ? (
                  <TextShimmer as="span">
                    {isWrite ? "Creating plan..." : "Updating plan..."}
                  </TextShimmer>
                ) : (
                  isWrite ? "Created plan" : "Updated plan"
                )}
              </span>
            </div>
          )
        }

        // Last operation in final parts: show full card
        return (
          <AgentPlanFileTool
            key={idx}
            part={part}
            chatStatus={status}
            subChatId={subChatId}
            isEdit={part.type === "tool-Edit"}
          />
        )
      }
    }

    if (part.type === "tool-Edit") return <AgentEditTool key={idx} part={part} messageId={message.id} partIndex={idx} chatStatus={status} chatId={chatId} />
    if (part.type === "tool-Write") return <AgentEditTool key={idx} part={part} messageId={message.id} partIndex={idx} chatStatus={status} chatId={chatId} />
    if (part.type === "tool-WebSearch") return null
    if (part.type === "tool-WebFetch") return <AgentWebFetchTool key={idx} part={part} chatStatus={status} />
    if (part.type === "tool-PlanWrite") return <AgentPlanTool key={idx} part={part} chatStatus={status} />

    // ExitPlanMode tool is hidden - plan is shown in sidebar instead
    if (part.type === "tool-ExitPlanMode") {
      return null
    }

    if (part.type === "tool-TodoWrite") {
      return <AgentTodoTool key={idx} part={part} chatStatus={status} subChatId={subChatId} />
    }

    if (part.type === "tool-AskUserQuestion") {
      const { isPending, isError } = getToolStatus(part, status)
      return (
        <AgentAskUserQuestionTool
          key={idx}
          input={part.input}
          result={part.result}
          errorText={(part as any).errorText || (part as any).error}
          state={isPending ? "call" : "result"}
          isError={isError}
          isStreaming={isStreaming && isLastMessage}
          toolCallId={part.toolCallId}
        />
      )
    }

    if (part.type in AgentToolRegistry) {
      const meta = AgentToolRegistry[part.type]
      const { isPending, isError } = getToolStatus(part, status)
      // Make Read tool clickable to open file in viewer
      const handleClick = part.type === "tool-Read" && onOpenFile && part.input?.file_path
        ? () => onOpenFile(part.input.file_path)
        : undefined
      return (
        <AgentToolCall
          key={idx}
          icon={meta.icon}
          title={meta.title(part)}
          subtitle={meta.subtitle?.(part)}
          tooltipContent={meta.tooltipContent?.(part, projectPath)}
          isPending={isPending}
          isError={isError}
          onClick={handleClick}
        />
      )
    }

    // MCP tool calls (pattern: tool-mcp__<server>__<tool>)
    const mcpInfo = parseMcpToolType(part.type)
    if (mcpInfo) {
      return (
        <AgentMcpToolCall
          key={idx}
          part={part}
          mcpInfo={mcpInfo}
          chatStatus={status}
        />
      )
    }

    if (part.type?.startsWith("tool-")) {
      return (
        <div key={idx} className="text-xs text-muted-foreground py-0.5 px-2">
          {part.type.replace("tool-", "")}
        </div>
      )
    }

    return null
  }, [nestedToolsMap, nestedToolIds, orphanToolCallIds, orphanFirstToolCallIds, orphanTaskGroups, collapseBeforeIndex, visibleStepsCount, status, isLastMessage, isStreaming, chatId, subChatId, message.id, planOpsSummary, shouldCollapse, lastCollapsedPlanOp, webSearchParts.length, webSearchSources])

  if (!message) return null

  return (
    <div
      data-assistant-message-id={message.id}
      className="group/message w-full mb-4"
    >
      <div className="flex flex-col gap-1.5">
        {shouldCollapse && visibleStepsCount > 0 && (
          <AgentActivitySteps stepsCount={visibleStepsCount} durationMs={msgMetadata?.durationMs}>
            {(() => {
              const taskGrouped = groupTaskTools(stepParts, nestedToolIds)
              const grouped = groupExploringTools(taskGrouped, nestedToolIds).filter(
                (part: any) => !part.toolCallId || !nestedToolIds.has(part.toolCallId),
              )
              const renderStep = (part: any, idx: number) => {
                if (part.type === "edit-group") return <AgentEditGroup key={`edits-${idx}`} parts={part.parts} chatId={chatId} />
                if (part.type === "tool-WebSearch") {
                  return part === webSearchParts[0] ? (
                    <AgentWebSearchCollapsible key="web-search" parts={webSearchParts} sources={webSearchSources} chatStatus={status} />
                  ) : null
                }
                if (part.type === "exploring-group") {
                  return (
                    <AgentExploringGroup
                      key={idx}
                      parts={part.parts}
                      chatStatus={status}
                      isStreaming={false}
                    />
                  )
                }
                if (part.type === "task-group") {
                  return (
                    <AgentTaskToolsGroup
                      key={idx}
                      parts={part.parts}
                      chatStatus={status}
                      isStreaming={false}
                      subChatId={subChatId}
                    />
                  )
                }
                return renderPart(part, messageParts.indexOf(part), false)
              }
              return groupActivityParts(grouped).map((group, index) =>
                group.kind === "content" ? (
                  renderStep(group.part, index)
                ) : (
                  <AgentActivityGroup key={`activity-${index}`} label={summarizeToolActivity(group.parts)}>
                    {groupAdjacentEdits(group.parts, new Set([...nestedToolIds, ...orphanToolCallIds])).map((part: any, partIndex: number) => renderStep(part, partIndex))}
                  </AgentActivityGroup>
                ),
              )
            })()}
          </AgentActivitySteps>
        )}

        {!shouldCollapse && webSearchParts.length > 0 && (
          <AgentWebSearchCollapsible parts={webSearchParts} sources={webSearchSources} chatStatus={status} turnInProgress={isStreaming && isLastMessage} />
        )}

        {(() => {
          // Apply both grouping functions: first task tools, then exploring tools
          const taskGrouped = groupTaskTools(finalParts, nestedToolIds)
          const grouped = groupAdjacentEdits(groupExploringTools(taskGrouped, nestedToolIds), new Set([...nestedToolIds, ...orphanToolCallIds]))
          return grouped.map((part: any, idx: number) => {
            if (part.type === "edit-group") return <AgentEditGroup key={`edits-${idx}`} parts={part.parts} chatId={chatId} />
            if (part.type === "exploring-group") {
              const isLast = idx === grouped.length - 1
              const isGroupStreaming = isStreaming && isLastMessage && isLast
              return (
                <AgentExploringGroup
                  key={idx}
                  parts={part.parts}
                  chatStatus={status}
                  isStreaming={isGroupStreaming}
                />
              )
            }
            if (part.type === "task-group") {
              const isLast = idx === grouped.length - 1
              const isGroupStreaming = isStreaming && isLastMessage && isLast
              return (
                <AgentTaskToolsGroup
                  key={idx}
                  parts={part.parts}
                  chatStatus={status}
                  isStreaming={isGroupStreaming}
                  subChatId={subChatId}
                />
              )
            }
            return renderPart(part, messageParts.indexOf(part), shouldCollapse)
          })
        })()}

        {/* Show plan card after finalParts if any plan operation was in collapsed steps */}
        {shouldCollapse && lastCollapsedPlanOp && (
          <AgentPlanFileTool
            part={lastCollapsedPlanOp.part}
            chatStatus={status}
            subChatId={subChatId}
            isEdit={lastCollapsedPlanOp.type === "edit"}
          />
        )}

        {shouldShowPlanning && (
          <AgentToolCall
            icon={AgentToolRegistry["tool-planning"].icon}
            title={AgentToolRegistry["tool-planning"].title({})}
            isPending={true}
            isError={false}
          />
        )}

      </div>

      {hasTextContent && (
        <div className="mt-1 flex min-h-7 items-center justify-between gap-2 px-2">
          <div className="flex min-w-0 items-center gap-1">
            {messageTime && (
              <time dateTime={messageTime.toISOString()} className="shrink-0 text-xs text-muted-foreground">
                {messageTime.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
              </time>
            )}
            {(!isStreaming || !isLastMessage) && (
              <div
                className={cn(
                  "flex items-center gap-0.5 transition-opacity duration-150 ease-out motion-reduce:duration-0",
                  isMobile
                    ? "opacity-100"
                    : "pointer-events-none opacity-0 group-hover/message:pointer-events-auto group-hover/message:opacity-100 group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100",
                )}
              >
              <CopyButton
                text={getMessageTextContent(message)}
                isMobile={isMobile}
              />
              <PlayButton
                text={getMessageTextContent(message)}
                isMobile={isMobile}
              />
              {onFork && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Fork options"
                      title="Fork options"
                      className="rounded-md p-1.5 transition-colors duration-150 ease-out hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <GitFork className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onSelect={() => onFork(message.id)}>
                      Fork from here
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <AgentMessageUsage metadata={msgMetadata} isStreaming={isStreaming} isMobile={isMobile} />
          </div>
        </div>
      )}

      {/* Git activity badges - commit/PR pills */}
      {(!isStreaming || !isLastMessage) && <GitActivityBadges parts={messageParts} chatId={chatId} subChatId={subChatId} />}

      {isDev && showMessageJson && (
        <div className="px-2 mt-2">
          <MessageJsonDisplay message={message} label="Assistant" />
        </div>
      )}
    </div>
  )
}, areMessagePropsEqual)
