import type { ApplicationModel } from "../model/ApplicationModel.js";

export class UnsupportedModelCapabilityError extends Error {
  public readonly code = "GEN001";
  public constructor(message: string) {
    super(message);
    this.name = "UnsupportedModelCapabilityError";
  }
}

/** Fail closed until producers implement these semantic capabilities. */
export function assertSupportedModelCapabilities(model: ApplicationModel): void {
  for (const entity of model.entities) {
    if (entity.plural !== undefined) {
      throw new UnsupportedModelCapabilityError(`Entity '${entity.name}' declares plural, which generation does not support.`);
    }
    if ((entity.relationships?.length ?? 0) > 0) {
      throw new UnsupportedModelCapabilityError(`Entity '${entity.name}' declares relationships, which generation does not support.`);
    }
  }
}
