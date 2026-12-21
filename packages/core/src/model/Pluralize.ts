const irregulars: Readonly<Record<string, string>> = {
  person: "people",
  child: "children",
  man: "men",
  woman: "women",
  mouse: "mice",
};

/** Start index of the final ASCII word: a trailing capitalised or lowercase run, or a trailing all-uppercase run. */
function finalWordStart(name: string): number | undefined {
  const isUpper = (index: number) => name[index]! >= "A" && name[index]! <= "Z";
  const isLower = (index: number) => name[index]! >= "a" && name[index]! <= "z";
  let start = name.length;
  if (start > 0 && isLower(start - 1)) {
    while (start > 0 && isLower(start - 1)) start--;
    return start > 0 && isUpper(start - 1) ? start - 1 : start;
  }
  if (start === 0 || !isUpper(start - 1)) return undefined;
  while (start > 0 && isUpper(start - 1)) start--;
  return start;
}

/**
 * Pluralize the final ASCII word of a semantic name. An explicit plural is
 * already complete and is returned unchanged. Technology-specific naming and
 * validation belong to adapters, not here.
 */
export function pluralize(name: string, explicitPlural?: string): string {
  if (explicitPlural !== undefined) return explicitPlural;
  const start = finalWordStart(name);
  if (start === undefined) return `${name}s`;
  const word = name.slice(start);
  const lower = word.toLowerCase();
  let plural = Object.hasOwn(irregulars, lower) ? irregulars[lower]! : undefined;
  if (plural === undefined) {
    if (/[^aeiou]y$/.test(lower)) plural = `${lower.slice(0, -1)}ies`;
    else if (/(?:s|x|z|ch|sh)$/.test(lower)) plural = `${lower}es`;
    else plural = `${lower}s`;
  }
  if (word === word.toUpperCase()) plural = plural.toUpperCase();
  else if (/^[A-Z]/.test(word)) plural = plural[0]!.toUpperCase() + plural.slice(1);
  return name.slice(0, start) + plural;
}
