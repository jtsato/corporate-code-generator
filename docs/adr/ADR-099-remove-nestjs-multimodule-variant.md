# ADR-099 — Remove the NestJS Multi-Module Variant

## Status

Accepted. Supersedes [ADR-095](ADR-095-nestjs-multimodule-variant.md).

## Context

Milestone 7.29 ([ADR-095](ADR-095-nestjs-multimodule-variant.md)) added a
`nestjs-clean-architecture-multimodule` profile that emitted the same artifacts as
`nestjs-clean-architecture`, one npm workspace package per module. To avoid duplicating a
139-template pack it also introduced template-pack inheritance (`extends`) in Core, and it
parameterized every shared NestJS template with a per-layer import root (`coreRoot`, `infraRoot`,
`webApiRoot`) whose default was the single-package relative path.

The owner decided that the NestJS Golden Path is a single profile, `nestjs-clean-architecture`.
The variant, and the machinery that existed only to serve it, no longer has a consumer.

## Decision

Remove, completely:

- the `nestjs-clean-architecture-multimodule` profile and template pack;
- `NestJsMultimoduleArtifactProducer`, `NestJsMultimoduleBuildArtifactProducer`, the layout helpers
  and their exports, and the CLI producer-registry entry;
- the multi-module goldens, golden integration test, the two multi-module smokes and their
  `package.json` scripts and `vitest.config.ts` entries, the CI step, and the benchmark entry;
- template-pack inheritance in Core: `TemplatePack.extends`, `TemplatePackReference`,
  `ResolvedTemplatePack.directories`, the manifest parsing of `extends`, the recursive resolution,
  and the circular-inheritance error raised by the resolver, together with their tests;
- the per-layer import-root template variables, restoring literal relative imports in the shared
  NestJS templates.

Kept, because it is not specific to inheritance: the `NunjucksTemplateEngine` constructor keeps
the list of search paths it already took before 7.29, and the ADR-098 `PrecompiledFileSystemLoader`
keeps the same signature; the CLI now passes a single-element list. `TEMPLATE006` also stays, as
raised by `TemplateDefinitionLookup` for a missing template definition.

## Consequences

- Template-pack inheritance is no longer available. A future pack must declare or copy its own
  templates.
- The resolver-level circular-inheritance use of `TEMPLATE006` is retired; `TEMPLATE006` remains the
  code for a template definition lookup failure.
- Single-pack NestJS templates use literal relative imports again. The single-package goldens
  (`nestjs-clean-architecture`, `-typeorm`, `-audited`) are byte-identical before and after, and the
  dry-run counts of `nestjs-clean-architecture` are unchanged.
- `--profile nestjs-clean-architecture-multimodule` now fails with `PROFILE001` (profile not found).
- ADR-095 and ADR-098 keep their historical text, including measurements that mention the removed
  profile.
- Reintroducing a NestJS variant later would require a new ADR.
