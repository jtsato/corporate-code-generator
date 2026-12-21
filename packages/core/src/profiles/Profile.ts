import type { Module } from "./Module.js";
import type { ProfileOption } from "./ProfileOption.js";

export interface ProfileTechnology {
  readonly language: string;
  readonly languageVersion: string;
  readonly framework?: string;
}

export interface ProfileArchitecture {
  readonly style: string;
}

export interface ProfileTemplatePackReference {
  readonly id: string;
  readonly version: string;
}

/**
 * A semantic capability a profile provides, with the modules that must all be
 * selected for the capability to be complete. Generation of a model that needs
 * the capability fails closed when any of those modules is not selected.
 */
export interface ProfileCapability {
  readonly id: string;
  readonly modules: readonly string[];
}

export interface Profile {
  readonly id: string;
  readonly version: string;
  readonly technology: ProfileTechnology;
  readonly architecture: ProfileArchitecture;
  readonly modules: readonly Module[];
  readonly options: readonly ProfileOption[];
  readonly templatePack: ProfileTemplatePackReference;
  /** Absent in profiles that declare no optional model capabilities. */
  readonly capabilities?: readonly ProfileCapability[];
}
