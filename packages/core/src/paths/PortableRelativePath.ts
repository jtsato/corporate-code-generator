const WINDOWS_RESERVED_DEVICE_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const CONTROL_CHARACTER = /[\u0000-\u001f\u007f]/;
const WINDOWS_INVALID_CHARACTER = /[<>:"|?*]/;

/**
 * The one rule set for a relative path the generator may write: portable across
 * POSIX and Windows file systems. Returns the violation, phrased for `subject`,
 * or undefined. The message never echoes the path, only a reserved device name.
 */
export function validatePortableRelativePath(
  path: string,
  subject: string,
): string | undefined {
  if (path.trim().length === 0) {
    return `${subject} must not be empty.`;
  }

  if (path.startsWith("/") || /^[A-Za-z]:/.test(path)) {
    return `${subject} must be relative.`;
  }

  if (path.includes("\\")) {
    return `${subject} must use POSIX separators.`;
  }

  const segments = path.split("/");

  if (segments.some((segment) => segment === "." || segment === "..")) {
    return `${subject} must not contain traversal segments.`;
  }

  if (CONTROL_CHARACTER.test(path)) {
    return `${subject} must not contain control characters.`;
  }

  if (WINDOWS_INVALID_CHARACTER.test(path)) {
    return `${subject} must not contain characters that are invalid on Windows (< > : " | ? *).`;
  }

  if (segments.some((segment) => segment.length === 0)) {
    return `${subject} must not contain empty segments.`;
  }

  if (segments.some((segment) => /[. ]$/.test(segment))) {
    return `${subject} must not contain a segment ending in '.' or a space.`;
  }

  const reserved = segments
    .map((segment) => segment.split(".")[0] as string)
    .find((base) => WINDOWS_RESERVED_DEVICE_NAME.test(base));

  if (reserved !== undefined) {
    return `${subject} must not contain the reserved Windows device name '${reserved}'.`;
  }

  return undefined;
}
