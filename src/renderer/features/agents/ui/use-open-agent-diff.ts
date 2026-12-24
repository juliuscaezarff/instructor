import { useCallback } from "react"
import { useSetAtom } from "jotai"
import { agentsFocusedDiffFileAtom, diffActiveTabAtom, diffSidebarOpenAtomFamily, filteredDiffFilesAtom, filteredSubChatIdAtom, selectedCommitAtom, selectedDiffFilePathAtom } from "../atoms"

export function useOpenAgentDiff(chatId: string) {
  const setOpen = useSetAtom(diffSidebarOpenAtomFamily(chatId))
  const setFocused = useSetAtom(agentsFocusedDiffFileAtom)
  const setFiles = useSetAtom(filteredDiffFilesAtom)
  const setSubChat = useSetAtom(filteredSubChatIdAtom)
  const setCommit = useSetAtom(selectedCommitAtom)
  const setSelectedFile = useSetAtom(selectedDiffFilePathAtom)
  const setTab = useSetAtom(diffActiveTabAtom)
  return useCallback((path: string) => {
    if (!path) return
    setFiles(null)
    setSubChat(null)
    setCommit(null)
    setSelectedFile(null)
    setTab("changes")
    setFocused(path)
    setOpen(true)
  }, [setOpen, setFocused, setFiles, setSubChat, setCommit, setSelectedFile, setTab])
}
