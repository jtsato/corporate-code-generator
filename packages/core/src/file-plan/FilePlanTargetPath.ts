import { validatePortableRelativePath } from "../paths/PortableRelativePath.js";

export function validateFilePlanTargetPath(
  targetPath: string,
): string | undefined {
  return validatePortableRelativePath(targetPath, "File operation target path");
}
