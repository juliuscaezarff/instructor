#!/usr/bin/env node

/**
 * Rename electron-builder Windows artifacts to the GitHub Release asset names.
 *
 * electron-builder writes:
 *   Instructor Setup {version}.exe
 *   Instructor {version}.exe
 *
 * Published releases use:
 *   Instructor-Setup-{version}.exe
 *   Instructor-{version}.exe
 */

import { existsSync, readFileSync, renameSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const releaseDir = join(root, "release")
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version

const assets = [
  {
    source: `Instructor Setup ${version}.exe`,
    target: `Instructor-Setup-${version}.exe`,
  },
  {
    source: `Instructor Setup ${version}.exe.blockmap`,
    target: `Instructor-Setup-${version}.exe.blockmap`,
  },
  {
    source: `Instructor ${version}.exe`,
    target: `Instructor-${version}.exe`,
  },
]

for (const asset of assets) {
  const sourcePath = join(releaseDir, asset.source)
  const targetPath = join(releaseDir, asset.target)

  if (existsSync(sourcePath)) {
    renameSync(sourcePath, targetPath)
    console.log(`Renamed ${asset.source} -> ${asset.target}`)
    continue
  }

  if (!existsSync(targetPath)) {
    console.error(`Missing release artifact: ${asset.source}`)
    process.exit(1)
  }
}

const latestYmlPath = join(releaseDir, "latest.yml")
if (!existsSync(latestYmlPath)) {
  console.error("Missing release artifact: latest.yml")
  process.exit(1)
}

const latestYml = readFileSync(latestYmlPath, "utf8")
const expectedInstaller = `Instructor-Setup-${version}.exe`
if (!latestYml.includes(expectedInstaller)) {
  console.error(`latest.yml does not reference ${expectedInstaller}`)
  process.exit(1)
}

for (const asset of assets) {
  const targetPath = join(releaseDir, asset.target)
  if (!existsSync(targetPath)) {
    console.error(`Missing prepared artifact: ${asset.target}`)
    process.exit(1)
  }
}

console.log(`Prepared GitHub Release assets for v${version}`)
