"use client"

import { cn } from "../../../lib/utils"
import { getMessageTime } from "../lib/message-time"
import { CopyButton } from "./message-action-buttons"

export function UserMessageActions({ text, createdAt, isMobile }: {
  text: string
  createdAt: unknown
  isMobile: boolean
}) {
  const time = getMessageTime(createdAt)
  if (!time && !text.trim()) return null

  return (
    <div className="mt-1 flex min-h-7 items-center justify-end gap-1 px-1">
      {text.trim() && (
        <div className={cn(
          "transition-opacity duration-150 ease-out motion-reduce:transition-none",
          isMobile
            ? "opacity-100"
            : "pointer-events-none opacity-0 group-hover/user-message:pointer-events-auto group-hover/user-message:opacity-100 group-focus-within/user-message:pointer-events-auto group-focus-within/user-message:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100",
        )}>
          <CopyButton text={text} isMobile={isMobile} />
        </div>
      )}
      {time && (
        <time dateTime={time.toISOString()} className="text-xs text-muted-foreground">
          {time.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
        </time>
      )}
    </div>
  )
}
