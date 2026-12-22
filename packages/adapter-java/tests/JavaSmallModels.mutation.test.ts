import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { createJavaEntityTemplateModel } from "../src/transformers/createJavaEntityTemplateModel.js";
import { createJavaProjectSmokeRequestsModel } from "../src/transformers/createJavaProjectSmokeRequestsModel.js";
import { JavaEntityTransformer } from "../src/transformers/JavaEntityTransformer.js";

const id = { name: "id", type: "uuid" as const, required: true, identifier: true };
const wallet: Entity = {
  name: "Wallet",
  attributes: [{ name: "label", type: "string", required: true }, id],
};
const applicationOf = (entities: Entity[]): ApplicationModel => ({
  schemaVersion: "1.0",
  name: "wallets",
  namespace: "io.example",
  entities,
});
const smokeRequestsOf = (application: ApplicationModel) =>
  createJavaProjectSmokeRequestsModel(application, "http://localhost:8080", "/health", "/openapi");

describe("createJavaProjectSmokeRequestsModel", () => {
  it("puts the identifier value in the URL even when the identifier is not declared first", () => {
    const [resource] = smokeRequestsOf(applicationOf([wallet])).resources;

    expect(resource!.identifierValue).toBe("11111111-1111-1111-1111-111111111112");
  });

  it("rejects an entity without identifier", () => {
    const ghost: Entity = { name: "Ghost", attributes: [{ name: "text", type: "string", required: true }] };
    expect(() => smokeRequestsOf(applicationOf([ghost]))).toThrow(
      new Error("Cannot generate smoke requests for entity 'Ghost' without an identifier."),
    );
  });
});

describe("createJavaEntityTemplateModel", () => {
  it("declares every attribute private final and validates nothing unless asked to", () => {
    const annotated: Entity = { ...wallet, attributes: [...wallet.attributes, { name: "note", type: "string", required: false }] };
    const model = createJavaEntityTemplateModel(annotated, "io.example.domain");

    expect(model.fields).toEqual([
      { name: "label", type: "String", modifiers: ["private", "final"], validationAnnotation: "@NotNull" },
      { name: "id", type: "UUID", modifiers: ["private", "final"], validationAnnotation: "@NotNull" },
      { name: "note", type: "String", modifiers: ["private", "final"] },
    ]);
    expect(model.imports).toEqual(["java.util.UUID"]);
  });
});

describe("JavaEntityTransformer", () => {
  it("rejects an application without namespace", () => {
    const { namespace: _, ...application } = applicationOf([wallet]);
    expect(() => new JavaEntityTransformer().transform(application, wallet)).toThrow(
      new Error("Java generation requires an application namespace."),
    );
  });
});

describe("createJavaEntityTemplateModel self validation", () => {
  const order: Entity = { name: "Order", attributes: [id, { name: "note", type: "string", required: false }] };

  it("validates an entity as soon as one of its attributes is required", () => {
    const model = createJavaEntityTemplateModel(order, "io.example.core.domains.order.model", undefined, true);

    expect(model.extendsType).toBe("SelfValidating<Order>");
    expect(model.validateSelf).toBe(true);
  });

  it("replaces only the domain package suffix when the namespace also starts a segment with 'domain'", () => {
    const model = createJavaEntityTemplateModel(order, "io.domainsoft.core.domains.order.model", undefined, true);

    expect(model.imports).toEqual([
      "io.domainsoft.core.common.validation.SelfValidating",
      "jakarta.validation.constraints.NotNull",
      "java.util.UUID",
    ]);
  });
});
