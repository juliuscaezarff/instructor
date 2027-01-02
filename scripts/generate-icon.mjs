#!/usr/bin/env node
import { execFileSync } from "node:child_process"
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const scriptPath = fileURLToPath(import.meta.url)
const project = join(dirname(scriptPath), "..")
const buildDir = join(project, "build")
const windowsSizes = [16, 24, 32, 48, 64, 128, 256]

function writeWindowsIcon(workDir) {
  const entries = Buffer.alloc(6 + 16 * windowsSizes.length)
  entries.writeUInt16LE(1, 2)
  entries.writeUInt16LE(windowsSizes.length, 4)

  let offset = entries.length
  const images = windowsSizes.map((size, index) => {
    const png = readFileSync(join(workDir, `windows-${size}.png`))
    const entry = 6 + index * 16
    entries[entry] = entries[entry + 1] = size === 256 ? 0 : size
    entries.writeUInt16LE(1, entry + 4)
    entries.writeUInt16LE(32, entry + 6)
    entries.writeUInt32LE(png.length, entry + 8)
    entries.writeUInt32LE(offset, entry + 12)
    offset += png.length
    return png
  })

  writeFileSync(join(workDir, "icon.ico"), Buffer.concat([entries, ...images]))
}

async function render({ app, BrowserWindow }, workDir) {
  app.setPath("userData", workDir)
  app.disableHardwareAcceleration()
  await app.whenReady()

  const window = new BrowserWindow({ show: false, webPreferences: { backgroundThrottling: false } })
  try {
    await window.loadURL("about:blank")
    const svg = readFileSync(join(project, "src/renderer/assets/app-icons/instructor-icon.svg"), "utf8")
    const logo = `data:image/svg+xml,${encodeURIComponent(svg)}`

    // Windows taskbar and desktop icons sit on dark surfaces, so the tile and
    // mark need to fill the canvas. macOS keeps Apple's padded squircle.
    for (const [filename, size, backgroundSize, logoWidth] of [
      ["icon.png", 1024, 1008, 880],
      ["mac-icon.png", 1024, 824, 640],
      ...windowsSizes.map((size) => [`windows-${size}.png`, size, 1008, 880]),
    ]) {
      const png = await window.webContents.executeJavaScript(`
        (async () => {
          const logo = new Image()
          logo.src = ${JSON.stringify(logo)}
          await logo.decode()
          const canvas = document.createElement("canvas")
          canvas.width = canvas.height = ${size}
          const context = canvas.getContext("2d")
          context.scale(${size} / 1024, ${size} / 1024)
          const inset = (1024 - ${backgroundSize}) / 2
          context.fillStyle = "#000"
          context.beginPath()
          context.roundRect(inset, inset, ${backgroundSize}, ${backgroundSize}, ${Math.round(backgroundSize * 0.22)})
          context.fill()
          const height = ${logoWidth} * logo.naturalHeight / logo.naturalWidth
          context.filter = "brightness(0) invert(1)"
          context.drawImage(logo, (1024 - ${logoWidth}) / 2, (1024 - height) / 2, ${logoWidth}, height)
          return canvas.toDataURL("image/png").split(",")[1]
        })()
      `)
      writeFileSync(join(workDir, filename), Buffer.from(png, "base64"))
    }
  } finally {
    window.destroy()
  }
}

async function generate() {
  const { default: electronPath } = await import("electron")
  const { default: { appBuilderPath } } = await import("app-builder-bin")
  const workDir = mkdtempSync(join(tmpdir(), "instructor-app-icon-"))

  try {
    const env = { ...process.env }
    delete env.ELECTRON_RUN_AS_NODE
    execFileSync(electronPath, [scriptPath, workDir], { env, timeout: 30000, windowsHide: true })

    writeWindowsIcon(workDir)
    const output = execFileSync(appBuilderPath, [
      "icon", "--input", join(workDir, "mac-icon.png"), "--format", "icns", "--out", workDir,
    ], { encoding: "utf8", windowsHide: true })
    if (!JSON.parse(output).icons?.length) throw new Error("Could not generate icon.icns")

    for (const name of ["icon.png", "icon.ico", "icon.icns", "mac-icon.png"]) {
      copyFileSync(join(workDir, name), join(buildDir, name))
    }
    console.log("Generated build/icon.png, build/icon.ico, build/icon.icns and build/mac-icon.png")
  } finally {
    rmSync(workDir, { recursive: true, force: true, maxRetries: 3 })
  }
}

if (process.versions.electron) {
  void import("electron").then((electron) => {
    render(electron, process.argv.at(-1)).then(
      () => electron.app.exit(0),
      (error) => {
        console.error(error)
        electron.app.exit(1)
      },
    )
  })
} else {
  await generate()
}
