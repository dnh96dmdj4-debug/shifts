import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next", ".tools"],
    css: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "."),
      "server-only": path.resolve(process.cwd(), "test", "server-only.ts"),
    },
  },
});
