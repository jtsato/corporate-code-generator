import type { ApplicationModelDocument } from "../model/document/ApplicationModelDocument.js";
import { SemanticValidationError, type SemanticValidationIssue } from "../validation/SemanticValidationError.js";

/** Validate names and the relationship graph before resolving any target. */
export function validateRelationships(document: ApplicationModelDocument): void {
  const issues: SemanticValidationIssue[] = [];
  const entities = new Map<string, number[]>();
  document.entities.forEach((entity, index) => {
    const indexes = entities.get(entity.name) ?? [];
    indexes.push(index);
    entities.set(entity.name, indexes);
  });
  const edges: { target: number; path: string }[][] = document.entities.map(() => []);
  document.entities.forEach((entity, index) => {
    const names = new Set(entity.attributes.map((attribute) => attribute.name));
    entity.relationships?.forEach((relationship, relationshipIndex) => {
      const path = `entities[${index}].relationships[${relationshipIndex}]`;
      const issue = (code: string, message: string, property: string) => issues.push({ code, message, path: `${path}.${property}` });
      if (names.has(relationship.name)) issue("MODEL010", `Relationship name '${relationship.name}' conflicts with another member.`, "name");
      names.add(relationship.name);
      if (relationship.cardinality !== "many-to-one") issue("MODEL011", `Unsupported cardinality '${relationship.cardinality}'.`, "cardinality");
      if (relationship.onDelete !== undefined && relationship.onDelete !== "restrict") issue("MODEL012", `Unsupported onDelete '${relationship.onDelete}'.`, "onDelete");
      const targets = entities.get(relationship.target);
      if (targets === undefined || targets.length !== 1) {
        issue("MODEL013", `Relationship target '${relationship.target}' is unknown or ambiguous.`, "target");
      } else if (targets[0] === index) {
        issue("MODEL014", "Self-referencing relationships are not supported.", "target");
      } else {
        edges[index]!.push({ target: targets[0]!, path: `${path}.target` });
      }
    });
  });
  // Report each edge that closes a DFS back edge, in declaration order.
  const state = document.entities.map(() => 0);
  const visit = (index: number): void => {
    state[index] = 1;
    for (const edge of edges[index]!) {
      if (state[edge.target] === 1) {
        issues.push({ code: "MODEL015", message: "Relationship cycle is not supported.", path: edge.path });
      } else if (state[edge.target] === 0) visit(edge.target);
    }
    state[index] = 2;
  };
  document.entities.forEach((_entity, index) => { if (state[index] === 0) visit(index); });
  if (issues.length > 0) throw new SemanticValidationError(issues);
}
