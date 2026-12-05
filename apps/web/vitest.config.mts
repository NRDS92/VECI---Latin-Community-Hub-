
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@": path.resolve(rootDir, "src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: [path.resolve(rootDir, "tests/setup.ts")],
    include: ["src/test/**/*.test.{ts,tsx}"],
    server: {
      deps: {
        // Hoisted React consumers must resolve against this app's renderer.
        inline: ["next-intl", "use-intl", "framer-motion", "lucide-react"],
      },
    },
  },
});
