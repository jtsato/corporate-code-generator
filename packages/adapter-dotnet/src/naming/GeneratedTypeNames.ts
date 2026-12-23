import { toFeatureName } from "./CSharpNames.js";

/** The gate of the in-memory writes that depend on a relationship; one type per application (ADR-135). */
export const PERSISTENCE_TRANSACTION_TYPE_NAME = "PersistenceTransaction";

/** The names of the types the .NET Golden Path generates for one entity. */
export interface EntityTypeNames {
  readonly createCommand: string;
  readonly createCommandValidator: string;
  readonly updateCommand: string;
  readonly updateCommandValidator: string;
  readonly patchCommand: string;
  readonly patchCommandValidator: string;
  readonly deleteCommand: string;
  readonly deleteCommandValidator: string;
  readonly restoreCommand: string;
  readonly restoreCommandValidator: string;
  readonly getByIdQuery: string;
  readonly getByIdQueryValidator: string;
  readonly getPageQuery: string;
  readonly getPageQueryValidator: string;
  readonly getDeletedByIdQuery: string;
  readonly getDeletedByIdQueryValidator: string;
  readonly getDeletedPageQuery: string;
  readonly getDeletedPageQueryValidator: string;
  readonly createGateway: string;
  readonly getByIdGateway: string;
  readonly getPageGateway: string;
  readonly updateGateway: string;
  readonly deleteGateway: string;
  readonly restoreGateway: string;
  readonly getDeletedByIdGateway: string;
  readonly getDeletedPageGateway: string;
  readonly createUseCaseInterface: string;
  readonly createUseCase: string;
  readonly getByIdUseCaseInterface: string;
  readonly getByIdUseCase: string;
  readonly getPageUseCaseInterface: string;
  readonly getPageUseCase: string;
  readonly updateUseCaseInterface: string;
  readonly updateUseCase: string;
  readonly patchUseCaseInterface: string;
  readonly patchUseCase: string;
  readonly deleteUseCaseInterface: string;
  readonly deleteUseCase: string;
  readonly restoreUseCaseInterface: string;
  readonly restoreUseCase: string;
  readonly getDeletedByIdUseCaseInterface: string;
  readonly getDeletedByIdUseCase: string;
  readonly getDeletedPageUseCaseInterface: string;
  readonly getDeletedPageUseCase: string;
  readonly tombstone: string;
  readonly persistenceEntity: string;
  readonly mapper: string;
  readonly repository: string;
  readonly createProvider: string;
  readonly getByIdProvider: string;
  readonly getPageProvider: string;
  readonly updateProvider: string;
  readonly deleteProvider: string;
  readonly restoreProvider: string;
  readonly getDeletedByIdProvider: string;
  readonly getDeletedPageProvider: string;
  readonly createRequest: string;
  readonly updateRequest: string;
  readonly patchRequest: string;
  readonly response: string;
  readonly pageResponse: string;
  readonly tombstoneResponse: string;
  readonly tombstonePageResponse: string;
  readonly presenter: string;
  readonly endpoints: string;
}

/** The names of the types one many-to-one relationship adds to the child entity's feature (ADR-134). */
export interface RelationshipTypeNames {
  readonly getPageQuery: string;
  readonly getPageQueryValidator: string;
  readonly getPageUseCaseInterface: string;
  readonly getPageUseCase: string;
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
    updateCommand: `Update${typeName}Command`,
    updateCommandValidator: `Update${typeName}CommandValidator`,
    patchCommand: `Patch${typeName}Command`,
    patchCommandValidator: `Patch${typeName}CommandValidator`,
    deleteCommand: `Delete${typeName}Command`,
    deleteCommandValidator: `Delete${typeName}CommandValidator`,
    restoreCommand: `Restore${typeName}Command`,
    restoreCommandValidator: `Restore${typeName}CommandValidator`,
    getByIdQuery: `Get${typeName}ByIdQuery`,
    getByIdQueryValidator: `Get${typeName}ByIdQueryValidator`,
    getPageQuery: `Get${typeName}PageQuery`,
    getPageQueryValidator: `Get${typeName}PageQueryValidator`,
    getDeletedByIdQuery: `GetDeleted${typeName}ByIdQuery`,
    getDeletedByIdQueryValidator: `GetDeleted${typeName}ByIdQueryValidator`,
    getDeletedPageQuery: `GetDeleted${typeName}PageQuery`,
    getDeletedPageQueryValidator: `GetDeleted${typeName}PageQueryValidator`,
    createGateway: `ICreate${typeName}Gateway`,
    getByIdGateway: `IGet${typeName}ByIdGateway`,
    getPageGateway: `IGet${typeName}PageGateway`,
    updateGateway: `IUpdate${typeName}Gateway`,
    deleteGateway: `IDelete${typeName}Gateway`,
    restoreGateway: `IRestore${typeName}Gateway`,
    getDeletedByIdGateway: `IGetDeleted${typeName}ByIdGateway`,
    getDeletedPageGateway: `IGetDeleted${typeName}PageGateway`,
    createUseCaseInterface: `ICreate${typeName}UseCase`,
    createUseCase: `Create${typeName}UseCase`,
    getByIdUseCaseInterface: `IGet${typeName}ByIdUseCase`,
    getByIdUseCase: `Get${typeName}ByIdUseCase`,
    getPageUseCaseInterface: `IGet${typeName}PageUseCase`,
    getPageUseCase: `Get${typeName}PageUseCase`,
    updateUseCaseInterface: `IUpdate${typeName}UseCase`,
    updateUseCase: `Update${typeName}UseCase`,
    patchUseCaseInterface: `IPatch${typeName}UseCase`,
    patchUseCase: `Patch${typeName}UseCase`,
    deleteUseCaseInterface: `IDelete${typeName}UseCase`,
    deleteUseCase: `Delete${typeName}UseCase`,
    restoreUseCaseInterface: `IRestore${typeName}UseCase`,
    restoreUseCase: `Restore${typeName}UseCase`,
    getDeletedByIdUseCaseInterface: `IGetDeleted${typeName}ByIdUseCase`,
    getDeletedByIdUseCase: `GetDeleted${typeName}ByIdUseCase`,
    getDeletedPageUseCaseInterface: `IGetDeleted${typeName}PageUseCase`,
    getDeletedPageUseCase: `GetDeleted${typeName}PageUseCase`,
    tombstone: `${typeName}Tombstone`,
    persistenceEntity: `${typeName}Entity`,
    mapper: `${typeName}Mapper`,
    repository: `${typeName}Repository`,
    createProvider: `Create${typeName}Provider`,
    getByIdProvider: `Get${typeName}ByIdProvider`,
    getPageProvider: `Get${typeName}PageProvider`,
    updateProvider: `Update${typeName}Provider`,
    deleteProvider: `Delete${typeName}Provider`,
    restoreProvider: `Restore${typeName}Provider`,
    getDeletedByIdProvider: `GetDeleted${typeName}ByIdProvider`,
    getDeletedPageProvider: `GetDeleted${typeName}PageProvider`,
    createRequest: `Create${typeName}Request`,
    updateRequest: `Update${typeName}Request`,
    patchRequest: `Patch${typeName}Request`,
    response: `${typeName}Response`,
    pageResponse: `${typeName}PageResponse`,
    tombstoneResponse: `${typeName}TombstoneResponse`,
    tombstonePageResponse: `${typeName}TombstonePageResponse`,
    presenter: `${typeName}Presenter`,
    endpoints: `${typeName}Endpoints`,
  };
}

/** The single source of the per-relationship generated type names; `segment` is the relationship name in Pascal case. */
export function relationshipTypeNames(typeName: string, segment: string): RelationshipTypeNames {
  return {
    getPageQuery: `Get${typeName}PageBy${segment}Query`,
    getPageQueryValidator: `Get${typeName}PageBy${segment}QueryValidator`,
    getPageUseCaseInterface: `IGet${typeName}PageBy${segment}UseCase`,
    getPageUseCase: `Get${typeName}PageBy${segment}UseCase`,
  };
}

/** Every type a relationship generates, with its location in the child entity's feature. */
export function relationshipGeneratedTypeNames(
  featureName: string,
  names: RelationshipTypeNames,
): readonly GeneratedTypeName[] {
  const core = `Core.Domains.${featureName}`;

  return [
    { name: names.getPageQuery, location: `${core}.Queries` },
    { name: names.getPageQueryValidator, location: `${core}.Queries` },
    { name: names.getPageUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getPageUseCase, location: `${core}.UseCases` },
  ];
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
    { name: names.updateCommand, location: `${core}.Commands` },
    { name: names.updateCommandValidator, location: `${core}.Commands` },
    { name: names.patchCommand, location: `${core}.Commands` },
    { name: names.patchCommandValidator, location: `${core}.Commands` },
    { name: names.deleteCommand, location: `${core}.Commands` },
    { name: names.deleteCommandValidator, location: `${core}.Commands` },
    { name: names.restoreCommand, location: `${core}.Commands` },
    { name: names.restoreCommandValidator, location: `${core}.Commands` },
    { name: names.getByIdQuery, location: `${core}.Queries` },
    { name: names.getByIdQueryValidator, location: `${core}.Queries` },
    { name: names.getPageQuery, location: `${core}.Queries` },
    { name: names.getPageQueryValidator, location: `${core}.Queries` },
    { name: names.getDeletedByIdQuery, location: `${core}.Queries` },
    { name: names.getDeletedByIdQueryValidator, location: `${core}.Queries` },
    { name: names.getDeletedPageQuery, location: `${core}.Queries` },
    { name: names.getDeletedPageQueryValidator, location: `${core}.Queries` },
    { name: names.createGateway, location: `${core}.Gateways` },
    { name: names.getByIdGateway, location: `${core}.Gateways` },
    { name: names.getPageGateway, location: `${core}.Gateways` },
    { name: names.updateGateway, location: `${core}.Gateways` },
    { name: names.deleteGateway, location: `${core}.Gateways` },
    { name: names.restoreGateway, location: `${core}.Gateways` },
    { name: names.getDeletedByIdGateway, location: `${core}.Gateways` },
    { name: names.getDeletedPageGateway, location: `${core}.Gateways` },
    { name: names.createUseCaseInterface, location: `${core}.UseCases` },
    { name: names.createUseCase, location: `${core}.UseCases` },
    { name: names.getByIdUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getByIdUseCase, location: `${core}.UseCases` },
    { name: names.getPageUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getPageUseCase, location: `${core}.UseCases` },
    { name: names.updateUseCaseInterface, location: `${core}.UseCases` },
    { name: names.updateUseCase, location: `${core}.UseCases` },
    { name: names.patchUseCaseInterface, location: `${core}.UseCases` },
    { name: names.patchUseCase, location: `${core}.UseCases` },
    { name: names.deleteUseCaseInterface, location: `${core}.UseCases` },
    { name: names.deleteUseCase, location: `${core}.UseCases` },
    { name: names.restoreUseCaseInterface, location: `${core}.UseCases` },
    { name: names.restoreUseCase, location: `${core}.UseCases` },
    { name: names.getDeletedByIdUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getDeletedByIdUseCase, location: `${core}.UseCases` },
    { name: names.getDeletedPageUseCaseInterface, location: `${core}.UseCases` },
    { name: names.getDeletedPageUseCase, location: `${core}.UseCases` },
    { name: names.tombstone, location: `${core}.Models` },
    { name: names.persistenceEntity, location: `${infra}.Models` },
    { name: names.mapper, location: `${infra}.Mappers` },
    { name: names.repository, location: `${infra}.Repositories` },
    { name: names.createProvider, location: `${infra}.Providers` },
    { name: names.getByIdProvider, location: `${infra}.Providers` },
    { name: names.getPageProvider, location: `${infra}.Providers` },
    { name: names.updateProvider, location: `${infra}.Providers` },
    { name: names.deleteProvider, location: `${infra}.Providers` },
    { name: names.restoreProvider, location: `${infra}.Providers` },
    { name: names.getDeletedByIdProvider, location: `${infra}.Providers` },
    { name: names.getDeletedPageProvider, location: `${infra}.Providers` },
    { name: names.createRequest, location: `${webApi}.Models` },
    { name: names.updateRequest, location: `${webApi}.Models` },
    { name: names.patchRequest, location: `${webApi}.Models` },
    { name: names.response, location: `${webApi}.Models` },
    { name: names.pageResponse, location: `${webApi}.Models` },
    { name: names.tombstoneResponse, location: `${webApi}.Models` },
    { name: names.tombstonePageResponse, location: `${webApi}.Models` },
    { name: names.presenter, location: `${webApi}.Presenters` },
    { name: names.endpoints, location: `${webApi}.EntryPoints` },
  ];
}
