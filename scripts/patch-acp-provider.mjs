// Hide every process in the ACP -> Codex launcher -> Codex CLI chain on Windows.
// Electron is a GUI process, so a child started without windowsHide can create
// a visible console even when its parent was started hidden.
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const projectRoot = join(scriptDirectory, "..")
const providerRoot = join(
  projectRoot,
  "node_modules",
  "@mcpc-tech",
  "acp-ai-provider",
)

const bundles = ["index.mjs", "index.cjs"]

for (const bundle of bundles) {
  const bundlePath = join(providerRoot, bundle)
  const source = readFileSync(bundlePath, "utf8")

  if (source.includes("windowsHide: true")) {
    console.log(`[patch-acp-provider] ${bundle} is already patched`)
    continue
  }

  const patched = source.replace(
    "        cwd: sessionCwd\n      });",
    "        cwd: sessionCwd,\n        windowsHide: true\n      });",
  )

  if (patched === source) {
    throw new Error(
      `[patch-acp-provider] Could not locate the agent spawn options in ${bundle}`,
    )
  }

  writeFileSync(bundlePath, patched)
  console.log(`[patch-acp-provider] Hid the ACP agent console in ${bundle}`)
}

const adapterPath = join(
  projectRoot,
  "node_modules",
  "@agentclientprotocol",
  "codex-acp",
  "dist",
  "index.js",
)
const adapterOriginal = `return process.platform === "win32" ? (0, import_cross_spawn.default)(codexPath, args, { env }) : spawn(codexPath, args, { env });`
const adapterPatched = `return process.platform === "win32" ? (0, import_cross_spawn.default)(codexPath, args, { env, windowsHide: true }) : spawn(codexPath, args, { env });`
const launcherOriginal = `return spawn(process.execPath, [bundledCodexPath, ...args], { env });`
const launcherPatched = `return spawn(process.execPath, [bundledCodexPath, ...args], { env, windowsHide: true });`

const codexLauncherPath = createRequire(adapterPath).resolve("@openai/codex/bin/codex.js")
const cliOriginal = `const child = spawn(binaryPath, process.argv.slice(2), {\n  stdio: "inherit",\n  env,\n});`
const cliPatched = `const child = spawn(binaryPath, process.argv.slice(2), {\n  stdio: "inherit",\n  env,\n  windowsHide: true,\n});`

function patchSpawn(path, replacements) {
  let source = readFileSync(path, "utf8")
  let changed = false
  for (const [original, patched] of replacements) {
    if (source.includes(patched)) continue
    if (!source.includes(original)) {
      throw new Error(`[patch-acp-provider] Could not locate patch target in ${path}`)
    }
    source = source.replace(original, patched)
    changed = true
  }
  if (changed) writeFileSync(path, source)
  console.log(`[patch-acp-provider] ${changed ? "Patched" : "Already patched"} ${path}`)
}

const clientOriginal = "this.client = new ACPAISDKClient();"
const permissionHandler = "if (this.config.onPermissionRequest) this.client.setPermissionRequestHandler(this.config.onPermissionRequest);"
const clientPatched = `${clientOriginal}
      ${permissionHandler}`
const handleExtensions = `${permissionHandler}
      if (this.config.onExtensionNotification) this.client.extNotification = this.config.onExtensionNotification;`
const authOriginal = "resolveLazyAuthMethodId() {"
const authPatched = `${authOriginal}
    if (this.config.skipAutomaticAuth) return null;`

for (const bundle of bundles) {
  const processName = bundle === "index.mjs" ? "process2" : "import_node_process2.default"
  patchSpawn(join(providerRoot, bundle), [
    [clientOriginal, clientPatched],
    [permissionHandler, handleExtensions],
    [authOriginal, authPatched],
    [`...${processName}.env,`, `...(this.config.inheritProcessEnvironment === false ? {} : ${processName}.env),`],
  ])
}

patchSpawn(adapterPath, [[adapterOriginal, adapterPatched], [launcherOriginal, launcherPatched]])
patchSpawn(codexLauncherPath, [[cliOriginal, cliPatched]])
