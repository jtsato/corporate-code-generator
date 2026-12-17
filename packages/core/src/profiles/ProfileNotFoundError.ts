import { displayValue } from "../validation/DisplayValue.js";

export class ProfileNotFoundError extends Error {
  public readonly code = "PROFILE001";

  public constructor(
    public readonly profileId: string,
  ) {
    super(`Profile ${displayValue(profileId)} was not found.`);

    this.name = "ProfileNotFoundError";
  }
}
