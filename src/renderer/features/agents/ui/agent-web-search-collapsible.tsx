"use client"

import { WebSearch } from "../../../components/ui/web-search"
import type { WebSource } from "../../../components/ui/web-search"
import { getToolStatus } from "./agent-tool-registry"

interface AgentWebSearchCollapsibleProps {
  parts: any[]
  sources: WebSource[]
  chatStatus?: string
  turnInProgress?: boolean
}

export function AgentWebSearchCollapsible({
  parts,
  sources,
  chatStatus,
  turnInProgress = false,
}: AgentWebSearchCollapsibleProps) {
  const statuses = parts.map((part) => ({ ...getToolStatus(part, chatStatus), explicitError: part.state === "error" }))
  const isPending = turnInProgress || statuses.some((status) => status.isPending && !status.explicitError)
  const isError = !isPending && statuses.length > 0 && statuses.every((status) => status.isError || status.explicitError)
  const isInterrupted = !isPending && !isError && statuses.some((status) => status.isInterrupted)
  const lastPart = parts[parts.length - 1]
  const query = typeof lastPart?.input?.query === "string" ? lastPart.input.query : ""
  const label = isError ? "Web search failed"
    : isInterrupted ? "Web search interrupted"
    : !isPending && sources.length > 0 ? `${sources.length} ${sources.length === 1 ? "source" : "sources"} found`
    : !isPending && sources.length === 0 ? "Searched web"
    : undefined

  return (
    <div className="px-2 py-1">
      <WebSearch
        sources={sources}
        status={isPending ? "searching" : "done"}
        query={query}
        label={label}
        defaultOpen
        className="w-full max-w-[560px]"
      />
    </div>
  )
}
