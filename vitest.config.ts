import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "tests/**/*.fuzz.ts"],
    exclude: [
      "tests/consumers/**",
      "tests/browser/**",
      "node_modules/**",
      "dist/**",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/public-types.ts",
        "src/calendar/index.ts",
        "src/calendar/*/index.ts",
        "src/errors/index.ts",
        "src/format/index.ts",
        "src/holidays/index.ts",
        "src/parse/index.ts",
        "src/scheduling/index.ts",
      ],
      thresholds: {
        statements: 90,
        lines: 90,
        functions: 90,
        branches: 85,
      },
    },
  },
});
