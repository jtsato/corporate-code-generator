export interface JavaGatewayDependencyTemplateModel {
  readonly type: string;
  readonly parameterName: string;
}

export interface JavaSubResourceConfigurationTemplateModel {
  readonly beanMethodName: string;
  readonly useCaseType: string;
  readonly implementationType: string;
  readonly parentUseCaseType: string;
  readonly parentUseCaseParameterName: string;
  readonly childUseCaseType: string;
  readonly childUseCaseParameterName: string;
}

export interface JavaDomainConfigurationTemplateModel {
  readonly packageName: string;
  readonly imports: readonly string[];
  readonly className: string;
  readonly gatewayBeanMethodName: string;
  readonly gatewayType: string;
  readonly gatewayImplementationType: string;
  readonly repositoryType: string;
  readonly repositoryParameterName: string;
  readonly useCaseBeanMethodName: string;
  readonly useCaseType: string;
  readonly useCaseImplementationType: string;
  readonly gatewayParameterName: string;
  readonly byIdUseCaseBeanMethodName: string;
  readonly byIdUseCaseType: string;
  readonly byIdUseCaseImplementationType: string;
  readonly byFilterUseCaseBeanMethodName: string;
  readonly byFilterUseCaseType: string;
  readonly byFilterUseCaseImplementationType: string;
  readonly pageUseCaseBeanMethodName: string;
  readonly pageUseCaseType: string;
  readonly pageUseCaseImplementationType: string;
  readonly byFilterPageUseCaseBeanMethodName: string;
  readonly byFilterPageUseCaseType: string;
  readonly byFilterPageUseCaseImplementationType: string;
  readonly createUseCaseBeanMethodName: string;
  readonly createUseCaseType: string;
  readonly createUseCaseImplementationType: string;
  readonly updateUseCaseBeanMethodName: string;
  readonly updateUseCaseType: string;
  readonly updateUseCaseImplementationType: string;
  readonly patchUseCaseBeanMethodName: string;
  readonly patchUseCaseType: string;
  readonly patchUseCaseImplementationType: string;
  readonly deleteUseCaseBeanMethodName: string;
  readonly deleteUseCaseType: string;
  readonly deleteUseCaseImplementationType: string;
  readonly deletedByIdUseCaseBeanMethodName: string;
  readonly deletedByIdUseCaseType: string;
  readonly deletedByIdUseCaseImplementationType: string;
  readonly deletedByFilterPageUseCaseBeanMethodName: string;
  readonly deletedByFilterPageUseCaseType: string;
  readonly deletedByFilterPageUseCaseImplementationType: string;
  readonly restoreUseCaseBeanMethodName: string;
  readonly restoreUseCaseType: string;
  readonly restoreUseCaseImplementationType: string;
  readonly audited: boolean;
  /** Extra constructor arguments of a relationship-aware gateway provider (parent repositories, time provider). */
  readonly gatewayDependencies?: readonly JavaGatewayDependencyTemplateModel[];
  /** Sub-resource queries that list this entity's records under one of its parents. */
  readonly subResources?: readonly JavaSubResourceConfigurationTemplateModel[];
  readonly timeProviderType?: string;
  readonly timeProviderParameterName?: string;
}
