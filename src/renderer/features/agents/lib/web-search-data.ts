import type { WebSource } from "../../../components/ui/web-search"

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

/** Normalize ACP web searches without treating local file searches as web searches. */
export function normalizeWebSearchPart(part: any): any {
  if (!part?.type?.startsWith("tool-")) return part
  let input = part.input
  if (typeof input === "string") {
    try { input = JSON.parse(input) } catch { input = undefined }
  }
  const wrapper = asRecord(input)
  const args = asRecord(wrapper?.args) ?? wrapper ?? {}
  const typeTitle = part.type.slice("tool-".length)
  const toolTitle = typeof wrapper?.toolName === "string" ? wrapper.toolName : ""
  const webSearchTitle = /^web[\s_-]*search(?:\b|_)/i
  const title = [toolTitle, typeTitle].find((value) => webSearchTitle.test(value)) ?? toolTitle
  const action = asRecord(args.action)
  const isWebSearch = webSearchTitle.test(title) ||
    (args.type === "webSearch" && (!action?.type || action.type === "search"))
  if (!isWebSearch) return part

  const query = typeof args.query === "string" ? args.query
    : typeof action?.query === "string" ? action.query
    : Array.isArray(action?.queries) ? action.queries.filter((item): item is string => typeof item === "string").join(", ")
    : title.replace(/^web[\s_-]*search\s*:?\s*/i, "")

  return { ...part, type: "tool-WebSearch", input: { ...args, query } }
}

/** Only expose URLs actually present in a tool result, and only as HTTP(S) links. */
export function getWebSearchSources(output: unknown): WebSource[] {
  const sources = new Map<string, WebSource>()
  const seen = new Set<object>()
  let visited = 0

  function add(url: unknown, title?: unknown, snippet?: unknown) {
    if (typeof url !== "string" || sources.size >= 30) return
    try {
      const parsed = new URL(url)
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return
      const safeUrl = parsed.href
      if (!sources.has(safeUrl)) {
        sources.set(safeUrl, {
          id: safeUrl,
          url: safeUrl,
          title: typeof title === "string" && title.trim() ? title.trim() : parsed.hostname,
          ...(typeof snippet === "string" && snippet.trim() ? { snippet: snippet.trim() } : {}),
        })
      }
    } catch { /* Ignore malformed links. */ }
  }

  function visit(value: unknown, depth: number) {
    if (depth > 8 || ++visited > 1000 || sources.size >= 30) return
    if (typeof value === "string") {
      const text = value.slice(0, 100_000)
      try {
        const parsed: unknown = JSON.parse(text)
        if (typeof parsed !== "string") { visit(parsed, depth + 1); return }
      } catch { /* Text results need not be JSON. */ }
      // Each alternative consumes a distinct leading character. A nested `+`
      // here makes an unfinished streamed link exponentially expensive to parse.
      const markdownLink = /\[([^\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^()\s]*\))+)(?:\s+"[^"]*")?\)/gi
      for (const match of text.matchAll(markdownLink)) add(match[2], match[1])
      const remaining = text.replace(markdownLink, " ")
      for (const match of remaining.matchAll(/https?:\/\/[^\s<>\]"']+/gi)) {
        const url = match[0].replace(/[.,;!?]+$/, "")
        let extraClosings = (url.match(/\)/g)?.length ?? 0) - (url.match(/\(/g)?.length ?? 0)
        let end = url.length
        while (extraClosings > 0 && url[end - 1] === ")") {
          end--
          extraClosings--
        }
        add(url.slice(0, end))
      }
      return
    }
    if (!value || typeof value !== "object" || seen.has(value)) return
    seen.add(value)
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1)
      return
    }
    const record = value as Record<string, unknown>
    add(record.url, record.title, record.snippet ?? record.description)
    for (const key of ["results", "sources", "content", "result", "output", "text"]) {
      if (record[key] !== undefined) visit(record[key], depth + 1)
    }
  }

  visit(output, 0)
  return [...sources.values()]
}

/** Merge the tool results and the answer's cited links into one source list. */
export function getWebSearchMessageSources(parts: any[]): WebSource[] {
  const firstSearch = parts.findIndex((part) => part?.type === "tool-WebSearch")
  if (firstSearch < 0) return []

  const toolOutputs = parts
    .filter((part) => part?.type === "tool-WebSearch")
    .map((part) => part.output ?? part.result)
  const answerText = parts.slice(firstSearch + 1)
    .filter((part) => part?.type === "text" && typeof part.text === "string")
    .map((part) => part.text
      .replace(/```[\s\S]*?(?:```|$)/g, "")
      .replace(/~~~[\s\S]*?(?:~~~|$)/g, "")
      .replace(/`[^`\n]*`/g, ""))

  return getWebSearchSources([...toolOutputs, ...answerText])
}
