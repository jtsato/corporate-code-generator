import type { GenerationRequest } from "@corporate-code-generator/core";

export const PERSISTENCE_OPTION_ID = "persistence";

export type PersistenceOption = "memory" | "efcore";

/** The variable that names the PostgreSQL server of the generated race tests (ADR-135). */
export const RACE_TEST_CONNECTION_VARIABLE = "POSTGRES_TEST_CONNECTION";

/** Reads the profile-resolved option; producers must never invent a fallback. */
export function persistenceOf(request: GenerationRequest): PersistenceOption {
  const value = request.options.get(PERSISTENCE_OPTION_ID);

  if (value === "memory" || value === "efcore") return value;

  throw new Error(
    `dotnet generation requires a resolved '${PERSISTENCE_OPTION_ID}' option; received '${String(value)}'.`,
  );
}
