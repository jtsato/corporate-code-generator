import { describe, expect, it } from "vitest";

import { IMPLICIT_USING_TYPE_NAMES } from "../src/naming/ImplicitUsingTypeNames.js";
import { entityTypeNames, generatedTypeNames } from "../src/naming/GeneratedTypeNames.js";
import { TEST_FRAMEWORK_TYPE_NAMES } from "../src/naming/TestFrameworkTypeNames.js";

describe("GeneratedTypeNames", () => {
  it("names the sixty-five types of an entity, with the namespace that declares each", () => {
    expect(generatedTypeNames("Wallet")).toEqual([
      { name: "CreateWalletCommand", location: "Core.Domains.Wallets.Commands" },
      { name: "CreateWalletCommandValidator", location: "Core.Domains.Wallets.Commands" },
      { name: "UpdateWalletCommand", location: "Core.Domains.Wallets.Commands" },
      { name: "UpdateWalletCommandValidator", location: "Core.Domains.Wallets.Commands" },
      { name: "PatchWalletCommand", location: "Core.Domains.Wallets.Commands" },
      { name: "PatchWalletCommandValidator", location: "Core.Domains.Wallets.Commands" },
      { name: "DeleteWalletCommand", location: "Core.Domains.Wallets.Commands" },
      { name: "DeleteWalletCommandValidator", location: "Core.Domains.Wallets.Commands" },
      { name: "RestoreWalletCommand", location: "Core.Domains.Wallets.Commands" },
      { name: "RestoreWalletCommandValidator", location: "Core.Domains.Wallets.Commands" },
      { name: "GetWalletByIdQuery", location: "Core.Domains.Wallets.Queries" },
      { name: "GetWalletByIdQueryValidator", location: "Core.Domains.Wallets.Queries" },
      { name: "GetWalletPageQuery", location: "Core.Domains.Wallets.Queries" },
      { name: "GetWalletPageQueryValidator", location: "Core.Domains.Wallets.Queries" },
      { name: "GetDeletedWalletByIdQuery", location: "Core.Domains.Wallets.Queries" },
      { name: "GetDeletedWalletByIdQueryValidator", location: "Core.Domains.Wallets.Queries" },
      { name: "GetDeletedWalletPageQuery", location: "Core.Domains.Wallets.Queries" },
      { name: "GetDeletedWalletPageQueryValidator", location: "Core.Domains.Wallets.Queries" },
      { name: "ICreateWalletGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IGetWalletByIdGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IGetWalletPageGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IUpdateWalletGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IDeleteWalletGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IRestoreWalletGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IGetDeletedWalletByIdGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "IGetDeletedWalletPageGateway", location: "Core.Domains.Wallets.Gateways" },
      { name: "ICreateWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "CreateWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IGetWalletByIdUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "GetWalletByIdUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IGetWalletPageUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "GetWalletPageUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IUpdateWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "UpdateWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IPatchWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "PatchWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IDeleteWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "DeleteWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IRestoreWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "RestoreWalletUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IGetDeletedWalletByIdUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "GetDeletedWalletByIdUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "IGetDeletedWalletPageUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "GetDeletedWalletPageUseCase", location: "Core.Domains.Wallets.UseCases" },
      { name: "WalletTombstone", location: "Core.Domains.Wallets.Models" },
      { name: "WalletEntity", location: "Infra.Persistence.Domains.Wallets.Models" },
      { name: "WalletMapper", location: "Infra.Persistence.Domains.Wallets.Mappers" },
      { name: "WalletRepository", location: "Infra.Persistence.Domains.Wallets.Repositories" },
      { name: "CreateWalletProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "GetWalletByIdProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "GetWalletPageProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "UpdateWalletProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "DeleteWalletProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "RestoreWalletProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "GetDeletedWalletByIdProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "GetDeletedWalletPageProvider", location: "Infra.Persistence.Domains.Wallets.Providers" },
      { name: "CreateWalletRequest", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "UpdateWalletRequest", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "PatchWalletRequest", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "WalletResponse", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "WalletPageResponse", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "WalletTombstoneResponse", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "WalletTombstonePageResponse", location: "EntryPoint.WebApi.Domains.Wallets.Models" },
      { name: "WalletPresenter", location: "EntryPoint.WebApi.Domains.Wallets.Presenters" },
      { name: "WalletEndpoints", location: "EntryPoint.WebApi.Domains.Wallets.EntryPoints" },
    ]);
  });

  it("lists exactly the names entityTypeNames declares", () => {
    expect(generatedTypeNames("Wallet").map((generated) => generated.name).sort()).toEqual(
      Object.values(entityTypeNames("Wallet")).sort(),
    );
  });

  it("never generates a name that an implicit using or the test framework already declares", () => {
    for (const typeName of ["Wallet", "A", "Task", "LedgerEntry"]) {
      for (const { name } of generatedTypeNames(typeName)) {
        expect(IMPLICIT_USING_TYPE_NAMES.has(name), name).toBe(false);
        expect(TEST_FRAMEWORK_TYPE_NAMES.has(name), name).toBe(false);
      }
    }
  });
});
