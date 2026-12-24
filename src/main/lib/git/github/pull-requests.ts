import { z } from "zod"
import { execWithShellEnv } from "../shell-env"
import { GHCheckContextSchema } from "./types"
import { MAX_COMMENT_BODY_CHARS } from "../../../../shared/pull-request-comment"
import { MAX_REVIEW_BODY_CHARS } from "../../../../shared/pull-request-review"
import { extractActionsRunId } from "../../../../shared/pull-request-checks"

export { MAX_COMMENT_BODY_CHARS, MAX_REVIEW_BODY_CHARS }

const GHPullRequestListItemSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string().url(),
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean().default(false),
  author: z.object({ login: z.string() }).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  mergedAt: z.string().nullable().optional(),
  additions: z.number().default(0),
  deletions: z.number().default(0),
  reviewDecision: z
    .enum(["APPROVED", "CHANGES_REQUESTED", "REVIEW_REQUIRED", ""])
    .nullable()
    .optional(),
  statusCheckRollup: z.array(GHCheckContextSchema).nullable().optional(),
})

const GHSearchCheckContextSchema = z.object({
  __typename: z.string(),
  name: z.string().optional(),
  status: z.string().optional(),
  conclusion: z.string().nullable().optional(),
  detailsUrl: z.string().optional(),
  context: z.string().optional(),
  state: z.string().optional(),
  targetUrl: z.string().optional(),
})

const GHSearchPullRequestNodeSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string().url(),
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean().default(false),
  author: z.object({ login: z.string() }).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  mergedAt: z.string().nullable().optional(),
  additions: z.number().default(0),
  deletions: z.number().default(0),
  reviewDecision: z
    .enum(["APPROVED", "CHANGES_REQUESTED", "REVIEW_REQUIRED", ""])
    .nullable()
    .optional(),
  commits: z.object({
    nodes: z.array(
      z.object({
        commit: z.object({
          statusCheckRollup: z
            .object({
              contexts: z.object({
                nodes: z.array(GHSearchCheckContextSchema),
              }),
            })
            .nullable()
            .optional(),
        }),
      }),
    ),
  }),
})

const GHSearchPullRequestsResponseSchema = z.object({
  data: z.object({
    search: z.object({
      pageInfo: z.object({
        hasNextPage: z.boolean(),
        endCursor: z.string().nullable(),
      }),
      nodes: z.array(GHSearchPullRequestNodeSchema),
    }),
  }),
})

const GHReviewSchema = z.object({
  author: z.object({ login: z.string() }).nullable().optional(),
  state: z.string(),
})

const GHPullRequestFileSchema = z.object({
  path: z.string(),
  additions: z.number().default(0),
  deletions: z.number().default(0),
  changeType: z.string().default("MODIFIED"),
})

const GHPullRequestFilesSchema = z.object({
  files: z.array(GHPullRequestFileSchema).default([]),
  changedFiles: z.number().int().nonnegative().optional(),
})

const GHCommitSchema = z.object({
  oid: z.string(),
  messageHeadline: z.string(),
  messageBody: z.string().default(""),
  authoredDate: z.string(),
  committedDate: z.string().optional(),
  authors: z
    .array(
      z.object({
        login: z.string().optional(),
        name: z.string().optional(),
      }),
    )
    .default([]),
})

const GHCommentSchema = z.object({
  id: z.string().optional(),
  author: z.object({ login: z.string() }).nullable().optional(),
  body: z.string().default(""),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
  url: z.string().url().optional(),
})

const GHActivityReviewSchema = z.object({
  id: z.string().optional(),
  author: z.object({ login: z.string() }).nullable().optional(),
  body: z.string().default(""),
  state: z.string(),
  submittedAt: z.string().nullable().optional(),
  url: z.string().url().optional(),
})

const GHPullRequestActivitySchema = z.object({
  commits: z.array(GHCommitSchema).default([]),
  comments: z.array(GHCommentSchema).default([]),
  reviews: z.array(GHActivityReviewSchema).default([]),
})

const GHTimelineNodeSchema = z.object({
  __typename: z.string(),
  actor: z.object({ login: z.string() }).nullable().optional(),
  createdAt: z.string().optional(),
})

const GHPullRequestTimelineSchema = z.object({
  data: z
    .object({
      repository: z
        .object({
          pullRequest: z
            .object({
              timelineItems: z.object({
                nodes: z.array(GHTimelineNodeSchema),
              }),
            })
            .nullable(),
        })
        .nullable(),
    })
    .nullable(),
})

const GHRestPullRequestFileSchema = z.object({
  filename: z.string(),
  previous_filename: z.string().optional(),
  status: z.string(),
  additions: z.number().default(0),
  deletions: z.number().default(0),
  patch: z.string().nullable().optional(),
})

const GHRestPullRequestFilesSchema = z.array(GHRestPullRequestFileSchema)

const GHPullRequestDetailSchema = GHPullRequestListItemSchema.extend({
  body: z.string().default(""),
  baseRefName: z.string(),
  headRefName: z.string(),
  mergeable: z.enum(["MERGEABLE", "CONFLICTING", "UNKNOWN"]).optional(),
  mergeStateStatus: z
    .enum(["BEHIND", "BLOCKED", "CLEAN", "DIRTY", "DRAFT", "HAS_HOOKS", "UNKNOWN", "UNSTABLE"])
    .optional(),
  latestReviews: z.array(GHReviewSchema).nullable().optional(),
})

const GHRepositoryMergeSettingsSchema = z.object({
  allow_merge_commit: z.boolean().default(false),
  allow_squash_merge: z.boolean().default(false),
  allow_rebase_merge: z.boolean().default(false),
})

export type PullRequestState = "draft" | "open" | "merged" | "closed"
export type PullRequestReviewState =
  | "approved"
  | "changes_requested"
  | "review_required"
  | "none"

export type PullRequestCheckState =
  | "success"
  | "failure"
  | "pending"
  | "skipped"
  | "cancelled"

export interface PullRequestCheck {
  name: string
  state: PullRequestCheckState
  url?: string
}

export interface PullRequestCheckSummary {
  total: number
  success: number
  failure: number
  pending: number
}

export interface PullRequestSummary {
  key: string
  owner: string
  repository: string
  repositoryFullName: string
  number: number
  title: string
  url: string
  author?: string
  state: PullRequestState
  createdAt: number
  updatedAt: number
  mergedAt?: number
  additions: number
  deletions: number
  reviewState: PullRequestReviewState
  checks: PullRequestCheckSummary
}

export type PullRequestMergeStateStatus =
  | "BEHIND"
  | "BLOCKED"
  | "CLEAN"
  | "DIRTY"
  | "DRAFT"
  | "HAS_HOOKS"
  | "UNKNOWN"
  | "UNSTABLE"

export interface PullRequestDetail extends PullRequestSummary {
  body: string
  baseBranch: string
  headBranch: string
  mergeable?: "MERGEABLE" | "CONFLICTING" | "UNKNOWN"
  mergeStateStatus?: PullRequestMergeStateStatus
  reviewers: Array<{
    login: string
    state: string
  }>
  checkItems: PullRequestCheck[]
}

export interface PullRequestMergeOptions {
  allowMergeCommit: boolean
  allowSquashMerge: boolean
  allowRebaseMerge: boolean
}

export type PullRequestMergeMethod = "merge" | "squash" | "rebase"

export interface PullRequestFile {
  index: number
  path: string
  additions: number
  deletions: number
  status: "added" | "deleted" | "modified" | "renamed" | "copied" | "changed"
}

export interface PullRequestFilesResult {
  sourceKey?: string
  items: PullRequestFile[]
  total: number
  truncated: boolean
}

export type PullRequestActivityItem =
  | {
      id: string
      kind: "commit"
      author?: string
      createdAt: number
      title: string
      body?: string
      bodyTruncated?: boolean
      sha: string
    }
  | {
      id: string
      kind: "comment"
      author?: string
      createdAt: number
      body: string
      bodyTruncated?: boolean
      url?: string
    }
  | {
      id: string
      kind: "review"
      author?: string
      createdAt: number
      body?: string
      bodyTruncated?: boolean
      state: string
      url?: string
    }
  | {
      id: string
      kind: "state"
      author?: string
      createdAt: number
      bodyTruncated?: boolean
      state: "closed" | "reopened" | "merged"
    }

export interface PullRequestActivityResult {
  sourceKey?: string
  items: PullRequestActivityItem[]
  total: number
  truncated: boolean
}

export interface PullRequestFileDiff {
  sourceKey?: string
  path: string
  previousPath?: string
  status: PullRequestFile["status"]
  additions: number
  deletions: number
  patch?: string
  truncated: boolean
  unavailableReason?: string
}

export interface GitHubRepositoryRef {
  owner: string
  repository: string
}

export type GitHubAvailabilityIssue =
  | "gh_not_found"
  | "gh_not_authenticated"
  | "gh_permission_denied"
  | "unknown"

export interface PullRequestRepositoryFailure {
  repositoryFullName: string
  issue: GitHubAvailabilityIssue
  message: string
}

export interface PullRequestListResult {
  status: "ready" | "partial" | "no_repositories" | "unavailable"
  items: PullRequestSummary[]
  repositories: string[]
  failures: PullRequestRepositoryFailure[]
  hasMore: boolean
  fetchedAt: number
}

export interface PullRequestRepositoryOutcome {
  items: PullRequestSummary[]
  hasNextPage: boolean
  failure: PullRequestRepositoryFailure | null
}

type CheckContext = z.infer<typeof GHCheckContextSchema>
type RawPullRequestSummary = z.infer<typeof GHPullRequestListItemSchema>
type RawSearchCheckContext = z.infer<typeof GHSearchCheckContextSchema>

const LIST_CACHE_TTL_MS = 30_000
const DETAIL_CACHE_TTL_MS = 30_000
const MAX_CONCURRENT_REPOSITORIES = 4
const PULL_REQUESTS_PAGE_SIZE = 50
const MAX_FILES_PER_PULL_REQUEST = 300
const MAX_FILES_RESPONSE_BYTES = 2_000_000
const MAX_ACTIVITY_ITEMS = 200
const MAX_ACTIVITY_BODY_CHARS = 50_000
const MAX_ACTIVITY_RESPONSE_BYTES = 4_000_000
const MAX_PATCH_BYTES = 500_000
const MAX_PATCH_LINES = 5_000
const CURRENT_USER_CACHE_TTL_MS = 5 * 60_000

export type PullRequestSortOption = "updated_desc" | "created_desc" | "created_asc"
export type PullRequestCheckStateFilter = "success" | "failure" | "pending"

export const SORT_QUALIFIER: Record<PullRequestSortOption, string> = {
  updated_desc: "sort:updated-desc",
  created_desc: "sort:created-desc",
  created_asc: "sort:created-asc",
}

const CHECK_STATE_QUALIFIER: Record<PullRequestCheckStateFilter, string> = {
  success: "status:success",
  failure: "status:failure",
  pending: "status:pending",
}

export interface PullRequestSearchFilters {
  sort: PullRequestSortOption
  author?: string
  reviewer?: string
  checkState?: PullRequestCheckStateFilter
}

function searchFiltersEqual(a: PullRequestSearchFilters, b: PullRequestSearchFilters): boolean {
  return (
    a.sort === b.sort &&
    a.author === b.author &&
    a.reviewer === b.reviewer &&
    a.checkState === b.checkState
  )
}

const listCache = new Map<
  string,
  {
    expiresAt: number
    items: PullRequestSummary[]
    hasNextPage: boolean
    endCursor: string | null
    filters: PullRequestSearchFilters
  }
>()
const detailCache = new Map<
  string,
  { expiresAt: number; detail: PullRequestDetail }
>()
const filesCache = new Map<
  string,
  { expiresAt: number; result: PullRequestFilesResult }
>()
const activityCache = new Map<
  string,
  { expiresAt: number; result: PullRequestActivityResult }
>()
const fileDiffCache = new Map<
  string,
  { expiresAt: number; result: PullRequestFileDiff }
>()
let currentUserCache: { expiresAt: number; login: string | null } | null = null

const GHUserSchema = z.object({ login: z.string() })

export async function getCurrentGitHubUser(): Promise<string | null> {
  if (currentUserCache && currentUserCache.expiresAt > Date.now()) {
    return currentUserCache.login
  }

  let login: string | null = null
  try {
    const { stdout } = await execWithShellEnv("gh", ["api", "user"], { timeout: 10_000, windowsHide: true })
    login = GHUserSchema.parse(JSON.parse(stdout)).login
  } catch {
    login = null
  }

  currentUserCache = { expiresAt: Date.now() + CURRENT_USER_CACHE_TTL_MS, login }
  return login
}

function parseDate(value: string | null | undefined): number | undefined {
  if (!value) return undefined
  const timestamp = Date.parse(value)
  return Number.isNaN(timestamp) ? undefined : timestamp
}

function normalizeFileStatus(value: string): PullRequestFile["status"] {
  const status = value.toLowerCase()
  if (status === "added" || status === "deleted" || status === "renamed" || status === "copied" || status === "changed") {
    return status
  }
  return "modified"
}

export function normalizePullRequestFiles(
  rawFiles: z.infer<typeof GHPullRequestFileSchema>[],
  reportedTotal = rawFiles.length,
): PullRequestFilesResult {
  const total = Math.max(reportedTotal, rawFiles.length)
  return {
    items: rawFiles.slice(0, MAX_FILES_PER_PULL_REQUEST).map((file, index) => ({
      index,
      path: file.path,
      additions: file.additions,
      deletions: file.deletions,
      status: normalizeFileStatus(file.changeType),
    })),
    total,
    truncated: total > MAX_FILES_PER_PULL_REQUEST,
  }
}

export function normalizePullRequestActivity(
  raw: z.infer<typeof GHPullRequestActivitySchema>,
): PullRequestActivityResult {
  const boundedBody = (body: string) => ({
    body: body.slice(0, MAX_ACTIVITY_BODY_CHARS),
    bodyTruncated: body.length > MAX_ACTIVITY_BODY_CHARS || undefined,
  })
  const commits: PullRequestActivityItem[] = raw.commits.map((commit) => {
    const content = boundedBody(commit.messageBody)
    return {
      id: `commit-${commit.oid}`,
      kind: "commit",
      author: commit.authors[0]?.login || commit.authors[0]?.name,
      createdAt: parseDate(commit.committedDate || commit.authoredDate) ?? 0,
      title: commit.messageHeadline,
      body: content.body || undefined,
      bodyTruncated: content.bodyTruncated,
      sha: commit.oid,
    }
  })
  const comments: PullRequestActivityItem[] = raw.comments.map((comment, index) => {
    const content = boundedBody(comment.body)
    return {
      id: comment.id || `comment-${index}-${comment.createdAt}`,
      kind: "comment",
      author: comment.author?.login,
      createdAt: parseDate(comment.createdAt) ?? 0,
      body: content.body,
      bodyTruncated: content.bodyTruncated,
      url: comment.url,
    }
  })
  const reviews: PullRequestActivityItem[] = raw.reviews.map((review, index) => {
    const content = boundedBody(review.body)
    return {
      id: review.id || `review-${index}-${review.submittedAt ?? "unknown"}`,
      kind: "review",
      author: review.author?.login,
      createdAt: parseDate(review.submittedAt) ?? 0,
      body: content.body || undefined,
      bodyTruncated: content.bodyTruncated,
      state: review.state.toLowerCase(),
      url: review.url,
    }
  })
  const items = [...commits, ...comments, ...reviews].sort(
    (a, b) => a.createdAt - b.createdAt,
  )

  return {
    items: items.slice(-MAX_ACTIVITY_ITEMS),
    total: items.length,
    truncated:
      items.length > MAX_ACTIVITY_ITEMS ||
      items.some((item) => item.bodyTruncated),
  }
}

const STATE_EVENT_KIND: Record<string, "closed" | "reopened" | "merged"> = {
  ClosedEvent: "closed",
  ReopenedEvent: "reopened",
  MergedEvent: "merged",
}

export function normalizePullRequestStateEvents(
  nodes: z.infer<typeof GHTimelineNodeSchema>[],
): PullRequestActivityItem[] {
  return nodes.flatMap((node, index) => {
    const state = STATE_EVENT_KIND[node.__typename]
    if (!state || !node.createdAt) return []
    return [{
      id: `${state}-${index}-${node.createdAt}`,
      kind: "state" as const,
      author: node.actor?.login,
      createdAt: parseDate(node.createdAt) ?? 0,
      state,
    }]
  })
}

async function getPullRequestStateEvents(
  repository: GitHubRepositoryRef,
  number: number,
): Promise<PullRequestActivityItem[]> {
  const query = `query($owner: String!, $repo: String!, $number: Int!) {
    repository(owner: $owner, name: $repo) {
      pullRequest(number: $number) {
        timelineItems(itemTypes: [CLOSED_EVENT, REOPENED_EVENT, MERGED_EVENT], first: 100) {
          nodes {
            __typename
            ... on ClosedEvent { actor { login } createdAt }
            ... on ReopenedEvent { actor { login } createdAt }
            ... on MergedEvent { actor { login } createdAt }
          }
        }
      }
    }
  }`

  try {
    const { stdout } = await execWithShellEnv(
      "gh",
      ["api", "graphql", "-f", `query=${query}`, "-f", `owner=${repository.owner}`, "-f", `repo=${repository.repository}`, "-F", `number=${number}`],
      { timeout: 20_000 },
    )
    const parsed = GHPullRequestTimelineSchema.parse(JSON.parse(stdout))
    const nodes = parsed.data?.repository?.pullRequest?.timelineItems.nodes ?? []
    return normalizePullRequestStateEvents(nodes)
  } catch {
    return []
  }
}

export function normalizePullRequestFileDiff(
  file: z.infer<typeof GHRestPullRequestFileSchema>,
): PullRequestFileDiff {
  const patchBytes = file.patch ? Buffer.byteLength(file.patch, "utf8") : 0
  const patchLines = file.patch ? file.patch.split("\n").length : 0
  const exceedsLimit = patchBytes > MAX_PATCH_BYTES || patchLines > MAX_PATCH_LINES

  return {
    path: file.filename,
    previousPath: file.previous_filename,
    status: normalizeFileStatus(file.status),
    additions: file.additions,
    deletions: file.deletions,
    patch: exceedsLimit ? undefined : file.patch ?? undefined,
    truncated: exceedsLimit,
    unavailableReason: exceedsLimit
      ? "This patch is too large to render safely in the detail panel."
      : file.patch
        ? undefined
        : "GitHub did not provide a text patch for this file. It may be binary or too large.",
  }
}

function normalizeState(
  state: RawPullRequestSummary["state"],
  isDraft: boolean,
): PullRequestState {
  if (state === "MERGED") return "merged"
  if (state === "CLOSED") return "closed"
  return isDraft ? "draft" : "open"
}

function normalizeReviewState(
  reviewDecision: RawPullRequestSummary["reviewDecision"],
): PullRequestReviewState {
  if (reviewDecision === "APPROVED") return "approved"
  if (reviewDecision === "CHANGES_REQUESTED") return "changes_requested"
  if (reviewDecision === "REVIEW_REQUIRED") return "review_required"
  return "none"
}

function normalizeCheck(context: CheckContext): PullRequestCheck {
  const rawState = context.state || context.conclusion
  let state: PullRequestCheckState = "pending"

  if (rawState === "SUCCESS") state = "success"
  else if (
    rawState === "FAILURE" ||
    rawState === "ERROR" ||
    rawState === "TIMED_OUT" ||
    rawState === "ACTION_REQUIRED"
  ) {
    state = "failure"
  } else if (rawState === "SKIPPED" || rawState === "NEUTRAL") {
    state = "skipped"
  } else if (rawState === "CANCELLED") {
    state = "cancelled"
  }

  return {
    name: context.name || context.context || "Unknown check",
    state,
    url: context.detailsUrl || context.targetUrl,
  }
}

function summarizeChecks(checks: PullRequestCheck[]): PullRequestCheckSummary {
  return checks.reduce<PullRequestCheckSummary>(
    (summary, check) => {
      summary.total += 1
      if (check.state === "success" || check.state === "skipped") {
        summary.success += 1
      } else if (check.state === "failure" || check.state === "cancelled") {
        summary.failure += 1
      } else {
        summary.pending += 1
      }
      return summary
    },
    { total: 0, success: 0, failure: 0, pending: 0 },
  )
}

export function normalizePullRequestSummary(
  raw: RawPullRequestSummary,
  repository: GitHubRepositoryRef,
): PullRequestSummary {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const checkItems = (raw.statusCheckRollup ?? []).map(normalizeCheck)

  return {
    key: `${repositoryFullName}#${raw.number}`,
    owner: repository.owner,
    repository: repository.repository,
    repositoryFullName,
    number: raw.number,
    title: raw.title,
    url: raw.url,
    author: raw.author?.login,
    state: normalizeState(raw.state, raw.isDraft),
    createdAt: parseDate(raw.createdAt) ?? 0,
    updatedAt: parseDate(raw.updatedAt) ?? 0,
    mergedAt: parseDate(raw.mergedAt),
    additions: raw.additions,
    deletions: raw.deletions,
    reviewState: normalizeReviewState(raw.reviewDecision),
    checks: summarizeChecks(checkItems),
  }
}

export function deduplicateGitHubRepositories(
  repositories: GitHubRepositoryRef[],
): GitHubRepositoryRef[] {
  const unique = new Map<string, GitHubRepositoryRef>()

  for (const repository of repositories) {
    const owner = repository.owner.trim()
    const repo = repository.repository.trim().replace(/\.git$/i, "")
    if (!owner || !repo) continue
    const key = `${owner}/${repo}`.toLowerCase()
    if (!unique.has(key)) unique.set(key, { owner, repository: repo })
  }

  return [...unique.values()]
}

export function classifyGitHubError(error: unknown): GitHubAvailabilityIssue {
  const message = error instanceof Error ? error.message.toLowerCase() : ""
  const code =
    error instanceof Error && "code" in error
      ? String((error as Error & { code?: unknown }).code).toLowerCase()
      : ""

  if (
    code === "enoent" ||
    message.includes("spawn gh") ||
    message.includes("command not found") ||
    message.includes("not recognized")
  ) {
    return "gh_not_found"
  }

  if (
    message.includes("must have push access") ||
    message.includes("must have write access") ||
    message.includes("not permitted") ||
    message.includes("resource not accessible by integration") ||
    message.includes("http 403")
  ) {
    return "gh_permission_denied"
  }

  if (
    message.includes("gh auth login") ||
    message.includes("not logged into") ||
    message.includes("authentication") ||
    message.includes("http 401")
  ) {
    return "gh_not_authenticated"
  }

  return "unknown"
}

function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "Unable to load pull requests"
  const stderr =
    "stderr" in error && typeof (error as Error & { stderr?: unknown }).stderr === "string"
      ? (error as Error & { stderr: string }).stderr.trim()
      : ""
  return stderr || error.message
}

async function mapWithConcurrency<T, R>(
  values: T[],
  concurrency: number,
  mapper: (value: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(values.length)
  let cursor = 0

  async function worker() {
    while (cursor < values.length) {
      const index = cursor
      cursor += 1
      results[index] = await mapper(values[index]!)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, () => worker()),
  )
  return results
}

function mapSearchCheckContext(node: RawSearchCheckContext): CheckContext {
  return {
    name: node.name,
    context: node.context,
    state: node.state as CheckContext["state"],
    status: node.status,
    conclusion: (node.conclusion ?? undefined) as CheckContext["conclusion"],
    detailsUrl: node.detailsUrl,
    targetUrl: node.targetUrl,
  }
}

function searchNodeToRawSummary(
  node: z.infer<typeof GHSearchPullRequestNodeSchema>,
): RawPullRequestSummary {
  const contexts = node.commits.nodes[0]?.commit.statusCheckRollup?.contexts.nodes ?? []
  return {
    number: node.number,
    title: node.title,
    url: node.url,
    state: node.state,
    isDraft: node.isDraft,
    author: node.author,
    createdAt: node.createdAt,
    updatedAt: node.updatedAt,
    mergedAt: node.mergedAt,
    additions: node.additions,
    deletions: node.deletions,
    reviewDecision: node.reviewDecision,
    statusCheckRollup: contexts.map(mapSearchCheckContext),
  }
}

const PULL_REQUEST_SEARCH_QUERY = `query($q: String!, $cursor: String) {
  search(query: $q, type: ISSUE, first: ${PULL_REQUESTS_PAGE_SIZE}, after: $cursor) {
    pageInfo { hasNextPage endCursor }
    nodes {
      ... on PullRequest {
        number
        title
        url
        state
        isDraft
        author { login }
        createdAt
        updatedAt
        mergedAt
        additions
        deletions
        reviewDecision
        commits(last: 1) {
          nodes {
            commit {
              statusCheckRollup {
                contexts(first: 100) {
                  nodes {
                    __typename
                    ... on CheckRun { name status conclusion detailsUrl }
                    ... on StatusContext { context state targetUrl }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`

export function buildPullRequestSearchQuery(
  repositoryFullName: string,
  filters: PullRequestSearchFilters,
): string {
  const qualifiers = [`repo:${repositoryFullName}`, "is:pr"]
  if (filters.author?.trim()) qualifiers.push(`author:${filters.author.trim()}`)
  if (filters.reviewer?.trim()) qualifiers.push(`reviewed-by:${filters.reviewer.trim()}`)
  if (filters.checkState) qualifiers.push(CHECK_STATE_QUALIFIER[filters.checkState])
  qualifiers.push(SORT_QUALIFIER[filters.sort])
  return qualifiers.join(" ")
}

async function fetchPullRequestSearchPage(
  repository: GitHubRepositoryRef,
  cursor: string | null,
  filters: PullRequestSearchFilters,
): Promise<{ items: PullRequestSummary[]; hasNextPage: boolean; endCursor: string | null }> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const args = [
    "api",
    "graphql",
    "-f",
    `query=${PULL_REQUEST_SEARCH_QUERY}`,
    "-f",
    `q=${buildPullRequestSearchQuery(repositoryFullName, filters)}`,
  ]
  if (cursor) args.push("-f", `cursor=${cursor}`)

  const { stdout } = await execWithShellEnv("gh", args, { timeout: 20_000, maxBuffer: 2_000_000 })
  const parsed = GHSearchPullRequestsResponseSchema.parse(JSON.parse(stdout))
  const items = parsed.data.search.nodes.map((node) =>
    normalizePullRequestSummary(searchNodeToRawSummary(node), repository),
  )
  return {
    items,
    hasNextPage: parsed.data.search.pageInfo.hasNextPage,
    endCursor: parsed.data.search.pageInfo.endCursor,
  }
}

async function listRepositoryPullRequests(
  repository: GitHubRepositoryRef,
  forceRefresh: boolean,
  loadMore: boolean,
  filters: PullRequestSearchFilters,
): Promise<{ items: PullRequestSummary[]; hasNextPage: boolean }> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const cacheKey = repositoryFullName.toLowerCase()
  const cached = listCache.get(cacheKey)
  const filtersChanged = !cached || !searchFiltersEqual(cached.filters, filters)

  if (loadMore && cached && !filtersChanged) {
    if (!cached.hasNextPage) {
      return { items: cached.items, hasNextPage: false }
    }
    const page = await fetchPullRequestSearchPage(repository, cached.endCursor, filters)
    const seenKeys = new Set(cached.items.map((item) => item.key))
    const merged = [...cached.items, ...page.items.filter((item) => !seenKeys.has(item.key))]
    listCache.set(cacheKey, {
      expiresAt: Date.now() + LIST_CACHE_TTL_MS,
      items: merged,
      hasNextPage: page.hasNextPage,
      endCursor: page.endCursor,
      filters,
    })
    return { items: merged, hasNextPage: page.hasNextPage }
  }

  if (!loadMore && !forceRefresh && !filtersChanged && cached && cached.expiresAt > Date.now()) {
    return { items: cached.items, hasNextPage: cached.hasNextPage }
  }

  const page = await fetchPullRequestSearchPage(repository, null, filters)
  listCache.set(cacheKey, {
    expiresAt: Date.now() + LIST_CACHE_TTL_MS,
    items: page.items,
    hasNextPage: page.hasNextPage,
    endCursor: page.endCursor,
    filters,
  })
  return { items: page.items, hasNextPage: page.hasNextPage }
}

export async function listPullRequests(
  repositories: GitHubRepositoryRef[],
  forceRefresh = false,
  loadMore = false,
  filters: PullRequestSearchFilters = { sort: "updated_desc" },
): Promise<PullRequestListResult> {
  const uniqueRepositories = deduplicateGitHubRepositories(repositories)
  const repositoryNames = uniqueRepositories.map(
    ({ owner, repository }) => `${owner}/${repository}`,
  )

  if (uniqueRepositories.length === 0) {
    return {
      status: "no_repositories",
      items: [],
      repositories: [],
      failures: [],
      hasMore: false,
      fetchedAt: Date.now(),
    }
  }

  const results = await mapWithConcurrency<
    GitHubRepositoryRef,
    PullRequestRepositoryOutcome
  >(
    uniqueRepositories,
    MAX_CONCURRENT_REPOSITORIES,
    async (repository) => {
      const repositoryFullName = `${repository.owner}/${repository.repository}`
      try {
        const { items, hasNextPage } = await listRepositoryPullRequests(repository, forceRefresh, loadMore, filters)
        return { items, hasNextPage, failure: null }
      } catch (error) {
        return {
          items: [],
          hasNextPage: false,
          failure: {
            repositoryFullName,
            issue: classifyGitHubError(error),
            message: errorMessage(error),
          } satisfies PullRequestRepositoryFailure,
        }
      }
    },
  )

  return aggregatePullRequestResults(repositoryNames, results)
}

export function aggregatePullRequestResults(
  repositories: string[],
  results: PullRequestRepositoryOutcome[],
): PullRequestListResult {
  const items = results
    .flatMap((result) => result.items)
    .sort((a, b) => b.updatedAt - a.updatedAt)
  const failures = results.flatMap((result) =>
    result.failure ? [result.failure] : [],
  )
  const hasMore = results.some((result) => result.hasNextPage)

  return {
    status:
      failures.length === repositories.length
        ? "unavailable"
        : failures.length > 0
          ? "partial"
          : "ready",
    items,
    repositories,
    failures,
    hasMore,
    fetchedAt: Date.now(),
  }
}

export async function getPullRequestDetail(
  repository: GitHubRepositoryRef,
  number: number,
  forceRefresh = false,
): Promise<PullRequestDetail> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  const cached = detailCache.get(cacheKey)
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.detail

  const { stdout } = await execWithShellEnv(
    "gh",
    [
      "pr",
      "view",
      String(number),
      "--repo",
      repositoryFullName,
      "--json",
      "number,title,url,state,isDraft,author,createdAt,updatedAt,mergedAt,additions,deletions,reviewDecision,statusCheckRollup,body,baseRefName,headRefName,mergeable,mergeStateStatus,latestReviews",
    ],
    { timeout: 20_000 },
  )

  const raw = GHPullRequestDetailSchema.parse(JSON.parse(stdout))
  const summary = normalizePullRequestSummary(raw, repository)
  const checkItems = (raw.statusCheckRollup ?? []).map(normalizeCheck)
  const detail: PullRequestDetail = {
    ...summary,
    body: raw.body,
    baseBranch: raw.baseRefName,
    headBranch: raw.headRefName,
    mergeable: raw.mergeable,
    mergeStateStatus: raw.mergeStateStatus,
    reviewers: (raw.latestReviews ?? []).flatMap((review) =>
      review.author?.login
        ? [{ login: review.author.login, state: review.state.toLowerCase() }]
        : [],
    ),
    checkItems,
  }

  detailCache.set(cacheKey, {
    expiresAt: Date.now() + DETAIL_CACHE_TTL_MS,
    detail,
  })
  return detail
}

export async function getPullRequestFiles(
  repository: GitHubRepositoryRef,
  number: number,
  forceRefresh = false,
): Promise<PullRequestFilesResult> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  const cached = filesCache.get(cacheKey)
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.result

  const { stdout } = await execWithShellEnv(
    "gh",
    [
      "pr",
      "view",
      String(number),
      "--repo",
      repositoryFullName,
      "--json",
      "files,changedFiles",
    ],
    { timeout: 20_000, maxBuffer: MAX_FILES_RESPONSE_BYTES },
  )

  const raw = GHPullRequestFilesSchema.parse(JSON.parse(stdout))
  const result = {
    ...normalizePullRequestFiles(raw.files, raw.changedFiles),
    sourceKey: cacheKey,
  }
  filesCache.set(cacheKey, {
    expiresAt: Date.now() + DETAIL_CACHE_TTL_MS,
    result,
  })
  return result
}

export async function getPullRequestActivity(
  repository: GitHubRepositoryRef,
  number: number,
  forceRefresh = false,
): Promise<PullRequestActivityResult> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  const cached = activityCache.get(cacheKey)
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.result

  const [{ stdout }, stateEvents] = await Promise.all([
    execWithShellEnv(
      "gh",
      [
        "pr",
        "view",
        String(number),
        "--repo",
        repositoryFullName,
        "--json",
        "commits,comments,reviews",
      ],
      { timeout: 20_000, maxBuffer: MAX_ACTIVITY_RESPONSE_BYTES },
    ),
    getPullRequestStateEvents(repository, number),
  ])

  const raw = GHPullRequestActivitySchema.parse(JSON.parse(stdout))
  const base = normalizePullRequestActivity(raw)
  const combined = [...base.items, ...stateEvents].sort((a, b) => a.createdAt - b.createdAt)
  const total = base.total + stateEvents.length
  const result: PullRequestActivityResult = {
    items: combined.slice(-MAX_ACTIVITY_ITEMS),
    total,
    truncated: total > MAX_ACTIVITY_ITEMS || base.truncated,
    sourceKey: cacheKey,
  }
  activityCache.set(cacheKey, {
    expiresAt: Date.now() + DETAIL_CACHE_TTL_MS,
    result,
  })
  return result
}

export async function getPullRequestFileDiff(
  repository: GitHubRepositoryRef,
  number: number,
  fileIndex: number,
  expectedPath: string,
  forceRefresh = false,
): Promise<PullRequestFileDiff> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}:${fileIndex}:${expectedPath}`
  const cached = fileDiffCache.get(cacheKey)
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.result

  const owner = encodeURIComponent(repository.owner)
  const repo = encodeURIComponent(repository.repository)
  const endpoint = `repos/${owner}/${repo}/pulls/${number}/files?per_page=1&page=${fileIndex + 1}`
  const { stdout } = await execWithShellEnv(
    "gh",
    ["api", endpoint],
    { timeout: 20_000, maxBuffer: MAX_PATCH_BYTES * 4 },
  )

  const files = GHRestPullRequestFilesSchema.parse(JSON.parse(stdout))
  const file = files[0]
  if (!file || file.filename !== expectedPath) {
    return {
      sourceKey: cacheKey,
      path: expectedPath,
      status: "modified",
      additions: 0,
      deletions: 0,
      truncated: false,
      unavailableReason: "The selected file changed while the pull request was refreshing.",
    }
  }

  const result = {
    ...normalizePullRequestFileDiff(file),
    sourceKey: cacheKey,
  }

  fileDiffCache.set(cacheKey, {
    expiresAt: Date.now() + DETAIL_CACHE_TTL_MS,
    result,
  })
  return result
}

export class PullRequestReviewError extends Error {
  issue: GitHubAvailabilityIssue

  constructor(issue: GitHubAvailabilityIssue, message: string) {
    super(message)
    this.name = "PullRequestReviewError"
    this.issue = issue
  }
}

export async function approvePullRequest(
  repository: GitHubRepositoryRef,
  number: number,
  body?: string,
): Promise<void> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const args = ["pr", "review", String(number), "--repo", repositoryFullName, "--approve"]
  if (body && body.trim().length > 0) args.push("--body", body)

  try {
    await execWithShellEnv("gh", args, { timeout: 20_000 })
  } catch (error) {
    throw new PullRequestReviewError(classifyGitHubError(error), errorMessage(error))
  }

  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  detailCache.delete(cacheKey)
  activityCache.delete(cacheKey)
  listCache.delete(repositoryFullName.toLowerCase())
}

export async function requestChangesOnPullRequest(
  repository: GitHubRepositoryRef,
  number: number,
  body: string,
): Promise<void> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const args = ["pr", "review", String(number), "--repo", repositoryFullName, "--request-changes", "--body", body]

  try {
    await execWithShellEnv("gh", args, { timeout: 20_000 })
  } catch (error) {
    throw new PullRequestReviewError(classifyGitHubError(error), errorMessage(error))
  }

  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  detailCache.delete(cacheKey)
  activityCache.delete(cacheKey)
  listCache.delete(repositoryFullName.toLowerCase())
}

export class PullRequestChecksError extends Error {
  issue: GitHubAvailabilityIssue

  constructor(issue: GitHubAvailabilityIssue, message: string) {
    super(message)
    this.name = "PullRequestChecksError"
    this.issue = issue
  }
}

export interface RerunChecksOutcome {
  rerunRunCount: number
  unsupportedChecks: string[]
  failedRuns: Array<{ runId: string; message: string }>
}

export async function rerunFailedChecks(
  repository: GitHubRepositoryRef,
  number: number,
  failedChecks: Array<{ name: string; url?: string }>,
): Promise<RerunChecksOutcome> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`

  const runIds = new Set<string>()
  const unsupportedChecks: string[] = []
  for (const check of failedChecks) {
    const runId = extractActionsRunId(check.url)
    if (runId) runIds.add(runId)
    else unsupportedChecks.push(check.name)
  }

  let rerunRunCount = 0
  const failedRuns: Array<{ runId: string; issue: GitHubAvailabilityIssue; message: string }> = []

  for (const runId of runIds) {
    try {
      await execWithShellEnv("gh", ["run", "rerun", runId, "--repo", repositoryFullName, "--failed"], { timeout: 20_000 })
      rerunRunCount += 1
    } catch (error) {
      failedRuns.push({ runId, issue: classifyGitHubError(error), message: errorMessage(error) })
    }
  }

  if (runIds.size > 0 && rerunRunCount === 0) {
    const first = failedRuns[0]!
    throw new PullRequestChecksError(first.issue, first.message)
  }

  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  detailCache.delete(cacheKey)
  activityCache.delete(cacheKey)
  listCache.delete(repositoryFullName.toLowerCase())

  return {
    rerunRunCount,
    unsupportedChecks,
    failedRuns: failedRuns.map(({ runId, message }) => ({ runId, message })),
  }
}

export class PullRequestStateError extends Error {
  issue: GitHubAvailabilityIssue

  constructor(issue: GitHubAvailabilityIssue, message: string) {
    super(message)
    this.name = "PullRequestStateError"
    this.issue = issue
  }
}

export async function reopenPullRequest(
  repository: GitHubRepositoryRef,
  number: number,
  comment?: string,
): Promise<void> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const args = ["pr", "reopen", String(number), "--repo", repositoryFullName]
  if (comment && comment.trim().length > 0) args.push("--comment", comment)

  try {
    await execWithShellEnv("gh", args, { timeout: 20_000 })
  } catch (error) {
    throw new PullRequestStateError(classifyGitHubError(error), errorMessage(error))
  }

  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  detailCache.delete(cacheKey)
  activityCache.delete(cacheKey)
  listCache.delete(repositoryFullName.toLowerCase())
}

export async function closePullRequest(
  repository: GitHubRepositoryRef,
  number: number,
  comment?: string,
): Promise<void> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const args = ["pr", "close", String(number), "--repo", repositoryFullName]
  if (comment && comment.trim().length > 0) args.push("--comment", comment)

  try {
    await execWithShellEnv("gh", args, { timeout: 20_000 })
  } catch (error) {
    throw new PullRequestStateError(classifyGitHubError(error), errorMessage(error))
  }

  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  detailCache.delete(cacheKey)
  activityCache.delete(cacheKey)
  listCache.delete(repositoryFullName.toLowerCase())
}

export async function getPullRequestMergeOptions(
  repository: GitHubRepositoryRef,
): Promise<PullRequestMergeOptions> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const { stdout } = await execWithShellEnv(
    "gh",
    ["api", `repos/${repositoryFullName}`],
    { timeout: 20_000 },
  )
  const raw = GHRepositoryMergeSettingsSchema.parse(JSON.parse(stdout))
  return {
    allowMergeCommit: raw.allow_merge_commit,
    allowSquashMerge: raw.allow_squash_merge,
    allowRebaseMerge: raw.allow_rebase_merge,
  }
}

const MERGE_METHOD_FLAG: Record<PullRequestMergeMethod, string> = {
  merge: "--merge",
  squash: "--squash",
  rebase: "--rebase",
}

export async function mergePullRequest(
  repository: GitHubRepositoryRef,
  number: number,
  method: PullRequestMergeMethod,
): Promise<void> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`
  const args = ["pr", "merge", String(number), "--repo", repositoryFullName, MERGE_METHOD_FLAG[method]]

  try {
    await execWithShellEnv("gh", args, { timeout: 30_000 })
  } catch (error) {
    throw new PullRequestStateError(classifyGitHubError(error), errorMessage(error))
  }

  const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
  detailCache.delete(cacheKey)
  activityCache.delete(cacheKey)
  listCache.delete(repositoryFullName.toLowerCase())
}

export class PullRequestCommentError extends Error {
  issue: GitHubAvailabilityIssue

  constructor(issue: GitHubAvailabilityIssue, message: string) {
    super(message)
    this.name = "PullRequestCommentError"
    this.issue = issue
  }
}

export interface PullRequestCommentOutcome {
  url?: string
}

export async function createPullRequestComment(
  repository: GitHubRepositoryRef,
  number: number,
  body: string,
): Promise<PullRequestCommentOutcome> {
  const repositoryFullName = `${repository.owner}/${repository.repository}`

  try {
    const { stdout } = await execWithShellEnv(
      "gh",
      ["pr", "comment", String(number), "--repo", repositoryFullName, "--body", body],
      { timeout: 20_000 },
    )

    const cacheKey = `${repositoryFullName.toLowerCase()}#${number}`
    activityCache.delete(cacheKey)

    const url = stdout.trim().split("\n").pop()?.trim()
    return { url: url || undefined }
  } catch (error) {
    throw new PullRequestCommentError(classifyGitHubError(error), errorMessage(error))
  }
}
