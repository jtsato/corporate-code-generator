import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Dedicated Vitest config for Stryker mutation runs.
//
// The workspace packages import each other through `@corporate-code-generator/*`,
// which Node resolves to `dist/`. A mutant applied to `src/` would never be
// exercised by a test that loads `dist/`, so every such import is aliased back
// to the source entry point here. This also means the mutation run needs no
// build. The root vitest.config.ts is deliberately untouched: normal `npm test`
// keeps exercising the built packages.
//
// Included: per-package unit tests plus the in-process integration tests (the
// golden-tree comparisons among them), which are what kill mutants in the
// producers and templates. Excluded: the smoke suites, which spawn the built
// CLI or an external toolchain and cannot observe mutated sources.
export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@corporate-code-generator\/(.*)$/,
        replacement: `${fileURLToPath(new URL("./packages", import.meta.url)).replaceAll("\\", "/")}/$1/src/index.ts`,
      },
    ],
  },
  test: {
    include: ["packages/*/tests/**/*.test.ts", "tests/integration/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/dist/**", ".stryker-tmp/**", "reports/**", "tests/golden/**"],
  },
});
