import { pluralize } from "@corporate-code-generator/core";
import { toJavaTypeName } from "./JavaTypeName.js";
export function toJavaPluralTypeName(value: string, override?: string): string { return toJavaTypeName(pluralize(value, override)); }
