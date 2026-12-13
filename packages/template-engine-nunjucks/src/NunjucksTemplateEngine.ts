import { basename } from "node:path";

import nunjucks from "nunjucks";

import type {
  TemplateEngine,
} from "@corporate-code-generator/core";

import { NUNJUCKS_ENVIRONMENT_OPTIONS } from "./NunjucksEnvironmentOptions.js";
import {
  PrecompiledFileSystemLoader,
  type PrecompiledTemplateFactory,
} from "./PrecompiledFileSystemLoader.js";

export class NunjucksTemplateEngine
  implements TemplateEngine {

  private readonly environment: nunjucks.Environment;
  private readonly precompiled = new Map<string, PrecompiledTemplateFactory>();
  private precompiledLoading: Promise<void> | undefined;

  public constructor(
    private readonly templateDirectories: readonly string[],
  ) {
    // Compiled templates are cached for the lifetime of this engine. An engine
    // serves a single generation run, so templates cannot change underneath it,
    // and caching avoids re-reading and recompiling shared templates and macros.
    const loader = new PrecompiledFileSystemLoader(
      templateDirectories,
      {
        noCache: false,
        watch: false,
      },
      this.precompiled,
    );

    this.environment =
      new nunjucks.Environment(loader, { ...NUNJUCKS_ENVIRONMENT_OPTIONS });
  }

  public async render(
    template: string,
    model: object,
  ): Promise<string> {
    this.precompiledLoading ??= this.loadPrecompiled();
    await this.precompiledLoading;

    return await new Promise<string>(
      (resolve, reject) => {
        this.environment.render(
          template,
          model,
          (error, result) => {
            if (error !== null) {
              reject(error);
              return;
            }

            if (result === null) {
              reject(
                new Error(
                  `Template '${template}' produced no result.`,
                ),
              );
              return;
            }

            resolve(result);
          },
        );
      },
    );
  }

  /**
   * Loads the templates `npm run build` precompiled for each pack directory.
   * The build output is an optimisation only: a missing module is ignored and
   * the loader falls back to compiling the template source.
   */
  private async loadPrecompiled(): Promise<void> {
    await Promise.all(
      this.templateDirectories.map(async (directory) => {
        try {
          const module = await import(
            new URL(`./precompiled/${basename(directory)}.js`, import.meta.url).href
          ) as { readonly default: Readonly<Record<string, PrecompiledTemplateFactory>> };

          for (const [key, factory] of Object.entries(module.default)) {
            if (!this.precompiled.has(key)) {
              this.precompiled.set(key, factory);
            }
          }
        } catch {
          // No precompiled module for this directory.
        }
      }),
    );
  }
}
