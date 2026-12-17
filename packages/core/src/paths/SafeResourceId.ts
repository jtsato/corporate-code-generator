const SAFE_RESOURCE_ID = /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9_-])?$/;

/**
 * True when the identifier is a single, portable path segment, so it can be
 * joined into a path without leaving its directory. A trailing dot is refused
 * because Windows drops it and would resolve `x.` to `x`.
 */
export function isSafeResourceId(id: string): boolean {
  return SAFE_RESOURCE_ID.test(id);
}
