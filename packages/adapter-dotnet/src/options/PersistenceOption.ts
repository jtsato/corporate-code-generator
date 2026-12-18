import type { GenerationRequest } from "@corporate-code-generator/core";

export const PERSISTENCE_OPTION_ID = "persistence";

export type PersistenceOption = "memory" | "efcore";

/** Reads the profile-resolved option; producers must never invent a fallback. */
export function persistenceOf(request: GenerationRequest): PersistenceOption {
  const value = request.options.get(PERSISTENCE_OPTION_ID);

  if (value === "memory" || value === "efcore") return value;

  throw new Error(
    `dotnet generation requires a resolved '${PERSISTENCE_OPTION_ID}' option; received '${String(value)}'.`,
  );
}
