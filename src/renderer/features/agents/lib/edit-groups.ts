import { isPlanFile } from "../ui/agent-tool-utils"

export type EditPart = { type?: string; toolCallId?: string; state?: string; input?: { file_path?: string }; output?: { success?: boolean; structuredPatch?: Array<{ lines?: string[] }> } }
export type EditGroup = { type: "edit-group"; parts: EditPart[] }

// Keep pending, failed, plan and pathless operations separate and preserve order.
export function groupAdjacentEdits<T extends EditPart>(parts: T[], excludedIds: ReadonlySet<string> = new Set()): Array<T | EditGroup> {
  const result: Array<T | EditGroup> = []
  let pending: T[] = []
  const flush = () => {
    if (pending.length > 1) result.push({ type: "edit-group", parts: pending })
    else result.push(...pending)
    pending = []
  }
  for (const part of parts) {
    const path = part.input?.file_path
    if ((part.type === "tool-Edit" || part.type === "tool-Write") && part.state === "output-available" && part.output?.success !== false && path && !isPlanFile(path.replace(/\\/g, "/")) && (!part.toolCallId || !excludedIds.has(part.toolCallId))) pending.push(part)
    else { flush(); result.push(part) }
  }
  flush()
  return result
}
