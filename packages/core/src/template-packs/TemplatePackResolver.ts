import { join } from "node:path";

import { isSafeResourceId } from "../paths/SafeResourceId.js";
import type { FileSystemReader } from "../io/FileSystemReader.js";
import { displayValue } from "../validation/DisplayValue.js";
import { TemplatePackLoader } from "./TemplatePackLoader.js";
import type { ResolvedTemplatePack } from "./ResolvedTemplatePack.js";
import {
  TemplatePackResolutionError,
} from "./TemplatePackResolutionError.js";

export class TemplatePackResolver {
  public constructor(
    private readonly templatePacksDirectory: string,
    private readonly reader: FileSystemReader,
    private readonly templatePackLoader: TemplatePackLoader = new TemplatePackLoader(reader),
  ) {}

  public async resolve(
    reference: { readonly id: string; readonly version: string },
  ): Promise<ResolvedTemplatePack> {
    const { id, version } = reference;

    if (!isSafeResourceId(id)) {
      throw new TemplatePackResolutionError(
        "TEMPLATE001",
        `Template pack ${displayValue(id)} was not found.`,
      );
    }

    const manifestPath = join(this.templatePacksDirectory, id, "manifest.yaml");

    if (!(await this.reader.exists(manifestPath))) {
      throw new TemplatePackResolutionError(
        "TEMPLATE001",
        `Template pack '${id}' was not found.`,
      );
    }

    const pack = await this.templatePackLoader.load(manifestPath);

    if (pack.id !== id) {
      throw new TemplatePackResolutionError(
        "TEMPLATE003",
        `Template pack id '${pack.id}' does not match requested id '${id}'.`,
      );
    }

    if (pack.version !== version) {
      throw new TemplatePackResolutionError(
        "TEMPLATE004",
        `Template pack version '${pack.version}' does not match requested version '${version}'.`,
      );
    }

    return {
      directory: join(this.templatePacksDirectory, id),
      templatePack: pack,
    };
  }
}
