export interface GithubActionsDotNetCiTemplateModel {
  readonly checkoutActionRef: string;
  readonly setupDotnetActionRef: string;
  readonly globalJsonFile: string;
  readonly solutionFile: string;
  readonly restoreCommand: string;
  readonly buildCommand: string;
  readonly testCommand: string;
  readonly containerBuildCommand: string;
  readonly containerRunCommand: string;
  readonly containerName: string;
  readonly containerPort: number;
  readonly readinessUrl: string;
  readonly pollAttempts: number;
  readonly pollDelaySeconds: number;
  readonly environment: readonly { readonly name: string; readonly value: string }[];
  /** The PostgreSQL server of the race tests. Empty without relationships in a database. */
  readonly raceDatabases?: readonly {
    readonly image: string;
    readonly username: string;
    readonly password: string;
    readonly port: number;
    readonly healthcheckCommand: string;
    readonly connectionVariable: string;
    readonly connection: string;
  }[];
  readonly composeUpCommand?: string;
  readonly composeDownCommand?: string;
}
