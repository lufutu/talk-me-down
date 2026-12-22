import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { execSync } from "node:child_process";

const git = "git rev-parse --short HEAD";

// https://vite.dev/config/
export default defineConfig({
  define: {
    __VERSION__: JSON.stringify(execSync(git).toString().trim()),
    // Parts of Sentry that the game does not use
    __SENTRY_DEBUG__: false,
    __SENTRY_TRACING__: false,
  },
  // The code is public anyway, and with these an error points to a real line.
  build: { sourcemap: true },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
