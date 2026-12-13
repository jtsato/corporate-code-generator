/**
 * Read-only filesystem port. Core depends on this abstraction instead of a
 * concrete filesystem; adapters (for example Node) implement it.
 */
export interface FileSystemReader {
  /** Reads a UTF-8 text file. Rejects with the underlying error, unwrapped. */
  readText(path: string): Promise<string>;
  /** True when the path exists, whether it is a file or a directory. */
  exists(path: string): Promise<boolean>;
}
