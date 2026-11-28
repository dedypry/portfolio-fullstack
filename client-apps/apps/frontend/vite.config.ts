import path from "node:path"
import solid from "@solidjs/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  envDir: path.resolve(import.meta.dirname, "../.."),
  build: {
    outDir: path.resolve(import.meta.dirname, "../../dist/frontend"),
    emptyOutDir: true,
  },
  cacheDir: "../../node_modules/.vite/frontend",
  plugins: [tailwindcss(), solid()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "~": path.resolve(import.meta.dirname, "../../packages/ui/src"),
    },
  },
})
