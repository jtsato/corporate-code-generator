/** Normalizes an application name for use as a Docker image repository name. */
export function normalizeDockerImageName(value: string): string {
  let normalized = "";
  let separatorPending = false;

  for (const character of value.toLowerCase()) {
    const code = character.codePointAt(0) as number;
    const alphanumeric = (code >= 97 && code <= 122) || (code >= 48 && code <= 57);

    if (!alphanumeric) {
      separatorPending = normalized.length > 0;
      continue;
    }

    if (separatorPending) {
      normalized += "-";
      separatorPending = false;
    }

    normalized += character;
  }

  return normalized;
}
