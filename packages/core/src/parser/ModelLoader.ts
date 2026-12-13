import { parse } from "yaml";

import type { FileSystemReader } from "../io/FileSystemReader.js";

export class ModelLoader {
  public constructor(private readonly reader: FileSystemReader) {}

  public async load(path: string): Promise<unknown> {
    const content = await this.reader.readText(path);

    return parse(content);
  }
}