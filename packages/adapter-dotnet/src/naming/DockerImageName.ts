/** Normalizes an application name for use as a Docker image repository name. */
export function normalizeDockerImageName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
