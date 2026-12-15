export interface DotNetPropertyTemplateModel {
  readonly name: string;
  /** Full C# type, including the `?` of an optional attribute. */
  readonly type: string;
  readonly required: boolean;
  /** `public required` or `public`; templates print it without deciding anything. */
  readonly modifiers: string;
}

export interface DotNetEntityTemplateModel {
  readonly name: string;
  readonly typeName: string;
  readonly featureName: string;
  readonly namespace: string;
  readonly properties: readonly DotNetPropertyTemplateModel[];
}

export interface DotNetApplicationTemplateModel {
  readonly rootNamespace: string;
  readonly entities: readonly DotNetEntityTemplateModel[];
}

export interface DotNetSolutionFolderTemplateModel {
  /** Solution folder path with leading and trailing slash, for example `/src/main/`. */
  readonly name: string;
  readonly projects: readonly string[];
}

export interface DotNetSolutionTemplateModel {
  readonly folders: readonly DotNetSolutionFolderTemplateModel[];
}
