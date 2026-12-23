import assert from "node:assert/strict"
import { build } from "esbuild"

const { outputFiles } = await build({
  entryPoints: ["src/renderer/features/sidebar/project-chat-pagination.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
})
const { getProjectChatPage, PROJECT_CHAT_PAGE_SIZE } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
)

assert.equal(PROJECT_CHAT_PAGE_SIZE, 4)
for (const total of [0, 1, 4]) {
  assert.deepEqual(getProjectChatPage(total, 4), {
    visibleCount: total,
    nextCount: 0,
  })
}
assert.deepEqual(getProjectChatPage(9, 4), { visibleCount: 4, nextCount: 4 })
assert.deepEqual(getProjectChatPage(9, 8), { visibleCount: 8, nextCount: 1 })
assert.deepEqual(getProjectChatPage(9, 12), { visibleCount: 9, nextCount: 0 })

// A project's limit is independent and survives changes in its current count.
const limits = { first: 4, second: 4 }
limits.first += PROJECT_CHAT_PAGE_SIZE
assert.deepEqual(getProjectChatPage(10, limits.first), { visibleCount: 8, nextCount: 2 })
assert.deepEqual(getProjectChatPage(10, limits.second), { visibleCount: 4, nextCount: 4 })
assert.deepEqual(getProjectChatPage(3, limits.first), { visibleCount: 3, nextCount: 0 })
assert.deepEqual(getProjectChatPage(9, limits.first), { visibleCount: 8, nextCount: 1 })

console.log("Project chat pagination checks passed")
