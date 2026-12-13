// Architecture lint gate (ADR-096). Enforces the dependency direction only;
// it deliberately carries no stylistic and no type-aware rules.
import tseslint from "typescript-eslint";

const WORKSPACE = "@corporate-code-generator";

const NODE_FS = [
  "fs",
  "node:fs",
  "fs/promises",
  "node:fs/promises",
  "fs-extra",
  "graceful-fs",
];
const CHILD_PROCESS = ["child_process", "node:child_process"];
const FRAMEWORKS = [
  "@nestjs",
  "commander",
  "yargs",
  "cac",
  "clipanion",
  "@oclif/core",
  "typeorm",
  "express",
];

const message = (what) => ({ message: what });

// A relative import must never reach into another package, whether through
// its source tree, its build output, or the `packages` directory itself.
const relativeEscape = {
  regex:
    "^(\\.\\./)+[^/]+/(src|dist)(/|$)|(^|/)packages/|(^|/)\\.\\./(core|adapter-java|adapter-nestjs|cli|template-engine-nunjucks|file-writer-node)(/|$)",
  message:
    "Relative imports must not escape the package; depend on the package name and declare it in package.json.",
};

// Patterns rather than exact names, so deep subpaths such as
// "nunjucks/src/environment" are rejected as well.
const nunjucks = {
  group: ["nunjucks", "nunjucks/*"],
  ...message("Only template-engine-nunjucks may depend on nunjucks."),
};

/** Workspace packages other than the allowed ones are forbidden. */
function onlyCoreAmongWorkspace() {
  return {
    group: [`${WORKSPACE}/*`, `!${WORKSPACE}/core`, `!${WORKSPACE}/core/**`],
    message: `Only ${WORKSPACE}/core may be imported among workspace packages.`,
  };
}

function restrict({ paths = [], patterns = [] }) {
  return {
    "no-restricted-imports": ["error", { paths, patterns }],
  };
}

const coreBase = {
  paths: [
    ...CHILD_PROCESS.map((name) => ({
      name,
      message: "Core must not spawn processes.",
    })),
  ],
  patterns: [
    nunjucks,
    {
      group: FRAMEWORKS.flatMap((name) => [name, `${name}/*`]),
      message: "Core must not depend on a CLI or framework package.",
    },
    {
      group: [`${WORKSPACE}/*`],
      message: "Core must not depend on any other workspace package.",
    },
    relativeEscape,
  ],
};

const fsPaths = NODE_FS.map((name) => ({
  name,
  message:
    "Core must not use the filesystem directly; accept an abstraction. Existing loaders are listed as deviations in ADR-096.",
}));

// Known deviations (ADR-096): these loaders read files with node:fs/promises.
// The list may shrink; it must not grow.
const CORE_FS_DEVIATIONS = [
  "packages/core/src/parser/ModelLoader.ts",
  "packages/core/src/profiles/ProfileLoader.ts",
  "packages/core/src/profiles/ProfileResolver.ts",
  "packages/core/src/schema/ModelSchemaRegistry.ts",
  "packages/core/src/template-packs/TemplatePackLoader.ts",
  "packages/core/src/template-packs/TemplatePackResolver.ts",
];

const adapterRules = restrict({
  patterns: [nunjucks, onlyCoreAmongWorkspace(), relativeEscape],
});

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/coverage/**",
      "**/reports/**",
      "**/generated/**",
      "**/.stryker-tmp/**",
      "tests/**",
      "template-packs/**",
    ],
  },
  {
    files: ["packages/*/src/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
  },
  {
    files: ["packages/core/src/**/*.ts"],
    rules: restrict({ paths: [...coreBase.paths, ...fsPaths], patterns: coreBase.patterns }),
  },
  {
    files: CORE_FS_DEVIATIONS,
    rules: restrict(coreBase),
  },
  {
    files: ["packages/adapter-java/src/**/*.ts", "packages/adapter-nestjs/src/**/*.ts"],
    rules: adapterRules,
  },
  {
    files: [
      "packages/template-engine-nunjucks/src/**/*.ts",
      "packages/file-writer-node/src/**/*.ts",
    ],
    rules: restrict({ patterns: [onlyCoreAmongWorkspace(), relativeEscape] }),
  },
);
