import { describe, expect, it } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"

import { TextShimmer } from "./text-shimmer"

describe("TextShimmer", () => {
  it("retains the animation class when a caller sets text color and sizing", () => {
    const html = renderToStaticMarkup(
      <TextShimmer as="span" className="text-xs text-muted-foreground">Thinking</TextShimmer>,
    )
    expect(html).toContain("shimmer-text")
    expect(html).toContain("--text-shimmer-duration:2.4s")
    expect(html).toContain("Thinking")
  })
})
