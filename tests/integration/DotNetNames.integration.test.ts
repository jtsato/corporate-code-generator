import { describe, expect, it } from "vitest";
import {
  acceptsNames,
  generateNames,
  IDENTIFIER,
  type DotNetPersistence,
  type NamedEntity,
  type NameModel,
} from "../support/DotNetNames.js";

const SUBJECT = "Zzz";
const ROOT = "Io.Names";
const PERSISTENCES: readonly DotNetPersistence[] = ["memory", "efcore"];

/** The position of the subject among other entities, as each entity with its parents. */
const TOPOLOGIES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  alone: { [SUBJECT]: [], Order: [] },
  child: { [SUBJECT]: ["Order"], Order: [] },
  parent: { [SUBJECT]: [], Order: [SUBJECT] },
  sibling: { [SUBJECT]: [], Order: [], Line: [SUBJECT, "Order"] },
  grandchild: { [SUBJECT]: ["Line"], Line: ["Order"], Order: [] },
};

function modelOf(topology: string, name: string, audited: readonly string[]): NameModel {
  const rename = (entity: string): string => (entity === SUBJECT ? name : entity);

  return {
    namespace: ROOT,
    entities: Object.entries(TOPOLOGIES[topology] as object).map(([entity, parents]): NamedEntity => ({
      name: rename(entity),
      audited: audited.includes(entity),
      attributes: [IDENTIFIER, { name: "title", type: "string", required: true, unique: true }, { name: "price", type: "decimal" }],
      parents: (parents as readonly string[]).map(rename),
    })),
  };
}

interface Source {
  readonly namespace: string;
  readonly usings: readonly string[];
  /** The code without comments, strings, `using` directives and the namespace line. */
  readonly body: string;
}

function sourceOf(content: string): Source {
  const code = content
    .replace(/"""[\s\S]*?"""|\$?@?"(?:\\.|[^"\\])*"/g, '""')
    .replace(/\/\/.*$/gm, "");

  return {
    namespace: /^namespace ([\w.]+);/m.exec(code)?.[1] ?? "",
    usings: [...code.matchAll(/\busing ([\w.]+);/g)].map((match) => match[1] as string),
    body: code.replace(/\busing [\w.]+;/g, "").replace(/^namespace .*$/m, ""),
  };
}

const MODIFIERS = "(?:(?:public|private|internal|sealed|static|abstract|readonly) )*";
const TYPE = "(?:class|record|interface|enum|struct) (?:struct )?([A-Z]\\w*)";
const TOP_LEVEL_TYPE = new RegExp(`^${MODIFIERS}${TYPE}`, "gm");
const NESTED_TYPE = new RegExp(`^ +${MODIFIERS}${TYPE}`, "gm");

function namesIn(text: string, pattern: RegExp): readonly string[] {
  return [...text.matchAll(pattern)].map((match) => match[1] as string);
}

/** The namespace and each one that encloses it. */
function enclosing(namespace: string): readonly string[] {
  const segments = namespace.split(".");

  return segments.map((_, index) => segments.slice(0, index + 1).join("."));
}

interface Visible {
  /** The generated types and namespaces that some file sees next to the subject's simple name. */
  readonly names: ReadonlySet<string>;
  readonly frameworkNamespaces: ReadonlySet<string>;
}

/**
 * C# finds a simple name in the types nested in the class, then in each enclosing
 * namespace, then in the imported ones. A generated name found there is one that
 * the subject could not be called without hiding it, being hidden or being ambiguous.
 */
function visibleNextToSubject(files: ReadonlyMap<string, string>): Visible {
  const sources = [...files].filter(([path]) => path.endsWith(".cs")).map(([, content]) => sourceOf(content));
  const types = new Map<string, Set<string>>();
  /** The last segment of each namespace, by the namespace that encloses it; a `using` does not import these. */
  const children = new Map<string, Set<string>>();
  const add = (names: Map<string, Set<string>>, namespace: string, name: string): void => {
    names.set(namespace, (names.get(namespace) ?? new Set()).add(name));
  };

  for (const { namespace, body } of sources) {
    for (const name of namesIn(body, TOP_LEVEL_TYPE)) add(types, namespace, name);
    namespace.split(".").slice(1).forEach((child, index) => { add(children, enclosing(namespace)[index] as string, child); });
  }

  const names = new Set<string>();
  const frameworkNamespaces = new Set<string>();

  for (const { namespace, usings, body } of sources) {
    if (!new RegExp(`(?<![\\w.])${SUBJECT}(?!\\w)`).test(body)) continue;

    for (const name of namesIn(body, NESTED_TYPE)) names.add(name);
    for (const seen of [...enclosing(namespace), ...usings]) for (const name of types.get(seen) ?? []) names.add(name);
    for (const seen of enclosing(namespace)) for (const name of children.get(seen) ?? []) names.add(name);
    for (const imported of usings) if (!imported.startsWith(`${ROOT}.`)) frameworkNamespaces.add(imported);
  }

  return { names, frameworkNamespaces };
}

/**
 * The gate of ADR-136 for the name of an entity. It reads the generated text, so
 * it needs no SDK and no list of names: a template that makes a file see one more
 * generated type next to the entity fails here until the validator rejects it.
 */
describe(".NET entity names", () => {
  it.each(Object.keys(TOPOLOGIES))("rejects every generated name that a file sees next to an entity: %s", async (topology) => {
    const gaps = new Set<string>();

    for (const audited of [[], [SUBJECT], ["Order", "Line"]]) {
      expect(acceptsNames(modelOf(topology, SUBJECT, audited))).toBe(true);

      for (const persistence of PERSISTENCES) {
        const { names } = visibleNextToSubject(await generateNames(modelOf(topology, SUBJECT, audited), persistence));

        for (const name of names) {
          // A generated name built from the subject changes with it.
          if (!name.includes(SUBJECT) && !(name in (TOPOLOGIES[topology] as object)) && acceptsNames(modelOf(topology, name, audited))) {
            gaps.add(`${name} (${persistence}, audited: ${audited.join(", ") || "none"})`);
          }
        }
      }
    }

    expect([...gaps]).toEqual([]);
  });

  it("finds the types, the nested types and the namespaces that are known to conflict", async () => {
    const { names } = visibleNextToSubject(await generateNames(modelOf("child", SUBJECT, [SUBJECT]), "efcore"));

    expect(["OrderTombstone", "CreateOrderProvider", "IClock", "FixedClock", "Database", "EfCoreTestDatabase", "Orders"].filter((name) => !names.has(name)))
      .toEqual([]);
    expect(names.has("OrderMapper")).toBe(false);
  });

  it("imports only reviewed framework namespaces next to an entity", async () => {
    const imported = new Set<string>();

    for (const topology of Object.keys(TOPOLOGIES)) {
      for (const persistence of PERSISTENCES) {
        const files = await generateNames(modelOf(topology, SUBJECT, [SUBJECT]), persistence);

        for (const namespace of visibleNextToSubject(files).frameworkNamespaces) imported.add(namespace);
      }
    }

    // A new one needs the manual audit of docs/project/QUALITY-GATES.md: its types may be entity names.
    expect([...imported].sort()).toEqual(["Microsoft.EntityFrameworkCore", "Microsoft.Extensions.DependencyInjection", "Xunit"]);
  });
});
