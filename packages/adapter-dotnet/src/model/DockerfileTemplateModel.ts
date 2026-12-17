export interface DockerfileProjectCopyTemplateModel {
  readonly source: string;
  readonly destination: string;
}

export interface DockerfileTemplateModel {
  readonly builderImage: string;
  readonly runtimeImage: string;
  readonly buildWorkingDirectory: string;
  readonly runtimeWorkingDirectory: string;
  readonly applicationSourceDirectory: string;
  readonly applicationDestinationDirectory: string;
  readonly buildFileCopies: readonly string[];
  readonly projectCopies: readonly DockerfileProjectCopyTemplateModel[];
  readonly restoreProject: string;
  readonly restoreCommand: string;
  readonly publishProject: string;
  readonly publishCommand: string;
  readonly publishOutputPath: string;
  readonly runtimePublishPath: string;
  readonly runtimeUserName: string;
  readonly runtimeUserId: number;
  readonly runtimeGroupName: string;
  readonly runtimeGroupId: number;
  readonly runtimeUserSetupCommand: string;
  readonly serverPort: number;
  readonly healthcheckInterval: string;
  readonly healthcheckTimeout: string;
  readonly healthcheckStartPeriod: string;
  readonly healthcheckRetries: number;
  readonly healthcheckUrl: string;
  readonly healthcheckCommand: string;
  readonly entrypointCommand: string;
  readonly entrypointAssembly: string;
}
