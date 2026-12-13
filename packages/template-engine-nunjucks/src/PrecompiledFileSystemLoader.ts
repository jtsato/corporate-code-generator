import { createHash } from "node:crypto";

import nunjucks from "nunjucks";

/** Produces the properties object `new Function(compiledSource)()` would. */
export type PrecompiledTemplateFactory = () => object;

export type PrecompiledTemplates = ReadonlyMap<string, PrecompiledTemplateFactory>;

/** `${absolute template path}\0${sha256 of the UTF-8 template source}`. */
export function precompiledTemplateKey(path: string, source: string): string {
  return `${path}\0${createHash("sha256").update(source, "utf8").digest("hex")}`;
}

/**
 * A file system loader that serves already-compiled templates when, and only
 * when, the template on disk still has the content they were compiled from.
 * Search order and file reading are the base loader's; a template that is
 * absent from the precompiled set, or whose content changed, is compiled from
 * source as usual, so the .njk files remain the single source of truth.
 */
export class PrecompiledFileSystemLoader extends nunjucks.FileSystemLoader {
  public constructor(
    searchPaths: readonly string[],
    options: nunjucks.FileSystemLoaderOptions,
    private readonly precompiled: PrecompiledTemplates,
  ) {
    super([...searchPaths], options);
  }

  public override getSource(name: string): nunjucks.LoaderSource {
    // The base loader returns null for a template it cannot find, which the
    // Environment turns into its "template not found" error; keep that contract.
    const source: nunjucks.LoaderSource | null = super.getSource(name);

    if (source === null) {
      return source as unknown as nunjucks.LoaderSource;
    }

    const factory = this.precompiled.get(
      precompiledTemplateKey(source.path, source.src),
    );

    if (factory === undefined) {
      return source;
    }

    return {
      ...source,
      src: { type: "code", obj: factory() },
    } as unknown as nunjucks.LoaderSource;
  }
}
