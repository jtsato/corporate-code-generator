import { describe, expect, it } from "vitest";

import { orderUsings } from "../src/naming/Usings.js";

describe("orderUsings", () => {
  it("puts System namespaces first and every other namespace after them, each group ordinally", () => {
    expect(orderUsings([
      "Xunit",
      "Microsoft.AspNetCore.Builder",
      "System.Text.Json",
      "Io.Github.Walletservice.Bootstrap",
      "System",
      "Microsoft.AspNetCore.Mvc.Testing",
    ])).toEqual([
      "System",
      "System.Text.Json",
      "Io.Github.Walletservice.Bootstrap",
      "Microsoft.AspNetCore.Builder",
      "Microsoft.AspNetCore.Mvc.Testing",
      "Xunit",
    ]);
  });

  it("sorts ordinally, so an upper-case letter precedes a lower-case one", () => {
    expect(orderUsings(["b.Z", "a.z", "a.Z"])).toEqual(["a.Z", "a.z", "b.Z"]);
  });

  it("removes duplicates", () => {
    expect(orderUsings(["Xunit", "System", "Xunit", "System"])).toEqual(["System", "Xunit"]);
  });

  it("does not treat a namespace that merely starts with System as a System namespace", () => {
    expect(orderUsings(["Systematic", "Alpha", "System.IO"])).toEqual(["System.IO", "Alpha", "Systematic"]);
  });

  it("does not change its input", () => {
    const input = ["b", "a"];

    orderUsings(input);

    expect(input).toEqual(["b", "a"]);
  });
});
