import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";
import { GenerateCommand } from "../src/commands/GenerateCommand.js";

describe("GenerateCommand", () => {
  it("plans without writing in dry-run mode", async () => {
    const writer = vi.fn(async () => undefined);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const exitCode = await new GenerateCommand(writer).execute({
        modelPath: "examples/wallet-service/model.yaml",
        profileId: "java-spring-clean",
        moduleIds: ["domain"],
        optionAssignments: new Map(),
        optionAssignments: new Map(),
      outputDirectory: undefined,
        dryRun: true,
      });
      expect(exitCode).toBe(0);
      expect(writer).not.toHaveBeenCalled();
      expect(log.mock.calls.flat().join("\n")).toContain("CREATE src/main/java/io/github/jtsato/walletservice/domain/Wallet.java");
    } finally { log.mockRestore(); }
  });

  it("writes through the injected local writer", async () => {
    const writer = vi.fn(async () => undefined);
    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/wallet-service/model.yaml",
      profileId: "java-spring-clean",
      moduleIds: ["domain"],
      optionAssignments: new Map(),
      outputDirectory: "generated",
      dryRun: false,
    });
    expect(exitCode).toBe(0);
    expect(writer).toHaveBeenCalledOnce();
  });

  it("resolves application transitively and combines domain before application", async () => {
    let targetPaths: readonly string[] = [];
    const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
      targetPaths = plan.operations.map((operation) => operation.targetPath);
    });
    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/wallet-service/model.yaml",
      profileId: "java-spring-clean",
      moduleIds: ["application"],
      optionAssignments: new Map(),
      outputDirectory: "generated",
      dryRun: false,
    });
    expect(exitCode).toBe(0);
    expect(targetPaths).toEqual([
      "src/main/java/io/github/jtsato/walletservice/domain/Wallet.java",
      "src/main/java/io/github/jtsato/walletservice/application/WalletService.java",
    ]);
  });

  it("requires output when not running dry-run", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const exitCode = await new GenerateCommand().execute({
        modelPath: "examples/wallet-service/model.yaml",
        profileId: "java-spring-clean",
        moduleIds: ["domain"],
        optionAssignments: new Map(),
        optionAssignments: new Map(),
      outputDirectory: undefined,
        dryRun: false,
      });
      expect(exitCode).toBe(1);
      expect(error.mock.calls.flat().join("\n")).toContain("CLI001");
    } finally { error.mockRestore(); }
  });

  it.each([
    { dryRun: true, outputDirectory: undefined },
    { dryRun: false, outputDirectory: "generated" },
  ])(
    "generates the complete multi-module profile (dryRun=$dryRun)",
    async ({ dryRun, outputDirectory }) => {
      const writer = vi.fn(async () => undefined);
      const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

      try {
        const exitCode = await new GenerateCommand(writer).execute({
          modelPath: "examples/wallet-service/model.yaml",
          profileId: "java-spring-clean-multimodule",
          moduleIds: [],
          optionAssignments: new Map(),
          outputDirectory,
          dryRun,
        });

        expect(exitCode).toBe(0);
        if (dryRun) expect(writer).not.toHaveBeenCalled();
        else expect(writer).toHaveBeenCalledOnce();

        if (!dryRun) {
          expect(writer.mock.calls[0]?.[0].operations).toHaveLength(168);
        }
      } finally {
        error.mockRestore();
      }
    },
  );

  it("generates the Maven reactor when only the multi-module build capability is requested", async () => {
    let targetPaths: readonly string[] = [];
    const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
      targetPaths = plan.operations.map((operation) => operation.targetPath);
    });

    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/wallet-service/model.yaml",
      profileId: "java-spring-clean-multimodule",
      moduleIds: ["build"],
      optionAssignments: new Map(),
      outputDirectory: "generated",
      dryRun: false,
    });

    expect(exitCode).toBe(0);
    expect(targetPaths).toEqual([
      "pom.xml",
      "core/pom.xml",
      "entrypoints/rest/pom.xml",
      "infra/database/pom.xml",
      "configuration/pom.xml",
      ".github/workflows/java-ci.yml",
      ".gitignore",
      "README.md",
      "Dockerfile",
      ".dockerignore",
      "docker-compose.yml",
      "run.sh",
      "run.cmd",
      "Smoke.http",
    ]);
  });

  it("generates the core artifacts when the multi-module core capability is requested", async () => {
    let targetPaths: readonly string[] = [];
    const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
      targetPaths = plan.operations.map((operation) => operation.targetPath);
    });
    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/wallet-service/model.yaml", profileId: "java-spring-clean-multimodule",
      moduleIds: ["core"], optionAssignments: new Map(), outputDirectory: "generated", dryRun: false,
    });
    expect(exitCode).toBe(0);
    expect(targetPaths).toEqual([
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/model/Wallet.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/model/WalletTombstone.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/gateway/WalletGateway.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/create/CreateWalletCommand.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/create/CreateWalletUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/create/CreateWalletUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/create/CreateWalletUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/update/UpdateWalletCommand.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/update/UpdateWalletUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/update/UpdateWalletUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/update/UpdateWalletUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/patch/PatchWalletCommand.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/patch/PatchWalletUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/patch/PatchWalletUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/patch/PatchWalletUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/delete/DeleteWalletCommand.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/delete/DeleteWalletUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/delete/DeleteWalletUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/delete/DeleteWalletUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/restore/RestoreWalletCommand.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/restore/RestoreWalletUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/restore/RestoreWalletUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/restore/RestoreWalletUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsUseCaseInteractor.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletByIdUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletByIdUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletByIdUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindDeletedWalletByIdUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindDeletedWalletByIdUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindDeletedWalletByIdUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsByFilterUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsByFilterUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsByFilterUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsByFilterPageUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsByFilterPageUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsByFilterPageUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindDeletedWalletsByFilterPageUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindDeletedWalletsByFilterPageUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindDeletedWalletsByFilterPageUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsPageUseCase.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsPageUseCaseInteractor.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/usecase/find/FindWalletsPageUseCaseInteractorTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/exception/ApplicationException.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/exception/FieldViolation.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/exception/ValidationException.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/exception/NotFoundException.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/exception/ConflictException.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/validation/SelfValidating.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/paging/SortDirection.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/paging/SortOrder.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/paging/PageRequest.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/paging/PageResult.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/domains/wallet/model/WalletValidationTests.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/common/paging/SortOrderTests.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/common/paging/PageRequestTests.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/common/paging/PageResultTests.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/filter/FilterOperator.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/filter/FilterCondition.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/filter/FilterGroupOperator.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/filter/FilterGroup.java",
      "core/src/main/java/io/github/jtsato/walletservice/core/common/filter/FilterExpression.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/common/filter/FilterConditionTests.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/common/filter/FilterGroupTests.java",
      "core/src/test/java/io/github/jtsato/walletservice/core/common/filter/FilterExpressionTests.java",
    ]);
  });

  it("combines supported multi-module build and core capabilities in module order", async () => {
    let targetPaths: readonly string[] = [];
    const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
      targetPaths = plan.operations.map((operation) => operation.targetPath);
    });
    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/wallet-service/model.yaml", profileId: "java-spring-clean-multimodule",
      moduleIds: ["build", "core"], optionAssignments: new Map(), outputDirectory: "generated", dryRun: false,
    });
    expect(exitCode).toBe(0);
    expect(targetPaths).toHaveLength(79);
    expect(targetPaths.at(-1)).toBe(
      "core/src/test/java/io/github/jtsato/walletservice/core/common/filter/FilterExpressionTests.java",
    );
  });

  it.each([
    {
      moduleIds: ["entrypoints-rest"],
      operationCount: 90,
      expectedPath: "entrypoints/rest/src/main/java/io/github/jtsato/walletservice/entrypoint/rest/domains/wallet/WalletController.java",
      unexpectedPath: "infra/database/src/main/java/io/github/jtsato/walletservice/infra/database/domains/wallet/WalletGatewayProvider.java",
    },
    {
      moduleIds: ["infra-database"],
      operationCount: 87,
      expectedPath: "infra/database/src/test/java/io/github/jtsato/walletservice/infra/database/common/paging/SpringDataPageResultMapperTests.java",
      unexpectedPath: "entrypoints/rest/src/main/java/io/github/jtsato/walletservice/entrypoint/rest/domains/wallet/WalletController.java",
    },
    { moduleIds: ["configuration"], operationCount: 168, expectedPath: ".github/workflows/java-ci.yml" },
    { moduleIds: ["build", "configuration"], operationCount: 168, expectedPath: ".github/workflows/java-ci.yml" },
  ])(
    "resolves multi-module selection $moduleIds to $operationCount operations",
    async ({ moduleIds, operationCount, expectedPath, unexpectedPath }) => {
      let targetPaths: readonly string[] = [];
      const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
        targetPaths = plan.operations.map((operation) => operation.targetPath);
      });
      const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

      try {
        const exitCode = await new GenerateCommand(writer).execute({
          modelPath: "examples/wallet-service/model.yaml",
          profileId: "java-spring-clean-multimodule",
          moduleIds,
          optionAssignments: new Map(),
        optionAssignments: new Map(),
      outputDirectory: "generated",
          dryRun: false,
        });

        expect(exitCode).toBe(0);
        expect(targetPaths).toHaveLength(operationCount);
        expect(targetPaths).toContain(expectedPath);
        if (unexpectedPath !== undefined) expect(targetPaths).not.toContain(unexpectedPath);
      } finally {
        error.mockRestore();
      }
    },
  );

  it("generates the single NestJS profile", async () => {
    let targetPaths: readonly string[] = [];
    const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
      targetPaths = plan.operations.map((operation) => operation.targetPath);
    });

    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/nestjs-wallet-service/model.yaml",
      profileId: "nestjs-clean-architecture",
      moduleIds: [],
      optionAssignments: new Map(),
      outputDirectory: "generated",
      dryRun: false,
    });

    expect(exitCode).toBe(0);
    expect(targetPaths).toHaveLength(127);
    expect(targetPaths).toContain("package.json");
  });

  it("generates the .NET profile, including the solution named after the application", async () => {
    let targetPaths: readonly string[] = [];
    const writer = vi.fn(async (plan: { readonly operations: readonly { readonly targetPath: string }[] }) => {
      targetPaths = plan.operations.map((operation) => operation.targetPath);
    });

    const exitCode = await new GenerateCommand(writer).execute({
      modelPath: "examples/wallet-service/model.yaml",
      profileId: "dotnet-clean-architecture",
      moduleIds: [],
      optionAssignments: new Map(),
      outputDirectory: "generated",
      dryRun: false,
    });

    expect(exitCode).toBe(0);
    expect(targetPaths).toEqual([
      "global.json",
      "Directory.Build.props",
      "Directory.Packages.props",
      "nuget.config",
      "wallet-service.slnx",
      ".gitignore",
      "README.md",
      "Dockerfile",
      ".dockerignore",
      "docker-compose.yml",
      ".github/workflows/dotnet-ci.yml",
      "src/main/Core/Core.csproj",
      "src/main/Core/Commons/Exceptions/CoreException.cs",
      "src/main/Core/Commons/Exceptions/FieldViolation.cs",
      "src/main/Core/Commons/Exceptions/ValidationException.cs",
      "src/main/Core/Commons/Exceptions/NotFoundException.cs",
      "src/main/Core/Commons/Exceptions/ConflictException.cs",
      "src/main/Core/Commons/Paging/PageRequest.cs",
      "src/main/Core/Commons/Paging/PageResult.cs",
      "src/main/Core/Commons/Paging/SortDirection.cs",
      "src/main/Core/Commons/Paging/SortOrder.cs",
      "src/main/Core/Commons/Filters/FilterOperator.cs",
      "src/main/Core/Commons/Filters/FilterCondition.cs",
      "src/main/Core/Commons/Filters/FilterExpression.cs",
      "src/main/Core/Domains/Wallets/Models/Wallet.cs",
      "src/main/Core/Domains/Wallets/Commands/CreateWalletCommand.cs",
      "src/main/Core/Domains/Wallets/Commands/CreateWalletCommandValidator.cs",
      "src/main/Core/Domains/Wallets/Queries/GetWalletByIdQuery.cs",
      "src/main/Core/Domains/Wallets/Queries/GetWalletByIdQueryValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/ICreateWalletGateway.cs",
      "src/main/Core/Domains/Wallets/Gateways/IGetWalletByIdGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/ICreateWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/CreateWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/IGetWalletByIdUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/GetWalletByIdUseCase.cs",
      "src/main/Core/Domains/Wallets/Queries/GetWalletPageQuery.cs",
      "src/main/Core/Domains/Wallets/Queries/GetWalletPageQueryValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/IGetWalletPageGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/IGetWalletPageUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/GetWalletPageUseCase.cs",
      "src/main/Core/Domains/Wallets/Commands/UpdateWalletCommand.cs",
      "src/main/Core/Domains/Wallets/Commands/UpdateWalletCommandValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/IUpdateWalletGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/IUpdateWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/UpdateWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/Commands/PatchWalletCommand.cs",
      "src/main/Core/Domains/Wallets/Commands/PatchWalletCommandValidator.cs",
      "src/main/Core/Domains/Wallets/UseCases/IPatchWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/PatchWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/Commands/DeleteWalletCommand.cs",
      "src/main/Core/Domains/Wallets/Commands/DeleteWalletCommandValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/IDeleteWalletGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/IDeleteWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/DeleteWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/Models/WalletTombstone.cs",
      "src/main/Core/Domains/Wallets/Commands/RestoreWalletCommand.cs",
      "src/main/Core/Domains/Wallets/Commands/RestoreWalletCommandValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/IRestoreWalletGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/IRestoreWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/RestoreWalletUseCase.cs",
      "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletByIdQuery.cs",
      "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletByIdQueryValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/IGetDeletedWalletByIdGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/IGetDeletedWalletByIdUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/GetDeletedWalletByIdUseCase.cs",
      "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletPageQuery.cs",
      "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletPageQueryValidator.cs",
      "src/main/Core/Domains/Wallets/Gateways/IGetDeletedWalletPageGateway.cs",
      "src/main/Core/Domains/Wallets/UseCases/IGetDeletedWalletPageUseCase.cs",
      "src/main/Core/Domains/Wallets/UseCases/GetDeletedWalletPageUseCase.cs",
      "src/test/UnitTest.Core/UnitTest.Core.csproj",
      "src/test/UnitTest.Core/Commons/Exceptions/ConflictExceptionTests.cs",
      "src/test/UnitTest.Core/Commons/Paging/PageRequestTests.cs",
      "src/test/UnitTest.Core/Commons/Paging/PageResultTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/CreateWalletUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetWalletByIdUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetWalletPageUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/UpdateWalletUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/PatchWalletUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/DeleteWalletUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/RestoreWalletUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetDeletedWalletByIdUseCaseTests.cs",
      "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetDeletedWalletPageUseCaseTests.cs",
      "src/main/Infra.Persistence/Infra.Persistence.csproj",
      "src/main/Infra.Persistence/Commons/Filters/InMemoryFilter.cs",
      "src/main/Infra.Persistence/Commons/Sorting/InMemorySort.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Models/WalletEntity.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Mappers/WalletMapper.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Repositories/WalletRepository.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/CreateWalletProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/GetWalletByIdProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/GetWalletPageProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/UpdateWalletProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/DeleteWalletProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/RestoreWalletProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletByIdProvider.cs",
      "src/main/Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletPageProvider.cs",
      "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
      "src/test/IntegrationTest.Infra.Persistence/Commons/Filters/InMemoryFilterTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Commons/Sorting/InMemorySortTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/CreateWalletProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetWalletByIdProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetWalletPageProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/UpdateWalletProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/DeleteWalletProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/RestoreWalletProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletByIdProviderTests.cs",
      "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletPageProviderTests.cs",
      "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
      "src/main/EntryPoint.WebApi/Commons/Models/ResponseStatus.cs",
      "src/main/EntryPoint.WebApi/Commons/Models/ResponseStatusField.cs",
      "src/main/EntryPoint.WebApi/Commons/Exceptions/WebApiExceptionHandler.cs",
      "src/main/EntryPoint.WebApi/Commons/Presenters/InvariantText.cs",
      "src/main/EntryPoint.WebApi/Commons/Presenters/DateTimeOffsetJsonConverter.cs",
      "src/main/EntryPoint.WebApi/Commons/WebApiRegistrations.cs",
      "src/main/EntryPoint.WebApi/Commons/Presenters/FilterValueKind.cs",
      "src/main/EntryPoint.WebApi/Commons/Presenters/FilterFieldDefinition.cs",
      "src/main/EntryPoint.WebApi/Commons/Presenters/FilterParser.cs",
      "src/main/EntryPoint.WebApi/Commons/Presenters/SortParser.cs",
      "src/main/EntryPoint.WebApi/Commons/Localization/LocaleNegotiation.cs",
      "src/main/EntryPoint.WebApi/Commons/Localization/MessageCatalog.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/CreateWalletRequest.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/UpdateWalletRequest.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/PatchWalletRequest.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletResponse.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Presenters/WalletPresenter.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/EntryPoints/WalletEndpoints.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletPageResponse.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletTombstoneResponse.cs",
      "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletTombstonePageResponse.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
      "src/test/IntegrationTest.EntryPoint.WebApi/Commons/WebApiTestHost.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Commons/HealthEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Exceptions/WebApiExceptionHandlerTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Presenters/DateTimeOffsetJsonConverterTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Localization/LocaleNegotiationTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Localization/MessageCatalogTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/CreateWalletEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/GetWalletByIdEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/GetWalletPageEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/UpdateWalletEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/PatchWalletEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/DeleteWalletEndpointTests.cs",
      "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/FakeWalletGateway.cs",
      "src/main/Bootstrap/Bootstrap.csproj",
      "src/main/Bootstrap/Program.cs",
      "src/main/Bootstrap/appsettings.json",
      "src/main/Bootstrap/appsettings.Development.json",
      "src/main/Bootstrap/Commons/CoreRegistrations.cs",
      "src/main/Bootstrap/Commons/InfraPersistenceRegistrations.cs",
      "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj",
      "src/test/IntegrationTest.Bootstrap/Commons/CompositionRootTests.cs",
      "src/test/IntegrationTest.Bootstrap/Commons/OpenApiDocumentTests.cs",
    ]);
  });

  it("prints the .NET validation codes and writes nothing for an entity named Task", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ccg-generate-dotnet-"));
    const writer = vi.fn(async () => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const modelPath = join(directory, "model.yaml");
      await writeFile(modelPath, [
        'schemaVersion: "1.0"',
        "application:",
        "  name: task-service",
        "  namespace: io.github.taskservice",
        "entities:",
        "  - name: Task",
        "    attributes:",
        "      - name: id",
        "        type: uuid",
        "        identifier: true",
        "        required: true",
        "",
      ].join("\n"), "utf8");

      const exitCode = await new GenerateCommand(writer).execute({
        modelPath,
        profileId: "dotnet-clean-architecture",
        moduleIds: [],
        optionAssignments: new Map(),
        outputDirectory: "generated",
        dryRun: false,
      });

      expect(exitCode).toBe(1);
      expect(writer).not.toHaveBeenCalled();
      const printed = error.mock.calls.flat().join("\n");
      expect(printed).toContain("Application model cannot be generated by the .NET Golden Path.");
      expect(printed).toContain("  DOTNET007: Entity 'Task' has the C# type name 'Task'");
    } finally {
      error.mockRestore();
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("no longer offers the removed NestJS multi-module profile", async () => {
    const writer = vi.fn(async () => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const exitCode = await new GenerateCommand(writer).execute({
        modelPath: "examples/nestjs-wallet-service/model.yaml",
        profileId: "nestjs-clean-architecture-multimodule",
        moduleIds: [],
        optionAssignments: new Map(),
        outputDirectory: "generated",
        dryRun: false,
      });

      expect(exitCode).toBe(1);
      expect(writer).not.toHaveBeenCalled();
      expect(error.mock.calls.flat().join("\n")).toContain("PROFILE001");
    } finally {
      error.mockRestore();
    }
  });

  it("defaults to the local file writer and still plans a dry run", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      const exitCode = await new GenerateCommand().execute({
        modelPath: "examples/nestjs-wallet-service/model.yaml",
        profileId: "nestjs-clean-architecture",
        moduleIds: ["build"],
        optionAssignments: new Map(),
        outputDirectory: undefined,
        dryRun: true,
      });

      expect(exitCode).toBe(0);
      expect(log.mock.calls.flat().join("\n")).toContain("CREATE package.json");
    } finally {
      log.mockRestore();
    }
  });

  it("rejects a model without a schema version", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ccg-generate-"));
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const modelPath = join(directory, "model.yaml");
      await writeFile(modelPath, "kind: Application\n", "utf8");

      const exitCode = await new GenerateCommand(vi.fn(async () => undefined)).execute({
        modelPath,
        profileId: "nestjs-clean-architecture",
        moduleIds: [],
        optionAssignments: new Map(),
        outputDirectory: undefined,
        dryRun: true,
      });

      expect(exitCode).toBe(1);
      expect(error.mock.calls.flat().join("\n")).toContain("Model schema version is missing.");
    } finally {
      error.mockRestore();
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe("GenerateCommand input hardening (ADR-112)", () => {
  const entity = [
    "entities:",
    "  - name: Wallet",
    "    attributes:",
    "      - name: id",
    "        type: uuid",
    "        identifier: true",
    "        required: true",
  ];
  const model = (name: string, namespace: string): string => [
    "schemaVersion: \"1.0\"",
    "application:",
    `  name: ${JSON.stringify(name)}`,
    `  namespace: ${JSON.stringify(namespace)}`,
    ...entity,
  ].join("\n");
  const caseModel = [
    "schemaVersion: \"1.0\"",
    "application:",
    "  name: wallet-service",
    "  namespace: io.github.jtsato.walletservice",
    ...entity,
    "  - name: wallet",
    "    attributes:",
    "      - name: id",
    "        type: uuid",
    "        identifier: true",
    "        required: true",
  ].join("\n");

  it.each([
    ["java-spring-clean", model("wallet-service", "io.x</groupId><evil>1</evil><groupId>y"), "JAVA002"],
    ["java-spring-clean-multimodule", model("wallet-service", "io.x</groupId><evil>1</evil><groupId>y"), "JAVA002"],
    ["java-spring-clean", model("wallet/../../../escape", "io.github.jtsato.walletservice"), "JAVA005"],
    ["java-spring-clean-multimodule", model("wallet/../../../escape", "io.github.jtsato.walletservice"), "JAVA005"],
    ["nestjs-clean-architecture", model("wallet/../../../escape", "io.github.jtsato.walletservice"), "NESTJS001"],
    ["java-spring-clean", caseModel, "FILEPLAN002"],
  ])("rejects the unsafe %s model with %s and writes nothing", async (profileId, content, code) => {
    const directory = await mkdtemp(join(tmpdir(), "ccg-hardening-"));
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const writer = vi.fn(async () => undefined);

    try {
      const modelPath = join(directory, "model.yaml");
      await writeFile(modelPath, content, "utf8");

      const exitCode = await new GenerateCommand(writer).execute({
        modelPath,
        profileId,
        moduleIds: [],
        optionAssignments: new Map(),
        outputDirectory: join(directory, "out"),
        dryRun: false,
      });

      expect(exitCode).toBe(1);
      expect(error.mock.calls.flat().join("\n")).toContain(code);
      expect(writer).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
      await rm(directory, { recursive: true, force: true });
    }
  });

  it.each(["../profiles/java-spring-clean", "a/b", "java-spring-clean."])(
    "rejects the unsafe profile id %s with PROFILE001",
    async (profileId) => {
      const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

      try {
        const exitCode = await new GenerateCommand(vi.fn(async () => undefined)).execute({
          modelPath: "examples/wallet-service/model.yaml",
          profileId,
          moduleIds: [],
          optionAssignments: new Map(),
          outputDirectory: undefined,
          dryRun: true,
        });

        expect(exitCode).toBe(1);
        expect(error.mock.calls.flat().join("\n")).toContain("PROFILE001");
      } finally {
        error.mockRestore();
      }
    },
  );
});
