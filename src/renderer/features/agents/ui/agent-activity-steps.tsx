import { ChevronDown, ListTree } from "lucide-react"
import type { ReactNode } from "react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../../components/ui/collapsible"
import { formatActivityDuration } from "../lib/activity-summary"

const triggerClass = "group inline-flex min-h-6 max-w-full items-center gap-1 rounded-md px-2 text-left text-xs text-muted-foreground transition-colors duration-150 [@media(hover:hover)]:hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
const chevronClass = "h-3.5 w-3.5 shrink-0 transition-transform duration-150 motion-reduce:transition-none group-data-[state=open]:rotate-180"

export function AgentActivitySteps({ stepsCount, durationMs, children }: {
  stepsCount: number
  durationMs?: number
  children: ReactNode
}) {
  const duration = formatActivityDuration(durationMs)
  const label = duration ? `Worked for ${duration}` : `${stepsCount} ${stepsCount === 1 ? "step" : "steps"}`

  return (
    <Collapsible className="mb-2" data-collapsible-steps="true">
      <CollapsibleTrigger className={triggerClass}>
        <span>{label}</span>
        <ChevronDown className={chevronClass} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

export function AgentActivityGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Collapsible>
      <CollapsibleTrigger className={triggerClass}>
        <ListTree className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{label}</span>
        <ChevronDown className={chevronClass} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent className="ml-3 mt-1 space-y-1.5 border-l border-border pl-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}
