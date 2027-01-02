"use client"

import { useSetAtom } from "jotai"
import { ChevronDown } from "lucide-react"
import { useId, useState } from "react"

import { GROK_BUILD_NAME, GROK_BUILD_PROVIDER, type AgentProviderId } from "../../../shared/agent-providers"
import codexSymbol from "../../assets/app-icons/Codex_color.svg?raw"
import { Button } from "../../components/ui/button"
import { ClaudeCodeIcon, CursorIcon } from "../../components/ui/icons"
import { Logo } from "../../components/ui/logo"
import { billingMethodAtom, codexOnboardingCompletedAtom, type BillingMethod } from "../../lib/atoms"
import { cn } from "../../lib/utils"
import { lastSelectedAgentIdAtom } from "../agents/atoms"

type ConnectionMethod = {
  id: NonNullable<BillingMethod>
  title: string
  description: string
}

type Provider = {
  id: AgentProviderId
  name: string
  icon: React.ReactNode
  methods: [ConnectionMethod, ...ConnectionMethod[]]
}

const codexMark = `data:image/svg+xml,${encodeURIComponent(codexSymbol)}`

const providers: Provider[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    icon: <ClaudeCodeIcon className="size-4 text-[#D97757]" />,
    methods: [
      { id: "claude-subscription", title: "Claude Pro/Max", description: "Use your Claude Pro or Max subscription." },
      { id: "api-key", title: "Anthropic API Key", description: "Pay-as-you-go with your own API key." },
      { id: "custom-model", title: "Custom Model", description: "Use a custom base URL and model." },
    ],
  },
  {
    id: "codex",
    name: "Codex",
    icon: <img src={codexMark} alt="" className="size-4" />,
    methods: [
      { id: "codex-subscription", title: "Codex Subscription", description: "Use your Codex ChatGPT login." },
      { id: "codex-api-key", title: "API Key", description: "Use your own OpenAI API key for Codex." },
    ],
  },
  {
    id: GROK_BUILD_PROVIDER,
    name: GROK_BUILD_NAME,
    icon: <CursorIcon className="size-4" />,
    methods: [
      {
        id: GROK_BUILD_PROVIDER,
        title: "Grok Build CLI",
        description: "Use the account signed in to the Grok CLI on this computer.",
      },
    ],
  },
]

const initialProviderCount = 3

export function BillingMethodPage() {
  const setBillingMethod = useSetAtom(billingMethodAtom)
  const setCodexOnboardingCompleted = useSetAtom(codexOnboardingCompletedAtom)
  const setLastSelectedAgent = useSetAtom(lastSelectedAgentIdAtom)
  const [method, setMethod] = useState(providers[0]!.methods[0].id)
  const [showMore, setShowMore] = useState(false)
  const moreProvidersId = useId()
  const selectedProvider = providers.find((provider) => provider.methods.some((option) => option.id === method))
  const primaryProviders = providers.slice(0, initialProviderCount)
  if (selectedProvider && !primaryProviders.includes(selectedProvider)) {
    primaryProviders[initialProviderCount - 1] = selectedProvider
  }
  const otherProviders = providers.filter((provider) => !primaryProviders.includes(provider))

  const handleContinue = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (method === "codex-subscription" || method === "codex-api-key") {
      setCodexOnboardingCompleted(false)
    }
    if (method === GROK_BUILD_PROVIDER) {
      setLastSelectedAgent(GROK_BUILD_PROVIDER)
    }
    setBillingMethod(method)
  }

  const renderProvider = (provider: Provider) => {
    const selected = provider.methods.some((option) => option.id === method)
    const hasMultipleMethods = provider.methods.length > 1
    return (
      <li
        key={provider.id}
        className={cn(
          "rounded-lg border motion-safe:transition-colors motion-safe:duration-150",
          selected ? "border-foreground/25" : "border-border",
          !hasMultipleMethods && "[@media(hover:hover)]:hover:bg-muted/40",
        )}
      >
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => {
            if (!selected) setMethod(provider.methods[0].id)
          }}
          className={cn(
            "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start",
            "outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary/70",
            hasMultipleMethods && !selected && "[@media(hover:hover)]:hover:bg-muted/40",
          )}
        >
          <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">
            {provider.icon}
          </span>
          <span className="min-w-0 grow text-sm font-medium">{provider.name}</span>
          <span
            aria-hidden="true"
            className={cn(
              "flex size-4 shrink-0 items-center justify-center rounded-full border",
              selected ? "border-foreground" : "border-muted-foreground/60",
            )}
          >
            {selected && <span className="size-2 rounded-full bg-foreground" />}
          </span>
        </button>

        <div
          inert={!selected}
          aria-hidden={!selected}
          className={cn(
            "grid transition-opacity duration-150 ease-out",
            "motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.2,0,0,1)]",
            selected ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            {hasMultipleMethods ? (
              <fieldset disabled={!selected} className="min-w-0 space-y-0.5 px-1.5 pb-1.5">
                <legend className="sr-only">Connect {provider.name} with</legend>
                {provider.methods.map((option) => (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5",
                      option.id === method ? "bg-muted" : "[@media(hover:hover)]:hover:bg-muted/60",
                    )}
                  >
                    <input
                      type="radio"
                      name={`connection-method-${provider.id}`}
                      value={option.id}
                      checked={option.id === method}
                      onChange={() => setMethod(option.id)}
                      className="mt-0.5 size-3.5 shrink-0 accent-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/70"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{option.title}</span>
                      <span className="block text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <p className="pb-2 pe-2.5 ps-10 text-xs leading-relaxed text-muted-foreground">
                {provider.methods[0].description}
              </p>
            )}
          </div>
        </div>
      </li>
    )
  }

  return (
    <div className="h-dvh overflow-y-auto overscroll-contain scroll-pb-4 scroll-pt-12 bg-background">
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 h-10"
        style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
      />

      <main className="flex min-h-full flex-col px-4 pb-8 pt-12">
        <form className="m-auto w-full max-w-[400px] space-y-6" onSubmit={handleContinue}>
          <header className="space-y-2 text-center">
            <div role="img" aria-label="Instructor" className="mx-auto mb-4 w-fit text-foreground">
              <Logo className="h-6 w-10" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight">Connect AI Provider</h1>
            <p className="text-sm text-muted-foreground">
              Choose how you'd like to connect your provider.
            </p>
          </header>

          <div className="space-y-1.5">
            <ul className="space-y-1.5" aria-label="AI providers">
              {primaryProviders.map(renderProvider)}
            </ul>
            {otherProviders.length > 0 && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  aria-expanded={showMore}
                  aria-controls={moreProvidersId}
                  className="h-8 w-full gap-1.5 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowMore((open) => !open)}
                >
                  {showMore ? "Show fewer providers" : `Show ${otherProviders.length} more providers`}
                  <ChevronDown aria-hidden="true" className={cn("size-3.5 motion-safe:transition-transform", showMore && "rotate-180")} />
                </Button>
                <ul id={moreProvidersId} hidden={!showMore} className="space-y-1.5" aria-label="More AI providers">
                  {otherProviders.map(renderProvider)}
                </ul>
              </>
            )}
          </div>

          <div className="space-y-2.5">
            <Button type="submit" className="h-9 w-full rounded-lg">Continue</Button>
            <p className="text-center text-xs text-muted-foreground">
              You can connect more providers in Settings.
            </p>
          </div>
        </form>
      </main>
    </div>
  )
}
