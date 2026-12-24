import { memo, useMemo } from "react"
import { useAtomValue } from "jotai"
import { FileCode2, Pencil } from "lucide-react"
import { selectedProjectAtom } from "../atoms"
import { getDisplayPath } from "./agent-tool-registry"
import type { EditPart } from "../lib/edit-groups"
import { useOpenAgentDiff } from "./use-open-agent-diff"

function countPatch(part: EditPart): { added: number; removed: number } | null {
  const patch = part.output?.structuredPatch
  if (!Array.isArray(patch) || !patch.length || patch.some(hunk => !Array.isArray(hunk.lines))) return null
  let added = 0
  let removed = 0
  for (const hunk of patch) for (const line of hunk.lines || []) {
    if (line.startsWith("+")) added++
    else if (line.startsWith("-")) removed++
  }
  return { added, removed }
}

export const AgentEditGroup = memo(function AgentEditGroup({ parts, chatId }: { parts: EditPart[]; chatId: string }) {
  const project = useAtomValue(selectedProjectAtom)
  const open = useOpenAgentDiff(chatId)
  const files = useMemo(() => {
    const result = new Map<string, { path: string; added: number; removed: number; complete: boolean }>()
    for (const part of parts) {
      const path = getDisplayPath((part.input?.file_path || "").replace(/\\/g, "/"), project?.path?.replace(/\\/g, "/"))
      const stats = countPatch(part)
      const file = result.get(path) || { path, added: 0, removed: 0, complete: true }
      file.complete &&= stats !== null
      file.added += stats?.added || 0
      file.removed += stats?.removed || 0
      result.set(path, file)
    }
    return [...result.values()]
  }, [parts, project?.path])
  const allCountsKnown = files.every(file => file.complete)
  return <div className="px-2 py-1 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-muted-foreground"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span className="font-medium text-foreground/90">Edited {files.length} {files.length === 1 ? "file" : "files"}</span>{allCountsKnown && <span className="tabular-nums"><span className="text-green-600 dark:text-green-400">+{files.reduce((n, file) => n + file.added, 0)}</span>{" "}<span className="text-red-600 dark:text-red-400">−{files.reduce((n, file) => n + file.removed, 0)}</span></span>}</div>
      <button type="button" onClick={() => files[0] && open(files[0].path)} className="rounded-md border border-border px-2 py-1 text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">View changes</button>
    </div>
    <div className="mt-2 space-y-0.5">{files.map(file => <button type="button" key={file.path} onClick={() => open(file.path)} className="flex w-full min-w-0 items-center gap-2 rounded-md px-1 py-1.5 text-left text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"><FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 break-all">{file.path}</span>{file.complete && <span className="shrink-0 tabular-nums"><span className="text-green-600 dark:text-green-400">+{file.added}</span>{" "}<span className="text-red-600 dark:text-red-400">−{file.removed}</span></span>}</button>)}</div>
  </div>
})
