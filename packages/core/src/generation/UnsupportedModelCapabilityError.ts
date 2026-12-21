import type { ApplicationModel } from "../model/ApplicationModel.js";
import type { Module } from "../profiles/Module.js";
import type { Profile } from "../profiles/Profile.js";

/** Capability a profile declares to generate many-to-one relationships end to end. */
export const MANY_TO_ONE_RELATIONSHIPS_CAPABILITY = "relationships.many-to-one";

export class UnsupportedModelCapabilityError extends Error {
  public readonly code = "GEN001";
  public constructor(message: string) {
    super(message);
    this.name = "UnsupportedModelCapabilityError";
  }
}

export interface ModelCapabilityContext {
  readonly profile: Profile;
  readonly modules: readonly Module[];
}

/**
 * Fail closed unless the profile declares each capability the model needs and
 * every module that capability requires is part of the selection. The decision
 * uses only profile data, never a profile identifier.
 */
export function assertSupportedModelCapabilities(model: ApplicationModel, context: ModelCapabilityContext): void {
  const declaring = model.entities.find((entity) => (entity.relationships?.length ?? 0) > 0);
  if (declaring === undefined) return;

  const capability = context.profile.capabilities?.find((candidate) => candidate.id === MANY_TO_ONE_RELATIONSHIPS_CAPABILITY);
  if (capability === undefined) {
    throw new UnsupportedModelCapabilityError(`Entity '${declaring.name}' declares relationships, which profile '${context.profile.id}' does not support.`);
  }

  const selected = new Set(context.modules.map((module) => module.id));
  const missing = capability.modules.filter((moduleId) => !selected.has(moduleId));
  if (missing.length > 0) {
    throw new UnsupportedModelCapabilityError(`Entity '${declaring.name}' declares relationships, which profile '${context.profile.id}' does not support without modules: ${missing.join(", ")}.`);
  }
}
