"use client"

import { memo, useState, useMemo, useEffect, useRef, useCallback } from "react"
import { useAtom, useAtomValue } from "jotai"
import { TextShimmer } from "../../../components/ui/text-shimmer"
import {
  IconSpinner,
  CheckIcon,
  PlanIcon,
  IconDoubleChevronRight,
  IconArrowRight,
} from "../../../components/ui/icons"
import { getToolStatus } from "./agent-tool-registry"
import { areToolPropsEqual } from "./agent-tool-utils"
import { cn } from "../../../lib/utils"
import { Circle } from "lucide-react"
import { ChainOfThought, ChainOfThoughtStep } from "../../../components/ui/chain-of-thought"
import { AgentToolCall } from "./agent-tool-call"
import { currentTodosAtomFamily } from "../atoms"
import { alwaysExpandTodoListAtom } from "../../../lib/atoms"

export interface TodoItem {
  content: string
  status: "pending" | "in_progress" | "completed"
  activeForm?: string
}

interface AgentTodoToolProps {
  part: {
    type: string
    toolCallId: string
    state?: string
    input?: {
      todos?: TodoItem[]
    }
    output?: {
      oldTodos?: TodoItem[]
      newTodos?: TodoItem[]
    }
  }
  chatStatus?: string
  subChatId?: string // Required for syncing todos across tool calls
}

interface TodoChange {
  todo: TodoItem
  oldStatus?: TodoItem["status"]
  newStatus: TodoItem["status"]
  index: number
}

type ChangeType = "creation" | "single" | "multiple"

interface DetectedChanges {
  type: ChangeType
  items: TodoChange[]
}

// Detect what changed between old and new todos
function detectChanges(
  oldTodos: TodoItem[],
  newTodos: TodoItem[],
): DetectedChanges {
  // If no old todos, this is a creation - show full list ONCE
  if (!oldTodos || oldTodos.length === 0) {
    return {
      type: "creation",
      items: newTodos.map((todo, index) => ({
        todo,
        newStatus: todo.status,
        index,
      })),
    }
  }

  // Find what changed
  const changes: TodoChange[] = []
  newTodos.forEach((newTodo, index) => {
    const oldTodo = oldTodos[index]
    if (!oldTodo || oldTodo.status !== newTodo.status) {
      changes.push({
        todo: newTodo,
        oldStatus: oldTodo?.status,
        newStatus: newTodo.status,
        index,
      })
    }
  })

  // Single change - show compact mode
  if (changes.length === 1) {
    return { type: "single", items: changes }
  }

  // Multiple changes - also show compact mode (not full list)
  // User can always expand the creation tool to see full plan
  return { type: "multiple", items: changes }
}

// Get status verb for compact display
function getStatusVerb(status: TodoItem["status"], content: string): string {
  switch (status) {
    case "in_progress":
      return `Started: ${content}`
    case "completed":
      return `Finished: ${content}`
    case "pending":
      return `Created: ${content}`
    default:
      return content
  }
}

const TodoStatusIcon = ({
  status,
  isPending,
}: {
  status: TodoItem["status"]
  isPending?: boolean
}) => {
  // During loading, show arrow for in_progress items with foreground background
  if (isPending && status === "in_progress") {
    return (
      <div className="w-3.5 h-3.5 rounded-full bg-foreground flex items-center justify-center flex-shrink-0">
        <IconArrowRight className="w-2 h-2 text-background" />
      </div>
    )
  }

  switch (status) {
    case "completed":
      return (
        <div
          className="w-3.5 h-3.5 rounded-full bg-muted flex items-center justify-center flex-shrink-0"
          style={{ border: "0.5px solid hsl(var(--border))" }}
        >
          <CheckIcon className="w-2 h-2 text-muted-foreground" />
        </div>
      )
    case "in_progress":
      return (
        <div className="w-3.5 h-3.5 rounded-full bg-foreground flex items-center justify-center flex-shrink-0">
          <IconArrowRight className="w-2 h-2 text-background" />
        </div>
      )
    default:
      return (
        <div
          className="w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ border: "0.5px solid hsl(var(--muted-foreground) / 0.3)" }}
        />
      )
  }
}

// Memoized status icon map to avoid recreating on each render
// For compact change items (multiple updates view)
const STATUS_ICONS = {
  completed: CheckIcon,
  in_progress: IconDoubleChevronRight,
  pending: Circle,
} as const

// For AgentToolCall icon (single update view) - use IconSpinner for in_progress
const TOOL_CALL_ICONS = {
  completed: CheckIcon,
  in_progress: IconSpinner,
  pending: Circle,
} as const

// Memoized component for rendering individual todo change items
const TodoChangeItem = memo(function TodoChangeItem({
  change,
  showSeparator,
}: {
  change: TodoChange
  showSeparator: boolean
}) {
  const StatusIcon = STATUS_ICONS[change.newStatus] || STATUS_ICONS.pending
  return (
    <div className="flex items-center gap-1 flex-shrink-0">
      <StatusIcon className="w-3 h-3" />
      <span className="truncate">{change.todo.content}</span>
      {showSeparator && <span className="mx-0.5">,</span>}
    </div>
  )
})

export const AgentTodoTool = memo(function AgentTodoTool({
  part,
  chatStatus,
  subChatId,
}: AgentTodoToolProps) {
  // User preference for always expanded to-do list
  const alwaysExpandTodoList = useAtomValue(alwaysExpandTodoListAtom)

  // Synced todos state - scoped per subChatId to prevent cross-chat conflicts
  // Uses a stable key to ensure proper isolation between different sub-chats
  const todosAtom = useMemo(
    () => currentTodosAtomFamily(subChatId || "default"),
    [subChatId],
  )
  const [todoState, setTodoState] = useAtom(todosAtom)
  const syncedTodos = todoState.todos
  const creationToolCallId = todoState.creationToolCallId

  // Use refs to track values without triggering effect re-runs
  // This prevents infinite loops when the effect updates the atom
  const syncedTodosRef = useRef(syncedTodos)
  syncedTodosRef.current = syncedTodos

  const creationToolCallIdRef = useRef(creationToolCallId)
  creationToolCallIdRef.current = creationToolCallId

  // Get todos from input or output.newTodos
  const rawOldTodos = part.output?.oldTodos || []
  const newTodos = part.input?.todos || part.output?.newTodos || []

  // Check if we're still streaming input (data not yet complete)
  const isStreaming = part.state === "input-streaming" && (chatStatus === undefined || chatStatus === "streaming" || chatStatus === "submitted")

  // Determine if this is the creation tool call
  // A tool call is the "creation" if:
  // 1. It's the first tool call (creationToolCallId is null) OR
  // 2. It matches the stored creationToolCallId
  // 3. NEW: This is a new generation - detected when:
  //    - output.oldTodos explicitly exists and is empty (server confirmed this is a new list)
  //    - we have newTodos (creation always has new todos)
  //    - there are existing syncedTodos from previous generation
  //    - this is a different tool call than the stored creation one
  // IMPORTANT: Check if output.oldTodos is explicitly an empty array, not just missing
  // If output doesn't exist yet or oldTodos is undefined, we can't determine if it's new generation
  const hasOutputWithEmptyOldTodos = part.output !== undefined &&
    'oldTodos' in part.output &&
    Array.isArray(part.output.oldTodos) &&
    part.output.oldTodos.length === 0
  const isNewGeneration = hasOutputWithEmptyOldTodos &&
    newTodos.length > 0 &&
    syncedTodos.length > 0 &&
    creationToolCallId !== null &&
    creationToolCallId !== part.toolCallId
  const isCreationToolCall = creationToolCallId === null || creationToolCallId === part.toolCallId || isNewGeneration

  // Use syncedTodos as fallback for oldTodos when output hasn't arrived yet
  // This prevents flickering: without this, when a new tool call arrives with
  // input.todos but no output.oldTodos yet, detectChanges would see empty oldTodos
  // and incorrectly treat it as "creation", showing the full list momentarily
  // before output arrives and it switches to compact "single"/"multiple" mode
  const oldTodos = useMemo(() => {
    // If we have oldTodos from output, use them
    if (rawOldTodos.length > 0) {
      return rawOldTodos
    }
    // Only use syncedTodos if this is NOT the creation tool call
    // This prevents the bug where the creation tool call would see its own todos as "old"
    if (syncedTodos.length > 0 && !isCreationToolCall) {
      return syncedTodos
    }
    // Otherwise this is truly a creation (first tool call, or same tool call that set syncedTodos)
    return []
  }, [rawOldTodos, syncedTodos, isCreationToolCall])

  // Detect what changed - memoize to avoid recalculation
  const changes = useMemo(
    () => detectChanges(oldTodos, newTodos),
    [oldTodos, newTodos],
  )

  // State for expanded/collapsed - initialize based on user preference
  const [isExpanded, setIsExpanded] = useState(alwaysExpandTodoList)
  const { isPending, isError, isInterrupted } = getToolStatus(part, chatStatus)

  // Sync isExpanded with alwaysExpandTodoList preference when it changes
  // Only auto-expand, don't auto-collapse (respect user's manual collapse)
  useEffect(() => {
    if (alwaysExpandTodoList && !isExpanded) {
      setIsExpanded(true)
    }
  }, [alwaysExpandTodoList]) // eslint-disable-line react-hooks/exhaustive-deps

  // Memoized click handlers to prevent inline function re-creation
  const handleToggleExpand = useCallback(() => {
    setIsExpanded(prev => !prev)
  }, [])

  // Update synced todos whenever newTodos change
  // This keeps the creation tool in sync with all updates
  useEffect(() => {
    if (newTodos.length > 0) {
      // Use refs to get current values without adding them to dependencies
      // This prevents infinite loops: effect updates atom -> state changes -> effect runs again
      const currentSyncedTodos = syncedTodosRef.current
      const currentCreationToolCallId = creationToolCallIdRef.current

      // Compute these inside the effect to avoid dependency issues
      // These values depend on syncedTodos/creationToolCallId which change when we call setTodoState
      const hasOutputWithEmptyOldTodos = part.output !== undefined &&
        'oldTodos' in part.output &&
        Array.isArray(part.output.oldTodos) &&
        part.output.oldTodos.length === 0

      const isNewGenerationLocal = hasOutputWithEmptyOldTodos &&
        newTodos.length > 0 &&
        currentSyncedTodos.length > 0 &&
        currentCreationToolCallId !== null &&
        currentCreationToolCallId !== part.toolCallId

      const isCreationToolCallLocal = currentCreationToolCallId === null ||
        currentCreationToolCallId === part.toolCallId ||
        isNewGenerationLocal

      // Only update if:
      // 1. This is the creation tool call (always update), OR
      // 2. newTodos has at least as many items as syncedTodos (prevents partial streaming overwrites)
      // During streaming, JSON parsing may return partial arrays, causing temporary drops in length
      const shouldUpdate = isCreationToolCallLocal || newTodos.length >= currentSyncedTodos.length

      // If this is a new generation, reset the creationToolCallId to this tool call
      const newCreationId = isNewGenerationLocal
        ? part.toolCallId
        : (currentCreationToolCallId === null ? part.toolCallId : currentCreationToolCallId)

      if (shouldUpdate) {
        // Prevent infinite loop: check if todos actually changed before updating
        // Compare by serializing to JSON - if content is the same, skip update
        const newTodosJson = JSON.stringify(newTodos)
        const syncedTodosJson = JSON.stringify(currentSyncedTodos)

        if (newTodosJson !== syncedTodosJson || currentCreationToolCallId !== newCreationId) {
          setTodoState({ todos: newTodos, creationToolCallId: newCreationId })
        }
      }
    }
  }, [newTodos, setTodoState, part.toolCallId, part.output])

  // For UPDATE tool calls while streaming, show "Updating..." placeholder
  // This check MUST come BEFORE the newTodos.length === 0 check
  // Otherwise we return null when newTodos is empty during streaming updates
  if (!isCreationToolCall && isStreaming) {
    return (
      <div className="flex items-start gap-1.5 py-0.5 rounded-md px-2">
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
            <span className="font-medium whitespace-nowrap flex-shrink-0">
              <TextShimmer
                as="span"
                className="inline-flex items-center text-xs leading-none h-4 m-0"
              >
                Updating to-dos...
              </TextShimmer>
            </span>
          </div>
        </div>
      </div>
    )
  }

  // Early streaming state - show placeholder for CREATION only
  if (
    newTodos.length === 0 ||
    (isStreaming && !part.input?.todos)
  ) {
    // For update tool calls (not creation), return null to avoid showing placeholder
    // Note: This branch is only reached when !isStreaming (update streaming handled above)
    if (!isCreationToolCall) {
      return null
    }

    // For creation tool calls, show the placeholder - also sticky with top offset
    // z-[5] ensures todo stays below user message (z-10) when both are sticky
    return (
      <div className="px-2 py-1">
        <div>
          <div className="flex items-center gap-1.5">
            <PlanIcon className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <span className="text-xs font-medium whitespace-nowrap flex-shrink-0">
              {isPending ? (
                <TextShimmer
                  as="span"
                  className="inline-flex items-center text-xs leading-none h-4 m-0"
                >
                  Creating to-do list...
                </TextShimmer>
              ) : (
                isError ? "To-do update failed" : isInterrupted ? "To-do update interrupted" : "Creating to-do list..."
              )}
            </span>
          </div>
        </div>
      </div>
    )
  }

  // COMPACT MODE: Single update - render as simple tool call
  // Skip compact mode if user prefers always expanded and this is the creation tool call
  if (changes.type === "single" && !(alwaysExpandTodoList && isCreationToolCall)) {
    const change = changes.items[0]
    // Use stable icon reference from TOOL_CALL_ICONS map
    const IconComponent = TOOL_CALL_ICONS[change.newStatus] || TOOL_CALL_ICONS.pending

    // For in_progress status with activeForm, use activeForm as the title text
    // to avoid duplication (content + activeForm both shown)
    const titleText =
      change.newStatus === "in_progress" && change.todo.activeForm
        ? change.todo.activeForm
        : change.todo.content

    return (
      <AgentToolCall
        icon={IconComponent}
        title={getStatusVerb(change.newStatus, titleText)}
        isPending={isPending}
        isError={false}
      />
    )
  }

  // COMPACT MODE: Multiple updates - render as custom component with icons
  // Skip compact mode if user prefers always expanded and this is the creation tool call
  if (changes.type === "multiple" && !(alwaysExpandTodoList && isCreationToolCall)) {
    const completedChanges = changes.items.filter(
      (c) => c.newStatus === "completed",
    ).length
    const startedChanges = changes.items.filter(
      (c) => c.newStatus === "in_progress",
    ).length

    // Build summary title
    let summaryTitle = "Updated to-dos"
    if (completedChanges > 0 && startedChanges === 0) {
      summaryTitle = `Finished ${completedChanges} ${completedChanges === 1 ? "task" : "tasks"}`
    } else if (startedChanges > 0 && completedChanges === 0) {
      summaryTitle = `Started ${startedChanges} ${startedChanges === 1 ? "task" : "tasks"}`
    } else if (completedChanges > 0 && startedChanges > 0) {
      summaryTitle = `Updated ${changes.items.length} ${changes.items.length === 1 ? "task" : "tasks"}`
    }

    // Limit displayed items to avoid overflow
    const MAX_VISIBLE_ITEMS = 3
    const visibleItems = changes.items.slice(0, MAX_VISIBLE_ITEMS)
    const remainingCount = changes.items.length - MAX_VISIBLE_ITEMS

    return (
      <div className="flex items-start gap-1.5 py-0.5 rounded-md px-2">
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
            <span className="font-medium whitespace-nowrap flex-shrink-0">
              {isPending ? (
                <TextShimmer
                  as="span"
                  className="inline-flex items-center text-xs leading-none h-4 m-0"
                >
                  {summaryTitle}
                </TextShimmer>
              ) : (
                summaryTitle
              )}
            </span>
            <div className="flex items-center gap-1 text-muted-foreground/60 font-normal truncate min-w-0">
              {visibleItems.map((c, idx) => (
                <TodoChangeItem
                  key={idx}
                  change={c}
                  showSeparator={idx < visibleItems.length - 1}
                />
              ))}
              {remainingCount > 0 && (
                <span className="text-muted-foreground/60 whitespace-nowrap flex-shrink-0">
                  +{remainingCount} more
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // FULL MODE: Creation - render as expandable list
  // Use syncedTodos to show the current state (synced with all updates)
  const displayTodos = syncedTodos.length > 0 ? syncedTodos : newTodos
  const completedCount = displayTodos.filter(
    (t) => t.status === "completed",
  ).length
  const totalTodos = displayTodos.length
  // Find current task (first in_progress, or first pending if none in progress)
  const currentTask = displayTodos.find((t) => t.status === "in_progress")
    || displayTodos.find((t) => t.status === "pending")

  return (
    <div className="px-2 py-1 text-xs">
      <button type="button" onClick={handleToggleExpand} aria-expanded={isExpanded} className="inline-flex items-center gap-2 rounded-md py-1 text-left text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        <PlanIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className={cn("font-medium", isError && "text-destructive")}>{isError ? "To-do update failed" : isInterrupted ? "To-do update interrupted" : "To-dos"}</span>
        <span className="tabular-nums text-muted-foreground/70">{completedCount}/{totalTodos} completed</span>
        <span aria-hidden="true" className={cn("transition-transform duration-200 motion-reduce:transition-none", isExpanded && "rotate-180")}>⌄</span>
      </button>
      {isExpanded ? <div className="mt-2"><ChainOfThought>{displayTodos.map((todo, index) => <ChainOfThoughtStep key={index}><div className="flex items-start gap-2 text-muted-foreground"><TodoStatusIcon status={todo.status} isPending={isPending} /><span className={cn("text-xs", todo.status === "in_progress" && "text-foreground")}>{todo.status === "in_progress" && todo.activeForm ? todo.activeForm : todo.content}</span><span className="sr-only">{todo.status.replace("_", " ")}</span></div></ChainOfThoughtStep>)}</ChainOfThought></div> : currentTask && <div className="mt-1 pl-5 text-muted-foreground/75">{currentTask.status === "in_progress" ? currentTask.activeForm || currentTask.content : currentTask.content}</div>}
    </div>
  )
}, areToolPropsEqual)
