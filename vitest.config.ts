import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    globals: false,
    exclude: ["**/node_modules/**", "**/.next/**", "tests/contract/**"],
    setupFiles: ["./tests/msw/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/domain/**", "src/data/**"],
      thresholds: {
        "src/domain/**": {
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        },
        "src/data/**": {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
      },
    },
  },
});
