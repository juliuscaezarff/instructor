export const PROJECT_CHAT_PAGE_SIZE = 4

/** Calculate the rendered prefix and the size of the next batch. */
export function getProjectChatPage(total: number, limit: number) {
  const visibleCount = Math.min(total, limit)
  return {
    visibleCount,
    nextCount: Math.min(PROJECT_CHAT_PAGE_SIZE, total - visibleCount),
  }
}
