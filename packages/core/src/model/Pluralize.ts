const irregulars: Readonly<Record<string, string>> = {
  person: "people",
  child: "children",
  man: "men",
  woman: "women",
  mouse: "mice",
};

/**
 * Pluralize the final ASCII word of a semantic name. An explicit plural is
 * already complete and is returned unchanged. Technology-specific naming and
 * validation belong to adapters, not here.
 */
export function pluralize(name: string, explicitPlural?: string): string {
  if (explicitPlural !== undefined) return explicitPlural;
  const match = /([A-Z]+(?=[A-Z][a-z]|[^A-Za-z]|$)|[A-Z]?[a-z]+)$/.exec(name);
  if (match === null) return `${name}s`;
  const word = match[0];
  const lower = word.toLowerCase();
  let plural = Object.hasOwn(irregulars, lower) ? irregulars[lower]! : undefined;
  if (plural === undefined) {
    if (/[^aeiou]y$/.test(lower)) plural = `${lower.slice(0, -1)}ies`;
    else if (/(?:s|x|z|ch|sh)$/.test(lower)) plural = `${lower}es`;
    else plural = `${lower}s`;
  }
  if (word === word.toUpperCase()) plural = plural.toUpperCase();
  else if (word[0] === word[0]?.toUpperCase()) plural = plural[0]!.toUpperCase() + plural.slice(1);
  return name.slice(0, match.index) + plural;
}
