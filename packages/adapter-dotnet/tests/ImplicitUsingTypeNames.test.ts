import { describe, expect, it } from "vitest";

import { IMPLICIT_USING_TYPE_NAMES } from "../src/naming/ImplicitUsingTypeNames.js";

const IMPLICIT_NAMESPACES = new Set([
  "System",
  "System.Collections.Generic",
  "System.IO",
  "System.Linq",
  "System.Net.Http",
  "System.Threading",
  "System.Threading.Tasks",
]);

describe("IMPLICIT_USING_TYPE_NAMES", () => {
  it("holds the 404 types derived from the reference pack", () => {
    expect(IMPLICIT_USING_TYPE_NAMES.size).toBe(404);
  });

  it("only names the seven implicitly imported namespaces", () => {
    for (const [name, namespace] of IMPLICIT_USING_TYPE_NAMES) {
      expect(IMPLICIT_NAMESPACES.has(namespace), `${name} -> ${namespace}`).toBe(true);
    }
  });

  it("is sorted ordinally by name", () => {
    const names = [...IMPLICIT_USING_TYPE_NAMES.keys()];

    expect(names).toEqual([...names].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)));
  });

  it.each([
    ["Task", "System.Threading.Tasks"],
    ["File", "System.IO"],
    ["Path", "System.IO"],
    ["Directory", "System.IO"],
    ["Lock", "System.Threading"],
    ["Thread", "System.Threading"],
    ["Timer", "System.Threading"],
    ["Guid", "System"],
    ["DateOnly", "System"],
    ["DateTimeOffset", "System"],
    ["Version", "System"],
    ["Index", "System"],
    ["Range", "System"],
    ["Environment", "System"],
    ["Type", "System"],
    ["HttpClient", "System.Net.Http"],
    ["Enumerable", "System.Linq"],
  ])("maps %s to %s", (name, namespace) => {
    expect(IMPLICIT_USING_TYPE_NAMES.get(name)).toBe(namespace);
  });

  it("does not list a name the SDK does not import", () => {
    expect(IMPLICIT_USING_TYPE_NAMES.get("Wallet")).toBeUndefined();
  });
});
