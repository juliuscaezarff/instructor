import { createACPProvider } from "@mcpc-tech/acp-ai-provider"
import { dialog, type BrowserWindow, type MessageBoxOptions } from "electron"
import { accessSync, constants, statSync } from "node:fs"
import { homedir } from "node:os"
import { delimiter, isAbsolute, join } from "node:path"
import { getClaudeShellEnvironment } from "../../claude/env"

export const GROK_BUILD_INSTALL_ERROR = "Install the Grok Build CLI from docs.grok.com/build/overview and try again."
export const GROK_BUILD_LOGIN_ERROR = "Run `grok login` in your terminal, then retry this message."

export function describeGrokBuildError({ message, code }: { message: string; code?: string }): string {
  return code === "-32000" || /authentication required|not logged in|login required/i.test(message)
    ? GROK_BUILD_LOGIN_ERROR
    : message
}

type PermissionRequest = {
  toolCall: { title?: string; rawInput?: unknown; locations?: { path: string }[] }
  options: { kind: string; optionId: string }[]
}

async function requestPermission(
  { toolCall, options }: PermissionRequest,
  window: BrowserWindow | null,
  signal: AbortSignal | undefined,
) {
  const cancelled = { outcome: { outcome: "cancelled" as const } }
  const allow = options.find((option) => option.kind === "allow_once")
  const deny = options.find((option) => option.kind === "reject_once")
  if (!allow || !window || window.isDestroyed() || !signal || signal.aborted) return cancelled

  const input = toolCall.rawInput as { command?: unknown } | undefined
  const action = typeof input?.command === "string" ? input.command : toolCall.locations?.map(({ path }) => path).join("\n")
  const prompt: MessageBoxOptions = {
    title: "Grok Build",
    message: toolCall.title || "Grok Build is requesting permission to use a tool.",
    detail: action,
    buttons: ["Allow Once", "Deny"],
    defaultId: 1,
    cancelId: 1,
    signal,
  }
  const { response } = await dialog.showMessageBox(window, prompt).catch(() => ({ response: 1 }))
  const selected = response === 0 ? allow : deny
  if (signal.aborted || !selected) return cancelled
  return { outcome: { outcome: "selected" as const, optionId: selected.optionId } }
}

export function createGrokBuildProvider({ cwd, sessionId, getWindow, getSignal }: {
  cwd: string
  sessionId?: string
  getWindow: () => BrowserWindow | null
  getSignal: () => AbortSignal | undefined
}) {
  const shellEnv = getClaudeShellEnvironment()
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries({ ...shellEnv, ...process.env })) {
    if (typeof value !== "string" || /^(XAI_API_KEY|GROK_API_KEY)$/i.test(key)) continue
    env[process.platform === "win32" && key.toUpperCase() === "PATH" ? "PATH" : key] = value
  }
  if (shellEnv.PATH) env.PATH = shellEnv.PATH
  const executable = process.platform === "win32" ? "grok.exe" : "grok"
  const candidates = [
    ...(env.PATH?.split(delimiter) ?? []),
    join(homedir(), ".grok", "bin"),
    join(homedir(), ".local", "bin"),
  ]
  const command = candidates.filter(isAbsolute).map((directory) => join(directory, executable)).find((file) => {
    try {
      accessSync(file, constants.X_OK)
      return statSync(file).isFile()
    } catch {
      return false
    }
  })
  if (!command) throw new Error(GROK_BUILD_INSTALL_ERROR)

  const config = {
    command,
    args: ["--no-auto-update", "agent", "stdio"],
    env,
    inheritProcessEnvironment: false,
    skipAutomaticAuth: true,
    session: { cwd, mcpServers: [] },
    existingSessionId: sessionId,
    persistSession: true,
    onPermissionRequest: (params: PermissionRequest) => requestPermission(params, getWindow(), getSignal()),
    onExtensionNotification: async () => {},
  }
  return createACPProvider(config)
}
