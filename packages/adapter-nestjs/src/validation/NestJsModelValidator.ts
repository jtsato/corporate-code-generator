import { displayValue, pluralize, type ApplicationModel } from "@corporate-code-generator/core";

import { POSTGRES_RESERVED_TABLE_NAMES } from "./PostgresReservedNames.js";
import { toPluralKebabCaseName, toTypeScriptTypeName } from "../naming/TypeScriptNames.js";

import {
  NestJsModelValidationError,
  type NestJsModelValidationIssue,
} from "./NestJsModelValidationError.js";

const NAME_PATTERN = /^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/;
/** Words a YAML 1.1 parser reads as a boolean or null when they appear unquoted. */
const YAML_SCALAR_WORDS: ReadonlySet<string> = new Set([
  "true", "false", "yes", "no", "on", "off", "null", "y", "n",
]);

/** The PostgreSQL identifier limit; the name is also the generated database name and user. */
export const MAX_NAME_LENGTH = 63;

/**
 * Rejects, with a coded error, an application name the NestJS Golden Path
 * would write unsafely into package.json, the Dockerfile, Compose, the CI
 * workflow or TypeScript strings (ADR-112). `application.namespace` is not
 * read by this profile and is not validated. Every issue is collected and
 * thrown once.
 */
export class NestJsModelValidator {
  public validate(application: ApplicationModel): void {
    const issues: NestJsModelValidationIssue[] = [];
    const name = application.name;
    const path = "application.name";

    if (name.length > MAX_NAME_LENGTH) {
      issues.push({
        code: "NESTJS003",
        message: `Application name ${displayValue(name)} is ${name.length} characters long; it must have at most ${MAX_NAME_LENGTH}.`,
        path,
      });
    }

    if (!NAME_PATTERN.test(name)) {
      issues.push({
        code: "NESTJS001",
        message: `Application name ${displayValue(name)} cannot be the npm package, Docker image and database name; it must start with a lowercase ASCII letter and contain only lowercase ASCII letters and digits, optionally separated by a single '-' or '_' (no scope, no '.').`,
        path,
      });
    } else if (YAML_SCALAR_WORDS.has(name)) {
      issues.push({
        code: "NESTJS002",
        message: `Application name '${name}' is read as a boolean or null when the generated YAML is parsed; choose another name.`,
        path,
      });
    }

    const seen = new Map<string, string>();
    application.entities.forEach((entity, index) => {
      const location = `entities[${index}].${entity.plural === undefined ? "name" : "plural"}`;
      try {
        const plural = toPluralKebabCaseName(entity.name, entity.plural);
        const type = toTypeScriptTypeName(pluralize(entity.name, entity.plural));
        const table = plural.replaceAll("-", "_");
        if (table.length > 63 || (application.schemaVersion === "1.1" && POSTGRES_RESERVED_TABLE_NAMES.has(table))) issues.push({ code: "NESTJS004", message: `Derived table '${table}' is reserved or exceeds 63 characters.`, path: location });
        for (const [scope, value] of [["route", plural], ["table", table], ["type", type.toLowerCase()]] as const) {
          const key = `${scope}:${value}`;
          const previous = seen.get(key);
          if (previous !== undefined) issues.push({ code: "NESTJS005", message: `Derived ${scope} '${value}' conflicts with entity '${previous}'.`, path: location });
          else seen.set(key, entity.name);
        }
      } catch {
        issues.push({ code: "NESTJS004", message: `Invalid plural for entity '${entity.name}'.`, path: location });
      }
    });

    if (issues.length > 0) {
      throw new NestJsModelValidationError(issues);
    }
  }
}
