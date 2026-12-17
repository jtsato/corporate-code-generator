import { join } from "node:path";

import { isSafeResourceId } from "../paths/SafeResourceId.js";
import type { FileSystemReader } from "../io/FileSystemReader.js";
import {
  ProfileIdentifierMismatchError,
} from "./ProfileIdentifierMismatchError.js";
import {
  ProfileLoader,
} from "./ProfileLoader.js";
import {
  ProfileNotFoundError,
} from "./ProfileNotFoundError.js";
import type { Profile } from "./Profile.js";

export class ProfileResolver {
  public constructor(
    private readonly profilesDirectory: string,
    private readonly reader: FileSystemReader,
    private readonly profileLoader: ProfileLoader = new ProfileLoader(reader),
  ) {}

  public async resolve(profileId: string): Promise<Profile> {
    if (!isSafeResourceId(profileId)) {
      throw new ProfileNotFoundError(profileId);
    }

    const profilePath = join(
      this.profilesDirectory,
      profileId,
      "profile.yaml",
    );

    if (!(await this.reader.exists(profilePath))) {
      throw new ProfileNotFoundError(profileId);
    }

    const profile = await this.profileLoader.load(profilePath);

    if (profile.id !== profileId) {
      throw new ProfileIdentifierMismatchError(profileId, profile.id);
    }

    return profile;
  }
}
