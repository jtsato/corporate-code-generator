/**
 * Renders a user-supplied value for an error message: control characters are
 * escaped and long values are truncated, so a message cannot carry terminal
 * escape sequences or an unbounded amount of text.
 */
export function displayValue(value: string, maxLength = 48): string {
  const escaped = JSON.stringify(value).slice(1, -1);
  const text = escaped.length > maxLength ? `${escaped.slice(0, maxLength)}...` : escaped;

  return `'${text}'`;
}
