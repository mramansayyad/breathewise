import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@shared": path.resolve(__dirname, "./src/shared"),
      "@client": path.resolve(__dirname, "./src/client"),
    },
  },
  test: {
    globals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      reportsDirectory: "./coverage",
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.test.tsx",
        "src/server/index.ts",
        "src/client/main.tsx",
        "src/client/test/**/*",
        "src/**/types.ts",
        "src/**/index.ts",
      ],
      thresholds: {
        lines: 85,
        functions: 85,
        branches: 80,
        statements: 85,
        "src/shared/**": {
          lines: 95,
          functions: 95,
          branches: 90,
          statements: 95,
        },
      },
    },
    projects: [
      {
        test: {
          name: "node",
          environment: "node",
          include: ["src/shared/**/*.test.ts", "src/server/**/*.test.ts"],
        },
        resolve: {
          alias: {
            "@shared": path.resolve(__dirname, "./src/shared"),
            "@client": path.resolve(__dirname, "./src/client"),
          },
        },
      },
      {
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/client/**/*.test.ts", "src/client/**/*.test.tsx"],
          setupFiles: ["./src/client/test/setup.ts"],
        },
        resolve: {
          alias: {
            "@shared": path.resolve(__dirname, "./src/shared"),
            "@client": path.resolve(__dirname, "./src/client"),
          },
        },
      },
    ],
  },
});
