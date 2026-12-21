export interface JavaRepositoryMethodParameterTemplateModel {
  readonly type: string;
  readonly name: string;
  /** Named query parameter bound with `@Param`. */
  readonly queryParameter?: string;
}

/** A repository method with the Spring Data annotations it needs; every part is decided before rendering. */
export interface JavaRepositoryMethodTemplateModel {
  readonly override: boolean;
  readonly entityGraphAttributePaths?: readonly string[];
  readonly lockMode?: string;
  readonly query?: string;
  readonly returnType: string;
  readonly name: string;
  readonly parameters: readonly JavaRepositoryMethodParameterTemplateModel[];
}

export interface JavaSpringDataRepositoryTemplateModel {
  readonly packageName: string;
  readonly imports: readonly string[];
  readonly interfaceName: string;
  readonly entityType: string;
  readonly identifierType: string;
  readonly baseRepositoryType: string;
  readonly additionalInterfaces: readonly string[];
  /** Absent for entities that take no part in a relationship. */
  readonly methods?: readonly JavaRepositoryMethodTemplateModel[];
}
