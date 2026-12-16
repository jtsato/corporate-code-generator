import type {
  DotNetSolutionFolderTemplateModel,
  DotNetSolutionTemplateModel,
} from "../model/DotNetTemplateModels.js";

/**
 * The solution lists exactly the projects of the selected modules, so a module
 * the user did not select never appears in a solution that could not build it.
 * `build` owns solution-level files only.
 */
export const PROJECTS_BY_MODULE: Readonly<Record<string, readonly string[]>> = {
  build: [],
  bootstrap: [
    "src/main/Bootstrap/Bootstrap.csproj",
    "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj",
  ],
  core: ["src/main/Core/Core.csproj", "src/test/UnitTest.Core/UnitTest.Core.csproj"],
  "infra-persistence": [
    "src/main/Infra.Persistence/Infra.Persistence.csproj",
    "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
  ],
  "web-api": [
    "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
    "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
  ],
};

function ordinal(left: string, right: string): number {
  if (left < right) return -1;

  return left > right ? 1 : 0;
}

export class DotNetSolutionTransformer {
  public constructor(
    private readonly projectsByModule: Readonly<Record<string, readonly string[]>> = PROJECTS_BY_MODULE,
  ) {}

  public transform(moduleIds: readonly string[]): DotNetSolutionTemplateModel {
    const projectsByFolder = new Map<string, Set<string>>();

    for (const project of this.projectsOf(moduleIds)) {
      const segments = project.split("/");
      // A project file sits in its own directory; the solution folder is the one above.
      const folderSegments = segments.slice(0, -2);

      folderSegments.forEach((_, index) => {
        const name = `/${folderSegments.slice(0, index + 1).join("/")}/`;

        if (!projectsByFolder.has(name)) projectsByFolder.set(name, new Set());
      });

      projectsByFolder.get(`/${folderSegments.join("/")}/`)?.add(project);
    }

    const folders: DotNetSolutionFolderTemplateModel[] = [...projectsByFolder.entries()]
      .map(([name, projects]) => ({ name, projects: [...projects].sort(ordinal) }))
      .sort((left, right) => ordinal(left.name, right.name));

    return { folders };
  }

  private projectsOf(moduleIds: readonly string[]): readonly string[] {
    return moduleIds.flatMap((moduleId) => {
      const projects = this.projectsByModule[moduleId];

      if (projects === undefined) {
        throw new Error(`Module '${moduleId}' has no solution projects declared by the .NET adapter.`);
      }

      return projects;
    });
  }
}
