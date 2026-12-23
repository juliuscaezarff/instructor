type ActivityPart = { type?: string; input?: Record<string, unknown>; parts?: ActivityPart[] }

export function formatActivityDuration(durationMs: unknown): string | null {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs <= 0) return null
  if (durationMs < 1000) return "<1s"
  const seconds = Math.max(1, Math.round(durationMs / 1000))
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return minutes ? `${minutes}m${remainder ? ` ${remainder}s` : ""}` : `${seconds}s`
}

export function summarizeToolActivity(parts: ActivityPart[]): string {
  const expanded = parts.flatMap((part) => part.parts ?? [part])
  let edits = 0
  let commands = 0
  let other = 0
  for (const part of expanded) {
    if (part.type === "tool-Edit" || part.type === "tool-Write") edits++
    else if (part.type === "tool-Bash") commands++
    else other++
  }
  const labels = [
    edits ? `${edits} file ${edits === 1 ? "edit" : "edits"}` : null,
    commands ? `${commands} ${commands === 1 ? "command" : "commands"}` : null,
    other ? `${other} ${other === 1 ? "action" : "actions"}` : null,
  ].filter(Boolean)
  return labels.join(" · ") || "Activity"
}

export function groupActivityParts<T extends ActivityPart>(parts: T[]): Array<{ kind: "activity"; parts: T[] } | { kind: "content"; part: T }> {
  const groups: Array<{ kind: "activity"; parts: T[] } | { kind: "content"; part: T }> = []
  for (const part of parts) {
    if (part.type === "step-start" || part.type === "tool-TaskOutput" || part.type === "tool-ExitPlanMode") continue
    const isActivity = part.type === "exploring-group" || part.type === "task-group" ||
      (part.type?.startsWith("tool-") && part.type !== "tool-Thinking" && part.type !== "tool-WebSearch")
    if (isActivity) {
      const previous = groups[groups.length - 1]
      if (previous?.kind === "activity") previous.parts.push(part)
      else groups.push({ kind: "activity", parts: [part] })
    } else {
      groups.push({ kind: "content", part })
    }
  }
  return groups
}
