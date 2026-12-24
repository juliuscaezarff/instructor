"use client"

import { memo, useState } from "react"
import { TextShimmer } from "../../../components/ui/text-shimmer"
import {
  IconSpinner,
  CheckIcon,
} from "../../../components/ui/icons"
import { getToolStatus } from "./agent-tool-registry"
import { areToolPropsEqual } from "./agent-tool-utils"
import { cn } from "../../../lib/utils"
import { SkipForward } from "lucide-react"
import { ChainOfThought, ChainOfThoughtStep, ChainOfThoughtTrigger, ChainOfThoughtContent, ChainOfThoughtItem } from "../../../components/ui/chain-of-thought"

interface PlanStep {
  id: string
  title: string
  description?: string
  files?: readonly string[] | string[]
  estimatedComplexity?: "low" | "medium" | "high"
  status: "pending" | "in_progress" | "completed" | "skipped"
}

interface Plan {
  id: string
  title: string
  summary?: string
  steps: readonly PlanStep[] | PlanStep[]
  status: "draft" | "awaiting_approval" | "approved" | "in_progress" | "completed"
}

interface AgentPlanToolProps {
  part: {
    type: string
    toolCallId: string
    state?: string
    input?: {
      action?: "create" | "update" | "approve" | "complete"
      plan?: Plan
    }
    output?: {
      success?: boolean
      message?: string
    }
  }
  chatStatus?: string
}

const StepStatusIcon = ({ status, isPending }: { status: PlanStep["status"]; isPending?: boolean }) => {
  // During loading, show spinner for in_progress items
  if (isPending && status === "in_progress") {
    return (
      <div 
        className="w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ border: '0.5px solid hsl(var(--muted-foreground) / 0.3)' }}
      >
        <IconSpinner className="w-2.5 h-2.5" />
      </div>
    )
  }

  switch (status) {
    case "completed":
      return (
        <div 
          className="w-3.5 h-3.5 rounded-full bg-muted flex items-center justify-center flex-shrink-0"
          style={{ border: '0.5px solid hsl(var(--border))' }}
        >
          <CheckIcon className="w-2 h-2 text-muted-foreground" />
        </div>
      )
    case "in_progress":
      return (
        <div 
          className="w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ border: '0.5px solid hsl(var(--muted-foreground) / 0.3)' }}
        >
          <IconSpinner className="w-2.5 h-2.5" />
        </div>
      )
    case "skipped":
      return (
        <div 
          className="w-3.5 h-3.5 rounded-full bg-muted flex items-center justify-center flex-shrink-0"
          style={{ border: '0.5px solid hsl(var(--border))' }}
        >
          <SkipForward className="w-2 h-2 text-muted-foreground" />
        </div>
      )
    default:
      return (
        <div 
          className="w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ border: '0.5px solid hsl(var(--muted-foreground) / 0.3)' }}
        />
      )
  }
}

const ComplexityBadge = ({ complexity }: { complexity?: "low" | "medium" | "high" }) => {
  if (!complexity) return null
  
  return (
    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
      {complexity}
    </span>
  )
}

export const AgentPlanTool = memo(function AgentPlanTool({
  part,
  chatStatus,
}: AgentPlanToolProps) {
  const [isExpanded, setIsExpanded] = useState(false) // Collapsed by default
  const { isPending, isError, isInterrupted } = getToolStatus(part, chatStatus)

  const plan = part.input?.plan
  const action = part.input?.action || "create"
  
  if (!plan) {
    if (isError || isInterrupted) return <p className={cn("px-2 py-1 text-xs", isError ? "text-destructive" : "text-muted-foreground")}>{isError ? part.output?.message || "Plan update failed" : "Plan update interrupted"}</p>
    return null
  }

  const steps = plan.steps || []
  const completedCount = steps.filter(s => s.status === "completed").length
  const inProgressCount = steps.filter(s => s.status === "in_progress").length
  const totalSteps = steps.length

  // Determine header title based on action and status
  const getHeaderTitle = () => {
    if (isError) return "Plan update failed"
    if (isInterrupted) return "Plan update interrupted"
    if (isPending) {
      if (action === "create") return "Creating plan..."
      if (action === "approve") return "Approving plan..."
      if (action === "complete") return "Completing plan..."
      return "Updating plan..."
    }
    
    if (plan.status === "awaiting_approval") return "Plan ready for review"
    if (plan.status === "completed") return "Plan completed"
    if (plan.status === "approved") return "Plan approved"
    return plan.title
  }

  // Progress text
  const getProgressText = () => {
    if (totalSteps === 0) return null
    if (completedCount === totalSteps) {
      return `${completedCount} of ${totalSteps} Completed`
    }
    if (inProgressCount > 0) {
      return `${completedCount} of ${totalSteps} Completed, ${inProgressCount} in progress`
    }
    return `${completedCount} of ${totalSteps} Completed`
  }

  return (
    <div className="px-2 py-1 text-xs">
      <button type="button" aria-expanded={isExpanded} onClick={() => setIsExpanded(value => !value)} className="inline-flex items-center gap-2 rounded-md py-1 text-left text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        {isPending ? <TextShimmer as="span">{getHeaderTitle()}</TextShimmer> : <span className="font-medium">{getHeaderTitle()}</span>}
        {totalSteps > 0 && <span className="text-muted-foreground/70 tabular-nums">{completedCount}/{totalSteps}</span>}
        <span aria-hidden="true" className={cn("transition-transform duration-200 motion-reduce:transition-none", isExpanded && "rotate-180")}>⌄</span>
      </button>
      {isExpanded && <div className="mt-2 space-y-3">
        {plan.summary && <p className="text-muted-foreground">{plan.summary}</p>}
        {totalSteps > 0 && <p className="text-muted-foreground/70">{getProgressText()}</p>}
        <ChainOfThought>{steps.map((step, index) => {
          const hasDetails = Boolean(step.description || step.files?.length || step.estimatedComplexity)
          const icon = <StepStatusIcon status={step.status} isPending={isPending} />
          if (!hasDetails) return <ChainOfThoughtStep key={step.id || index} className="text-xs"><div className="flex items-center gap-2 text-muted-foreground">{icon}<span>{step.title}</span><span className="sr-only">{step.status.replace("_", " ")}</span></div></ChainOfThoughtStep>
          return <ChainOfThoughtStep key={step.id || index}><ChainOfThoughtTrigger leftIcon={icon} className="text-xs">{step.title}<span className="sr-only"> — {step.status.replace("_", " ")}</span></ChainOfThoughtTrigger><ChainOfThoughtContent><ChainOfThoughtItem className="space-y-1 text-xs">{step.description && <p>{step.description}</p>}{step.files?.map(file => <p key={file} className="break-all font-mono">{file}</p>)}{step.estimatedComplexity && <ComplexityBadge complexity={step.estimatedComplexity} />}</ChainOfThoughtItem></ChainOfThoughtContent></ChainOfThoughtStep>
        })}</ChainOfThought>
        {plan.status === "awaiting_approval" && <p className="text-muted-foreground">Awaiting your approval to proceed</p>}
      </div>}
    </div>
  )
}, areToolPropsEqual)
