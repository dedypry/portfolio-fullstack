import path from "node:path"
import solid from "@solidjs/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  envDir: path.resolve(import.meta.dirname, "../.."),
  build: {
    outDir: path.resolve(import.meta.dirname, "../../dist/frontend"),
    emptyOutDir: true,
    target: "es2022",
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@babylonjs")) {
            return "vendor-babylon3d"
          }
          if (id.includes("node_modules/jspdf") || id.includes("node_modules/html2canvas")) {
            return "vendor-pdf"
          }
          if (id.includes("node_modules/firebase")) {
            return "vendor-firebase"
          }
          if (id.includes("node_modules/chess.js")) {
            return "vendor-chess"
          }
        },
      },
    },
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
