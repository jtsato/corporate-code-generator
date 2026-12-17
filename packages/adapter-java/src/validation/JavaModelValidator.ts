import { displayValue, type ApplicationModel } from "@corporate-code-generator/core";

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
  public validate(application: ApplicationModel): void {
    const issues: JavaModelValidationIssue[] = [];

    this.validateNamespace(application.namespace, issues);
    this.validateName(application.name, issues);

    if (issues.length > 0) {
      throw new JavaModelValidationError(issues);
    }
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
export function validateJavaApplication(application: ApplicationModel): void {
  new JavaModelValidator().validate(application);
}
