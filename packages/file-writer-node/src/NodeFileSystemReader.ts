import { access, readFile } from "node:fs/promises";
import type { FileSystemReader } from "@corporate-code-generator/core";

export class NodeFileSystemReader implements FileSystemReader {
  public readText(path: string): Promise<string> {
    return readFile(path, "utf8");
  }

  public async exists(path: string): Promise<boolean> {
    try {
      await access(path);
      return true;
    } catch {
      return false;
    }
  }
}
