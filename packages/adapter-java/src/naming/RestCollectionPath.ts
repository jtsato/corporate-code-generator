import { toJavaPluralTypeName } from "./JavaPluralTypeName.js";

export function toRestCollectionPath(entityName: string, override?: string): string {
  const typeName = toJavaPluralTypeName(entityName, override);
  const kebab = typeName.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  return `/${kebab}`;
}
