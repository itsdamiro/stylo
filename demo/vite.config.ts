import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// The live demo page (ADR-019): a static site built from `src/`, separate from
// the library build in the root `vite.config.ts`. `base` is the path GitHub
// Pages serves a project site from.
export default defineConfig({
  root: import.meta.dirname,
  base: "/stylo/",
  plugins: [react()],
})
