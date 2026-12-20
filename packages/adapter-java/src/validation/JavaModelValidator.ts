import { displayValue, type ApplicationModel } from "@corporate-code-generator/core";

import { toJavaPluralTypeName } from "../naming/JavaPluralTypeName.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { toJavaDatabaseTableName } from "../naming/JavaDatabaseTableName.js";
import { RESERVED_TABLE_NAMES } from "./SqlReservedNames.js";
import { planJavaRelationshipNames } from "./JavaRelationshipNamingPlan.js";
import { JAVA_RESERVED_WORDS } from "../naming/JavaReservedWords.js";
import {
  JavaModelValidationError,
  type JavaModelValidationIssue,
} from "./JavaModelValidationError.js";

const SEGMENT_PATTERN = /^[a-z][a-z0-9_]*$/;
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9]*(?:[._-][A-Za-z0-9]+)*$/;
/** Words a YAML 1.1 parser reads as a boolean or null when they appear unquoted. */
const YAML_SCALAR_WORDS: ReadonlySet<string> = new Set([
  "true", "false", "yes", "no", "on", "off", "null", "y", "n",
]);

export const MAX_NAMESPACE_LENGTH = 128;
export const MAX_NAME_LENGTH = 64;
export const MIN_NAMESPACE_SEGMENTS = 2;

/**
 * Rejects, with a coded error, an application name or namespace the Java Golden
 * Paths would write into package declarations, paths, POMs or YAML unsafely
 * (ADR-112). Runs first in every producer, so a rejected model produces no
 * file. Every issue is collected in order and thrown once.
 */
export class JavaModelValidator {
  public validate(application: ApplicationModel, persistence = false): void {
    const issues: JavaModelValidationIssue[] = [];

    this.validateNamespace(application.namespace, issues);
    this.validateName(application.name, issues);
    this.validatePluralNames(application, issues, persistence);
    if (persistence && application.schemaVersion === "1.1") {
      issues.push(...planJavaRelationshipNames(application).issues);
    }

    if (issues.length > 0) {
      throw new JavaModelValidationError(issues);
    }
  }

  private validatePluralNames(application: ApplicationModel, issues: JavaModelValidationIssue[], persistence: boolean): void {
    const seen = new Map<string, string>();
    application.entities.forEach((entity, index) => {
      const path = `entities[${index}].${entity.plural === undefined ? "name" : "plural"}`;
      try {
        const type = toJavaPluralTypeName(entity.name, entity.plural);
        const route = toRestCollectionPath(entity.name, entity.plural);
        const table = toJavaDatabaseTableName(entity.name, entity.plural);
        if (JAVA_RESERVED_WORDS.has(type) || (persistence && (table.length > 63 || (application.schemaVersion === "1.1" && RESERVED_TABLE_NAMES.has(table))))) {
          issues.push({ code: "JAVA008", message: `Invalid derived plural '${type}' or table '${table}'.`, path });
        }
        const names: readonly (readonly [string, string])[] = [["type", type.toLowerCase()], ["route", route], ...(persistence ? [["table", table] as const] : [])];
        for (const [scope, value] of names) {
          const key = `${scope}:${value}`;
          const previous = seen.get(key);
          if (previous !== undefined) issues.push({ code: "JAVA009", message: `Derived ${scope} '${value}' conflicts with entity '${previous}'.`, path });
          else seen.set(key, entity.name);
        }
      } catch {
        issues.push({ code: "JAVA008", message: `Invalid plural for entity '${entity.name}'.`, path });
      }
    });
  }

  private validateNamespace(
    namespace: string | undefined,
    issues: JavaModelValidationIssue[],
  ): void {
    const path = "application.namespace";

    if (namespace === undefined) {
      issues.push({
        code: "JAVA001",
        message: "The Java Golden Paths require 'application.namespace'; it is the root package of every generated class.",
        path,
      });

      return;
    }

    if (namespace.length > MAX_NAMESPACE_LENGTH) {
      issues.push({
        code: "JAVA007",
        message: `Namespace ${displayValue(namespace)} is ${namespace.length} characters long; it must have at most ${MAX_NAMESPACE_LENGTH}.`,
        path,
      });
    }

    const segments = namespace.split(".");

    for (const segment of segments) {
      if (!SEGMENT_PATTERN.test(segment)) {
        issues.push({
          code: "JAVA002",
          message: `Namespace segment ${displayValue(segment)} of ${displayValue(namespace)} is not a valid package segment; a segment must start with a lowercase ASCII letter and contain only lowercase ASCII letters, digits and underscores.`,
          path,
        });
      } else if (JAVA_RESERVED_WORDS.has(segment)) {
        issues.push({
          code: "JAVA004",
          message: `Namespace segment '${segment}' of ${displayValue(namespace)} is a Java keyword or literal and cannot be a package name.`,
          path,
        });
      }
    }

    if (segments.length < MIN_NAMESPACE_SEGMENTS) {
      issues.push({
        code: "JAVA003",
        message: `Namespace ${displayValue(namespace)} must contain at least ${MIN_NAMESPACE_SEGMENTS} segments; the Maven groupId is the namespace without its last segment.`,
        path,
      });
    }
  }

  private validateName(name: string, issues: JavaModelValidationIssue[]): void {
    const path = "application.name";

    if (name.length > MAX_NAME_LENGTH) {
      issues.push({
        code: "JAVA007",
        message: `Application name ${displayValue(name)} is ${name.length} characters long; it must have at most ${MAX_NAME_LENGTH}.`,
        path,
      });
    }

    if (!NAME_PATTERN.test(name)) {
      issues.push({
        code: "JAVA005",
        message: `Application name ${displayValue(name)} cannot be the Maven artifactId and the application class name; it must start with an ASCII letter and contain only ASCII letters and digits, optionally separated by a single '.', '-' or '_'.`,
        path,
      });
    } else if (YAML_SCALAR_WORDS.has(name.toLowerCase())) {
      issues.push({
        code: "JAVA006",
        message: `Application name '${name}' is read as a boolean or null when the generated YAML is parsed; choose another name.`,
        path,
      });
    }
  }
}

/** The check every producer runs before it reads the application. */
export function validateJavaApplication(application: ApplicationModel, persistence = false): void {
  new JavaModelValidator().validate(application, persistence);
}
