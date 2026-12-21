import { describe, expect, it } from "vitest";
import type { Entity, GenerationRequest, TemplateInvocation } from "@corporate-code-generator/core";
import { JavaSpringCleanMultimoduleBuildArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleBuildArtifactProducer.js";
import { createJavaRelationshipHttpTestModel } from "../src/transformers/createJavaRelationshipHttpTestModel.js";
import { JavaSpringCleanMultimoduleConfigurationArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleConfigurationArtifactProducer.js";
import { JavaSpringCleanMultimoduleCoreArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleCoreArtifactProducer.js";
import { JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer.js";

const modules = ["build", "core", "entrypoints-rest", "infra-database", "configuration"].map((id) => ({ id, requires: [] }));

function requestFor(entity: Entity): GenerationRequest {
  return {
    application: { schemaVersion: "1.0", name: "shop", namespace: "io.example", entities: [entity] },
    profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" } },
    modules,
    options: new Map(),
  } as unknown as GenerationRequest;
}

function model(artifacts: readonly TemplateInvocation[], templateId: string): Record<string, unknown> {
  const found = artifacts.filter((artifact) => artifact.templateId === templateId);
  expect(found).toHaveLength(1);
  return found[0]!.model as Record<string, unknown>;
}

const tag: Entity = {
  name: "Tag",
  attributes: [{ name: "slug", type: "string", required: true, identifier: true }, { name: "label", type: "string", required: true }],
};
const region: Entity = {
  name: "Region",
  attributes: [{ name: "id", type: "int32", required: true, identifier: true }, { name: "name", type: "string", required: true }],
};
const wallet: Entity = {
  name: "Wallet",
  attributes: [{ name: "id", type: "uuid", required: true, identifier: true }, { name: "balance", type: "decimal", required: true }],
};

describe("identifier contract in the generated models", () => {
  it("names the identifier in the controller routes, the OpenAPI schema and the patch lookup", () => {
    const rest = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(requestFor(tag));
    const core = new JavaSpringCleanMultimoduleCoreArtifactProducer().produce(requestFor(tag));

    expect(model(rest, "entrypoints-rest-api")).toMatchObject({ identifierPathVariable: "{slug}", identifierSchemaAttributes: 'type = "string"' });
    expect(model(rest, "entrypoints-rest-controller")).toMatchObject({ identifierPathVariable: "{slug}" });
    expect(model(core, "core-patch-usecase-interactor")).toMatchObject({ commandIdentifierAccessorName: "slug" });
  });

  it("keeps the uuid defaults for an identifier named id", () => {
    const rest = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(requestFor(wallet));
    const core = new JavaSpringCleanMultimoduleCoreArtifactProducer().produce(requestFor(wallet));

    expect(model(rest, "entrypoints-rest-api")).toMatchObject({ identifierPathVariable: "{id}", identifierSchemaAttributes: 'type = "string", format = "uuid"' });
    expect(model(core, "core-patch-usecase-interactor")).toMatchObject({ commandIdentifierAccessorName: "id" });
  });

  it("documents an int32 identifier as an integer in the Api and the OpenAPI smoke test", () => {
    const rest = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(requestFor(region));
    const configuration = new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(requestFor(region));

    expect(model(rest, "entrypoints-rest-api")).toMatchObject({ identifierSchemaAttributes: 'type = "integer", format = "int32"' });
    expect(configuration.find((artifact) => artifact.model && (artifact.model as Record<string, unknown>).identifierSchemaType !== undefined)?.model)
      .toMatchObject({ identifierSchemaType: "integer", identifierSchemaFormat: "int32" });
  });

  it("asserts the identifier accessor of the tombstone in the deleted query test", () => {
    const configuration = new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(requestFor(tag));

    expect(model(configuration, "configuration-deleted-query-persistence-test")).toMatchObject({ tombstoneIdentifierAccessorName: "getSlug" });
  });

  it("documents the parent identifier of the sub-resource with the same schema rule", () => {
    const child: Entity = {
      name: "Store",
      attributes: [{ name: "id", type: "uuid", required: true, identifier: true }],
      relationships: [{ name: "region", target: region, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
    };
    const request = requestFor(child);
    const rest = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce({
      ...request,
      application: { ...request.application, schemaVersion: "1.1", entities: [region, child] },
    });

    expect(model(rest, "entrypoints-rest-sub-resource-controller")).toMatchObject({
      parentIdentifierSchemaAttributes: 'type = "integer", format = "int32"',
    });
  });

  it("documents each README route with the identifier of its entity", () => {
    const request = requestFor(tag);
    const build = new JavaSpringCleanMultimoduleBuildArtifactProducer().produce({
      ...request,
      application: { ...request.application, entities: [tag, wallet] },
    });
    const readme = build.find((artifact) => artifact.templateId.endsWith("readme"))?.model as { resources: readonly Record<string, unknown>[] };

    expect(readme.resources).toMatchObject([
      { entityName: "Tag", identifierPathVariable: "{slug}" },
      { entityName: "Wallet", identifierPathVariable: "{id}" },
    ]);
  });

  it("reads the child identifier of the relationship test from its own JSON name", () => {
    const shelf: Entity = {
      name: "Shelf",
      attributes: [{ name: "code", type: "string", required: true, identifier: true }],
      relationships: [{ name: "region", target: region, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
    };
    const application = { schemaVersion: "1.1", name: "shop", namespace: "io.example", entities: [shelf, region] };

    expect(createJavaRelationshipHttpTestModel(application, 0, "io.example").childIdentifierJsonName).toBe("code");
  });
});
