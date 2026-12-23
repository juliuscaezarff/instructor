import { describe, expect, it } from "bun:test"

import { describeCodexError } from "./codex-error"

describe("describeCodexError", () => {
  it("explains how to recover from an inaccessible model", () => {
    expect(describeCodexError('{"code":"model_not_found","subreason":"model_not_in_accessible_catalog"}'))
      .toContain("Select another model")
  })

  it("preserves unrelated errors", () => {
    expect(describeCodexError("Network request failed")).toBe("Network request failed")
  })

  it("reports the model rejected by the provider, even if the selection differs", () => {
    expect(describeCodexError("The 'gpt-example' model is not supported", "gpt-other"))
      .toContain("Model gpt-example")
  })

  it("falls back to the selected model when the error omits its name", () => {
    expect(describeCodexError("model_not_found", "gpt-example"))
      .toContain("Model gpt-example")
  })
})
