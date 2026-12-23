import { configDefaults, defineConfig } from "vitest/config";

// Smoke suites excluded from the default `unit` project because they require an
// external toolchain (Maven, Docker, the .NET SDK, PostgreSQL, or the npm registry for
// generated NestJS projects). They run through their own `npm run smoke:*` scripts. This is the
// list that used to be repeated as --exclude flags in package.json. Every smoke
// that can invoke Maven belongs here, including the rest-filter and
// querydsl-filter smokes that skip without it: hosted CI runners ship Maven, so
// leaving them in `unit` made the generator pipeline depend on Maven Central.
const toolchainSmokes = [
  "tests/smoke/maven-compile.smoke.test.ts",
  "tests/smoke/java-multimodule-maven-compile.smoke.test.ts",
  "tests/smoke/java-multimodule-archunit.smoke.test.ts",
  "tests/smoke/java-multimodule-mutation.smoke.test.ts",
  "tests/smoke/java-multimodule-testcontainers.smoke.test.ts",
  "tests/smoke/java-multimodule-validation.smoke.test.ts",
  "tests/smoke/java-multimodule-paging.smoke.test.ts",
  "tests/smoke/java-multimodule-paging-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-querydsl-filter-paging-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-filter.smoke.test.ts",
  "tests/smoke/java-multimodule-rest-filter.smoke.test.ts",
  "tests/smoke/java-multimodule-querydsl-filter.smoke.test.ts",
  "tests/smoke/java-multimodule-jpa-paging.smoke.test.ts",
  "tests/smoke/java-multimodule-querydsl.smoke.test.ts",
  "tests/smoke/java-multimodule-querydsl-filter-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-error-handling.smoke.test.ts",
  "tests/smoke/java-multimodule-cors.smoke.test.ts",
  "tests/smoke/java-multimodule-openapi.smoke.test.ts",
  "tests/smoke/java-multimodule-spring-context.smoke.test.ts",
  "tests/smoke/java-multimodule-http-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-http-relationship.smoke.test.ts",
  "tests/smoke/java-multimodule-http-persistence-read.smoke.test.ts",
  "tests/smoke/java-multimodule-http-filter.smoke.test.ts",
  "tests/smoke/java-multimodule-find-by-id.smoke.test.ts",
  "tests/smoke/java-multimodule-create-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-http-create.smoke.test.ts",
  "tests/smoke/java-multimodule-http-update.smoke.test.ts",
  "tests/smoke/java-multimodule-update-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-delete-runtime.smoke.test.ts",
  "tests/smoke/java-multimodule-http-delete.smoke.test.ts",
  "tests/smoke/java-multimodule-maven-reactor.smoke.test.ts",
  "tests/smoke/nestjs-generated-project.smoke.test.ts",
  "tests/smoke/nestjs-typeorm-generated-project.smoke.test.ts",
  "tests/smoke/dotnet-solution-build.smoke.test.ts",
  "tests/smoke/dotnet-generated-project.smoke.test.ts",
  "tests/smoke/dotnet-auditing.smoke.test.ts",
  "tests/smoke/dotnet-postgresql.smoke.test.ts",
];

const baseExclude = [
  ...configDefaults.exclude,
  "tests/golden/**",
  ".stryker-tmp/**",
  "reports/**",
];

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          exclude: [...baseExclude, ...toolchainSmokes],
        },
      },
      {
        extends: true,
        test: {
          name: "toolchain",
          include: toolchainSmokes,
          exclude: baseExclude,
        },
      },
    ],
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      reporter: ["text", "lcov"],
      include: ["packages/*/src/**/*.ts"],
      // Ratchet: measured values rounded down. Raise them when coverage improves;
      // never lower them to make a change pass.
      thresholds: {
        statements: 97,
        branches: 90,
        functions: 99,
        lines: 98,
      },
      exclude: [
        "**/dist/**",
        "packages/core/src/schema/**/*.validator.ts",
        "**/node_modules/**",
        "**/*.d.ts",
        "tests/golden/**",
      ],
    },
  },
});
