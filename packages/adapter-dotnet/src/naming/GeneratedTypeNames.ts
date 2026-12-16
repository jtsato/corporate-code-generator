import { toFeatureName } from "./CSharpNames.js";

/** The names of the types the .NET Golden Path generates for one entity. */
export interface EntityTypeNames {
  readonly createCommand: string;
  readonly createCommandValidator: string;
  readonly getByIdQuery: string;
  readonly getByIdQueryValidator: string;
  readonly getPageQuery: string;
  readonly getPageQueryValidator: string;
  readonly createGateway: string;
  readonly getByIdGateway: string;
  readonly getPageGateway: string;
  readonly createUseCaseInterface: string;
  readonly createUseCase: string;
  readonly getByIdUseCaseInterface: string;
  readonly getByIdUseCase: string;
  readonly getPageUseCaseInterface: string;
  readonly getPageUseCase: string;
  readonly persistenceEntity: string;
  readonly mapper: string;
  readonly repository: string;
  readonly createProvider: string;
  readonly getByIdProvider: string;
  readonly getPageProvider: string;
  readonly createRequest: string;
  readonly response: string;
  readonly pageResponse: string;
  readonly presenter: string;
  readonly endpoints: string;
}

/** A type an entity generates, with the namespace that declares it, relative to the root namespace. */
export interface GeneratedTypeName {
  readonly name: string;
  readonly location: string;
}

/** The single source of the per-entity generated type names. */
export function entityTypeNames(typeName: string): EntityTypeNames {
  return {
    createCommand: `Create${typeName}Command`,
    createCommandValidator: `Create${typeName}CommandValidator`,
    getByIdQuery: `Get${typeName}ByIdQuery`,
    getByIdQueryValidator: `Get${typeName}ByIdQueryValidator`,
    getPageQuery: `Get${typeName}PageQuery`,
    getPageQueryValidator: `Get${typeName}PageQueryValidator`,
    createGateway: `ICreate${typeName}Gateway`,
    getByIdGateway: `IGet${typeName}ByIdGateway`,
    getPageGateway: `IGet${typeName}PageGateway`,
    createUseCaseInterface: `ICreate${typeName}UseCase`,
    createUseCase: `Create${typeName}UseCase`,
    getByIdUseCaseInterface: `IGet${typeName}ByIdUseCase`,
    getByIdUseCase: `Get${typeName}ByIdUseCase`,
    getPageUseCaseInterface: `IGet${typeName}PageUseCase`,
    getPageUseCase: `Get${typeName}PageUseCase`,
    persistenceEntity: `${typeName}Entity`,
    mapper: `${typeName}Mapper`,
    repository: `${typeName}Repository`,
    createProvider: `Create${typeName}Provider`,
    getByIdProvider: `Get${typeName}ByIdProvider`,
    getPageProvider: `Get${typeName}PageProvider`,
    createRequest: `Create${typeName}Request`,
    response: `${typeName}Response`,
    pageResponse: `${typeName}PageResponse`,
    presenter: `${typeName}Presenter`,
    endpoints: `${typeName}Endpoints`,
  };
}

/**
 * Every type an entity generates besides the domain record itself, in
 * declaration order, with its location relative to the root namespace.
 */
export function generatedTypeNames(typeName: string): readonly GeneratedTypeName[] {
  const names = entityTypeNames(typeName);
  const core = `Core.Domains.${toFeatureName(typeName)}`;
  const infra = `Infra.Persistence.Domains.${toFeatureName(typeName)}`;
  const webApi = `EntryPoint.WebApi.Domains.${toFeatureName(typeName)}`;

  return [
    { name: names.createCommand, location: `${core}.Commands` },
    { name: names.createCommandValidator, location: `${core}.Commands` },
    { name: names.getByIdQuery, location: `${core}.Queries` },
    { name: names.getByIdQueryValidator, location: `${core}.Queries` },
    { name: names.getPageQuery, location: `${core}.Queries` },
    { name: names.getPageQueryValidator, location: `${core}.Queries` },
    { name: names.createGateway, location: `${core}.Gateways` },
    { name: names.getByIdGateway, location: `${core}.Gateways` },
    { name: names.getPageGateway, location: `${core}.Gateways` },
    { name: names.createUseCaseInterface, location: `${core}.UseCases` },
    { name: names.createUseCase, location: `${core}.UseCases` },
    { name: names.getByIdUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getByIdUseCase, location: `${core}.UseCases` },
    { name: names.getPageUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getPageUseCase, location: `${core}.UseCases` },
    { name: names.persistenceEntity, location: `${infra}.Models` },
    { name: names.mapper, location: `${infra}.Mappers` },
    { name: names.repository, location: `${infra}.Repositories` },
    { name: names.createProvider, location: `${infra}.Providers` },
    { name: names.getByIdProvider, location: `${infra}.Providers` },
    { name: names.getPageProvider, location: `${infra}.Providers` },
    { name: names.createRequest, location: `${webApi}.Models` },
    { name: names.response, location: `${webApi}.Models` },
    { name: names.pageResponse, location: `${webApi}.Models` },
    { name: names.presenter, location: `${webApi}.Presenters` },
    { name: names.endpoints, location: `${webApi}.EntryPoints` },
  ];
}
