import { useState } from "react"
import { Github, Puzzle, X } from "lucide-react"
import { PluginFilledIcon } from "../../../components/ui/icons"
import { Popover, PopoverContent, PopoverTrigger } from "../../../components/ui/popover"
import type { HomeIntegration } from "../lib/home-integrations"

const MAX_VISIBLE = 4

function IntegrationIcon({ entry }: { entry: HomeIntegration }) {
  const initial = Array.from(entry.name.trim())[0]?.toLocaleUpperCase()
  return <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-background bg-muted text-[10px] font-medium text-foreground/80">{entry.name.toLowerCase() === "github" ? <Github className="h-3.5 w-3.5" /> : initial || <Puzzle className="h-3 w-3" />}</span>
}

const statusLabels: Record<HomeIntegration["status"], string> = {
  connected: "Connected",
  configured: "Configured",
  enabled: "Enabled",
  authenticated: "GitHub CLI authenticated",
  "needs-auth": "Needs authorization",
  "pending-approval": "Approval required",
  unavailable: "Unavailable",
  unknown: "Status unknown",
}

export function HomeIntegrationsStrip({ integrations, agentName, onDismiss }: { integrations: readonly HomeIntegration[]; agentName: string; onDismiss: () => void }) {
  const [open, setOpen] = useState(false)
  if (!integrations.length) return null
  const available = integrations.filter(entry => entry.availability === "agent")
  const others = integrations.filter(entry => entry.availability === "other")
  const visible = [...available, ...others].slice(0, MAX_VISIBLE)
  const remaining = integrations.length - visible.length

  const renderEntries = (entries: readonly HomeIntegration[]) => <ul className="space-y-0.5">{entries.map(entry => <li key={entry.id} className="flex min-w-0 items-start gap-2 rounded-lg px-2 py-1.5"><IntegrationIcon entry={entry} /><div className="min-w-0 flex-1"><p className="break-words text-xs font-medium text-foreground">{entry.name}</p>{entry.status === "enabled" && <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">Availability for this agent is not confirmed</p>}{entry.status === "authenticated" && <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">Authenticated on this computer</p>}{entry.githubCliAuthenticated && <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">GitHub CLI also authenticated</p>}</div><span className="max-w-[45%] shrink-0 text-right text-[11px] leading-snug text-muted-foreground">{entry.status === "authenticated" ? "Authenticated" : statusLabels[entry.status]}</span></li>)}</ul>

  return <div role="region" aria-label="Integrations" onClick={event => event.stopPropagation()} className="relative -mt-2 flex min-h-[36px] min-w-0 items-center justify-between gap-1.5 px-2.5 pb-0.5 pt-2.5 text-xs text-muted-foreground">
    <div className="flex min-w-0 items-center gap-1.5"><PluginFilledIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="truncate">Integrations</span></div>
    <div className="flex shrink-0 items-center gap-0.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild><button type="button" aria-label={`View ${integrations.length} ${integrations.length === 1 ? "integration" : "integrations"}`} className="flex min-h-6 items-center rounded-full px-1 outline-offset-2 transition-colors hover:bg-foreground/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">{visible.map(entry => <span key={entry.id} className="-ml-1 first:ml-0" title={entry.name}><IntegrationIcon entry={entry} /></span>)}{remaining > 0 && <span className="ml-1 text-[11px] tabular-nums">+{remaining}</span>}</button></PopoverTrigger>
        <PopoverContent align="end" sideOffset={6} className="w-72 max-w-[calc(100vw-2rem)] rounded-xl p-1.5">
          <div className="px-2 pb-2 pt-1"><p className="text-xs font-medium text-foreground">Integrations</p><p className="mt-0.5 break-words text-[11px] text-muted-foreground">Current agent: {agentName}</p></div>
          <div className="max-h-72 space-y-2 overflow-y-auto overscroll-contain">
            {available.length > 0 && <section aria-labelledby="home-agent-integrations"><h3 id="home-agent-integrations" className="px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Available to this agent</h3>{available.some(entry => entry.status === "configured") && <p className="px-2 pb-1 text-[11px] leading-snug text-muted-foreground">Configured tools may require additional access.</p>}{renderEntries(available)}</section>}
            {others.length > 0 && <section aria-labelledby="home-other-integrations"><h3 id="home-other-integrations" className="px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Other integrations</h3>{renderEntries(others)}</section>}
          </div>
        </PopoverContent>
      </Popover>
      <button type="button" aria-label="Hide integrations" onClick={onDismiss} className="flex h-6 w-6 items-center justify-center rounded-full outline-offset-2 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
    </div>
  </div>
}
