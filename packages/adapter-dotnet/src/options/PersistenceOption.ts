import type { GenerationRequest } from "@corporate-code-generator/core";

export const PERSISTENCE_OPTION_ID = "persistence";

export type PersistenceOption = "memory" | "efcore";

/**
 * Whether the generated providers check relationships (ADR-135). `efcore` does
 * not until its row locks exist: checks without them would pass every generated
 * test and still lose the race against a concurrent deletion.
 */
export function enforcesRelationships(persistence: PersistenceOption): boolean {
  return persistence === "memory";
}

/** Reads the profile-resolved option; producers must never invent a fallback. */
export function persistenceOf(request: GenerationRequest): PersistenceOption {
  const value = request.options.get(PERSISTENCE_OPTION_ID);

  if (value === "memory" || value === "efcore") return value;

  throw new Error(
    `dotnet generation requires a resolved '${PERSISTENCE_OPTION_ID}' option; received '${String(value)}'.`,
  );
}
