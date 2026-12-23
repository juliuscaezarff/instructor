import { describe, expect, it } from "bun:test"

import {
  FALLBACK_CODEX_MODELS,
  getCatalogSelectionUpdate,
  getAdvertisedCodexModels,
  getCodexModelId,
  normalizeAdvertisedCodexModels,
  resolveAvailableModel,
} from "./agent-models"

describe("agent model catalogs", () => {
  it("extracts models advertised by modern ACP sessions, including groups", () => {
    expect(getAdvertisedCodexModels([
      { category: "mode", currentValue: "agent", options: [] },
      { category: "model", currentValue: "model-a", options: [
        { value: "model-a", name: "Model A" },
        { options: [{ value: "model-b", name: "Model B", description: "Example" }] },
      ] },
    ])).toEqual({
      models: [
        { modelId: "model-a", name: "Model A", description: undefined },
        { modelId: "model-b", name: "Model B", description: "Example" },
      ],
      currentModelId: "model-a",
    })
  })

  it("uses the maintained fallback catalog when ACP discovery is unavailable", () => {
    expect(normalizeAdvertisedCodexModels(undefined)).toEqual(
      FALLBACK_CODEX_MODELS,
    )
    expect(FALLBACK_CODEX_MODELS.map((model) => model.id)).not.toContain(
      "gpt-5.2-codex",
    )
  })

  it("groups legacy ACP model IDs by reasoning effort", () => {
    const models = normalizeAdvertisedCodexModels([
      { modelId: "gpt-example/low", name: "GPT Example (Low)" },
      { modelId: "gpt-example/high", name: "GPT Example (High)" },
    ])

    expect(models).toEqual([
      {
        id: "gpt-example",
        name: "GPT Example",
        thinkings: ["low", "high"],
        thinkingInModelId: true,
      },
    ])
    expect(getCodexModelId(models[0]!, "high")).toBe("gpt-example/high")
  })

  it("keeps modern ACP model IDs unchanged", () => {
    const models = normalizeAdvertisedCodexModels([
      { modelId: "gpt-6-astra", name: "GPT-6 Astra" },
    ])

    expect(getCodexModelId(models[0]!, "high")).toBe("gpt-6-astra")
  })

  it("migrates a stale selection to the first available provider model", () => {
    const models = [{ id: "current-model" }, { id: "other-model" }]

    expect(resolveAvailableModel(models, "retired-model")).toEqual(models[0])
    expect(resolveAvailableModel(models, "other-model")).toEqual(models[1])
  })

  it("preserves saved model and reasoning preferences while loading or using a fallback catalog", () => {
    const fallbackModels = ["fallback-model"]
    const fallbackThinking = ["high"]

    for (const [source, loading] of [
      ["fallback", true],
      ["fallback", false],
      ["provider", true],
    ] as const) {
      expect(getCatalogSelectionUpdate(fallbackModels, "saved-model", "fallback-model", source, loading)).toBeUndefined()
      expect(getCatalogSelectionUpdate(fallbackThinking, "low", "high", source, loading)).toBeUndefined()
    }
  })

  it("only replaces unavailable selections after the provider confirms the catalog", () => {
    expect(getCatalogSelectionUpdate(["current", "other"], "retired", "current", "provider", false)).toBe("current")
    expect(getCatalogSelectionUpdate(["low", "high"], "low", "high", "provider", false)).toBeUndefined()
    expect(getCatalogSelectionUpdate(["high"], "low", "high", "provider", false)).toBe("high")
    expect(getCatalogSelectionUpdate([], "saved", "fallback", "provider", false)).toBeUndefined()
  })
})
