import { describe, expect, it } from "bun:test"
import { readUIMessageStream } from "ai"

import { getMessageTime } from "./message-time"

describe("getMessageTime", () => {
  it("parses stored timestamps", () => {
    expect(getMessageTime("2026-12-23T02:14:00.000Z")?.toISOString())
      .toBe("2026-12-23T02:14:00.000Z")
  })

  it("does not invent a time for older or invalid messages", () => {
    expect(getMessageTime(undefined)).toBeNull()
    expect(getMessageTime("invalid")).toBeNull()
  })

  it("retains the timestamp when later stream metadata arrives", async () => {
    const createdAt = "2026-12-23T02:14:00.000Z"
    const stream = new ReadableStream<any>({
      start(controller) {
        controller.enqueue({ type: "start", messageId: "assistant-1", messageMetadata: { createdAt } })
        controller.enqueue({ type: "text-start", id: "text-1" })
        controller.enqueue({ type: "text-delta", id: "text-1", delta: "Hello" })
        controller.enqueue({ type: "text-end", id: "text-1" })
        controller.enqueue({ type: "finish", messageMetadata: { model: "example" } })
        controller.close()
      },
    })
    let latest: any
    for await (const message of readUIMessageStream({ stream })) latest = message
    expect(latest.metadata).toEqual({ createdAt, model: "example" })
  })
})
