/** Code-unit ordering, independent of locale so generated output stays deterministic. */
export function compareText(left: string, right: string): number {
  return Number(left > right) - Number(left < right);
}
