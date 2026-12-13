import { describe, expect, it } from "vitest";

import { formatCliError } from "../src/CliErrorFormatter.js";

describe("formatCliError", () => {
  it("prints code and message for coded errors", () => {
    expect(formatCliError({ code: "X001", message: "boom" })).toEqual(["Error X001: boom"]);
  });

  it("appends issues, with and without codes, and skips malformed ones", () => {
    const error = Object.assign(new Error("summary"), {
      code: "X002",
      issues: [
        { code: "A1", message: "first" },
        { message: "second" },
        { code: "A3" },
        "not an object",
        null,
      ],
    });

    expect(formatCliError(error)).toEqual([
      "Error X002: summary",
      "  A1: first",
      "  second",
    ]);
  });

  it("prints plain errors without a code", () => {
    expect(formatCliError(new Error("plain"))).toEqual(["Error: plain"]);
  });

  it("prints issues of plain errors", () => {
    const error = Object.assign(new Error("plain"), { issues: [{ message: "detail" }] });

    expect(formatCliError(error)).toEqual(["Error: plain", "  detail"]);
  });

  it("ignores a non-array issues property", () => {
    const error = Object.assign(new Error("plain"), { issues: "nope" });

    expect(formatCliError(error)).toEqual(["Error: plain"]);
  });

  it("falls back for non-error values", () => {
    expect(formatCliError("text")).toEqual(["An unexpected error occurred."]);
    expect(formatCliError({ code: 5, message: "x" })).toEqual(["An unexpected error occurred."]);
  });
});
