import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "tailwindcss"
import autoprefixer from "autoprefixer"
import { fileURLToPath } from "node:url"
import { resolve, dirname } from "node:path"

const here = dirname(fileURLToPath(import.meta.url))
const project = resolve(here, "../..")

export default defineConfig({
  root: here,
  plugins: [react()],
  resolve: { alias: { "@": resolve(project, "src/renderer") } },
  css: { postcss: { plugins: [tailwindcss({ config: resolve(project, "tailwind.config.js") }), autoprefixer()] } },
  server: { host: "127.0.0.1", port: 4174, strictPort: true, fs: { allow: [project] } },
})
