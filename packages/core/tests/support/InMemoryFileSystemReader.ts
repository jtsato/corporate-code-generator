import { readdirSync, readFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";

import type { FileSystemReader } from "../../src/index.js";

/**
 * Test-only in-memory FileSystemReader. Paths are normalised with
 * `path.resolve`, so relative and absolute spellings of the same location
 * agree. A path exists when it is a file or a directory prefix of a file.
 */
export class InMemoryFileSystemReader implements FileSystemReader {
  private readonly files = new Map<string, string>();

  public constructor(files: Readonly<Record<string, string>> = {}) {
    for (const [path, content] of Object.entries(files)) {
      this.set(path, content);
    }
  }

  /** Seeds an in-memory reader from a fixture directory read once, synchronously. */
  public static fromDirectory(directory: string): InMemoryFileSystemReader {
    const reader = new InMemoryFileSystemReader();
    const visit = (current: string): void => {
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        const path = join(current, entry.name);

        if (entry.isDirectory()) {
          visit(path);
        } else {
          reader.set(path, readFileSync(path, "utf8"));
        }
      }
    };

    visit(directory);
    return reader;
  }

  public set(path: string, content: string): this {
    this.files.set(resolve(path), content);
    return this;
  }

  public readText(path: string): Promise<string> {
    const content = this.files.get(resolve(path));

    if (content === undefined) {
      return Promise.reject(Object.assign(
        new Error(`ENOENT: no such file or directory, open '${path}'`),
        { code: "ENOENT" },
      ));
    }

    return Promise.resolve(content);
  }

  public exists(path: string): Promise<boolean> {
    const key = resolve(path);
    const prefix = key.endsWith(sep) ? key : `${key}${sep}`;

    for (const file of this.files.keys()) {
      if (file === key || file.startsWith(prefix)) {
        return Promise.resolve(true);
      }
    }

    return Promise.resolve(false);
  }
}
