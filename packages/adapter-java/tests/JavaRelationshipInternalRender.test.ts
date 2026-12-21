import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { mkdtemp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { execFileSync } from "node:child_process";
import type { ApplicationModel, Entity, GenerationRequest, TemplateInvocation } from "@corporate-code-generator/core";
import { JavaSpringCleanMultimoduleCoreArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleCoreArtifactProducer.js";
import { JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer.js";
import { NunjucksTemplateEngine } from "../../template-engine-nunjucks/src/index.js";

const repoRoot = join(import.meta.dirname, "..", "..", "..");
const templatePack = join(repoRoot, "template-packs", "java-spring-clean-multimodule");
const namespace = "io.example";
const modules = [{ id: "core", requires: [] }, { id: "entrypoints-rest", requires: ["core"] }];

function uuidId(): NonNullable<Entity["attributes"][number]> {
  return { name: "id", type: "uuid", required: true, identifier: true };
}

function simpleEntity(name: string, idType: NonNullable<Entity["attributes"][number]>["type"]): Entity {
  return {
    name,
    attributes: [
      { ...uuidId(), name: "id", type: idType },
      { name: "label", type: "string", required: true },
    ],
  };
}

function buildApplication(): ApplicationModel {
  const tier: Entity = {
    name: "Tier",
    attributes: [
      uuidId(),
      { name: "code", type: "string", required: true },
    ],
  };
  const customer: Entity = {
    name: "Customer",
    audited: true,
    attributes: [
      uuidId(),
      { name: "name", type: "string", required: true },
      { name: "alias", type: "string", required: false },
    ],
    relationships: [
      { name: "tier", target: tier, cardinality: "many-to-one", required: true, onDelete: "restrict" },
    ],
  };
  const order: Entity = {
    name: "Order",
    attributes: [
      uuidId(),
      { name: "status", type: "string", required: true },
      { name: "note", type: "string", required: false },
    ],
    relationships: [
      { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
      { name: "referrer", target: customer, cardinality: "many-to-one", required: false, onDelete: "restrict" },
      { name: "region", target: simpleEntity("Region", "int64"), cardinality: "many-to-one", required: true, onDelete: "restrict" },
      { name: "tenant", target: simpleEntity("Tenant", "string"), cardinality: "many-to-one", required: false, onDelete: "restrict" },
      { name: "segment", target: simpleEntity("Segment", "int32"), cardinality: "many-to-one", required: false, onDelete: "restrict" },
      { name: "budget", target: simpleEntity("Budget", "decimal"), cardinality: "many-to-one", required: false, onDelete: "restrict" },
      { name: "deliveryDate", target: simpleEntity("Day", "date"), cardinality: "many-to-one", required: false, onDelete: "restrict" },
      { name: "scheduledAt", target: simpleEntity("Moment", "datetime"), cardinality: "many-to-one", required: false, onDelete: "restrict" },
      { name: "flag", target: simpleEntity("Flag", "boolean"), cardinality: "many-to-one", required: false, onDelete: "restrict" },
    ],
  };
  const shipment: Entity = {
    name: "Shipment",
    attributes: [
      { name: "status", type: "string", required: true },
      { ...uuidId(), name: "id" },
      { name: "note", type: "string", required: false },
    ],
    relationships: [
      { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
    ],
  };
  const link: Entity = {
    name: "Link",
    attributes: [
      { ...uuidId(), required: false },
      { name: "label", type: "string", required: false },
    ],
    relationships: [
      { name: "order", target: order, cardinality: "many-to-one", required: true, onDelete: "restrict" },
    ],
  };
  return {
    schemaVersion: "1.1",
    name: "orders",
    namespace,
    entities: [
      order,
      shipment,
      customer,
      tier,
      simpleEntity("Region", "int64"),
      simpleEntity("Tenant", "string"),
      simpleEntity("Segment", "int32"),
      simpleEntity("Budget", "decimal"),
      simpleEntity("Day", "date"),
      simpleEntity("Moment", "datetime"),
      simpleEntity("Flag", "boolean"),
      link,
    ],
  };
}

function buildRequest(): GenerationRequest {
  return {
    application: buildApplication(),
    profile: {
      id: "java-spring-clean-multimodule",
      version: "0.1.0",
      technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
      architecture: { style: "clean-architecture" },
      templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
      modules,
    },
    modules,
  };
}

interface ManifestEntry {
  readonly template: string;
  readonly output: string;
}

function readManifestEntries(): ReadonlyMap<string, ManifestEntry> {
  const manifest = readFileSync(join(templatePack, "manifest.yaml"), "utf8");
  const entries = new Map<string, ManifestEntry>();
  for (const match of manifest.matchAll(/  - id: ([^\n]+)\n    module: [^\n]+\n    template: ([^\n]+)\n    output: ([^\n]+)/g)) {
    entries.set(match[1]!.trim(), { template: match[2]!.trim(), output: match[3]!.trim() });
  }
  return entries;
}

function renderOutputPath(output: string, variables: Readonly<Record<string, string>>): string {
  return output.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => variables[key] ?? "");
}

async function listJavaSources(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) files.push(...await listJavaSources(path));
    else if (entry.name.endsWith(".java")) files.push(path);
  }
  return files;
}

function classNameFromSource(source: string): string {
  const packageName = source.match(/^package ([^;]+);/m)?.[1];
  const className = source.match(/\b(?:public\s+)?(?:final\s+)?(?:class|interface|record|enum|@interface)\s+([A-Za-z0-9_]+)/)?.[1]
    ?? source.match(/\bpublic\s+record\s+([A-Za-z0-9_]+)/)?.[1];
  if (packageName === undefined || className === undefined) {
    throw new Error("Cannot derive package/class name from generated source.");
  }
  return `${packageName}.${className}`;
}

describe("internal Java relationship render", () => {
  it("renders, compiles and executes real generated Core/REST artifacts", async () => {
    const request = buildRequest();
    const engine = new NunjucksTemplateEngine([templatePack]);
    const manifest = readManifestEntries();
    const core = new JavaSpringCleanMultimoduleCoreArtifactProducer().produce(request);
    const rest = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(request);
    const dir = await mkdtemp(join(tmpdir(), "ccg-rel-core-"));
    const files: string[] = [];

    async function write(path: string, content: string): Promise<void> {
      const full = join(dir, path);
      await mkdir(join(full, ".."), { recursive: true });
      await writeFile(full, content);
      if (full.endsWith(".java")) files.push(full);
    }

    async function renderArtifacts(artifacts: readonly TemplateInvocation[]): Promise<Map<string, string>> {
      const rendered = new Map<string, string>();
      for (const invocation of artifacts) {
        // The sub-resource controller needs the real Spring MVC and OpenAPI APIs, which this stubbed harness does not
        // model. Its sources are compiled and run by the Maven reactor smoke and by the render tests instead.
        if (invocation.templateId.startsWith("entrypoints-rest-sub-resource")) continue;
        const entry = manifest.get(invocation.templateId);
        if (entry === undefined) throw new Error(`No manifest entry for '${invocation.templateId}'.`);
        const source = await engine.render(entry.template, invocation.model);
        const variables = (invocation.outputVariables ?? {}) as Record<string, string>;
        const output = renderOutputPath(entry.output, variables);
        await write(output, source);
        rendered.set(invocation.templateId, source);
      }
      return rendered;
    }

    try {
      await renderArtifacts(core);
      await renderArtifacts(rest);

      const featureArtifacts = [
        ...core.filter((artifact) => artifact.templateId === "core-domain-validation-test"),
      ].map((artifact) => `${artifact.outputVariables?.domainName}:${artifact.outputVariables?.className}`);
      expect(featureArtifacts).toContain("link:LinkValidationTests");
      expect(featureArtifacts).toContain("order:OrderValidationTests");
      expect(featureArtifacts).toContain("customer:CustomerValidationTests");

      const orderInteractorTest = await engine.render(
        "core/usecase/patch/interactor-test.java.njk",
        core.find((artifact) => artifact.templateId === "core-patch-usecase-interactor-test" && artifact.outputVariables?.domainName === "order")!.model,
      );
      expect(orderInteractorTest).toContain("shouldPreserveAbsentReferrerId");
      expect(orderInteractorTest).toContain("shouldAcceptNullReferrerIdWhenOptional");
      expect(orderInteractorTest).toContain("shouldAcceptSuppliedReferrerIdWhenOptional");
      expect(orderInteractorTest).toContain("shouldRejectNullCustomerIdWhenProvided");
      expect(orderInteractorTest).toContain('"order.customerId.required"');

      const orderControllerTest = await engine.render(
        "entrypoints-rest/domain/controller-test.java.njk",
        rest.find((artifact) => artifact.templateId === "entrypoints-rest-controller-test" && artifact.outputVariables?.domainName === "order")!.model,
      );
      expect(orderControllerTest).toContain("private static final UUID ORDER_CUSTOMER_ID = UUID.fromString(");
      expect(orderControllerTest).toContain("new Order(");
      expect(orderControllerTest).toContain("new Customer(");
      expect(orderControllerTest).toContain("TOMBSTONE_EXPECTED_BODY");
      expect(orderControllerTest).toContain("shouldPatchWithReferrerIdOmitted");
      expect(orderControllerTest).toContain("shouldPatchWithReferrerIdExplicitNull");
      expect(orderControllerTest).toContain("shouldPatchWithReferrerIdSupplied");

      const shipmentCreateCommand = core.find((artifact) => artifact.templateId === "core-create-command" && artifact.outputVariables?.domainName === "shipment");
      expect((shipmentCreateCommand?.model as { fields: { name: string }[] }).fields.map((field) => field.name))
        .toEqual(["id", "status", "note", "customerId"]);
      const shipmentUpdateCommand = core.find((artifact) => artifact.templateId === "core-update-command" && artifact.outputVariables?.domainName === "shipment");
      expect((shipmentUpdateCommand?.model as { fields: { name: string }[] }).fields.map((field) => field.name))
        .toEqual(["id", "status", "note", "customerId"]);
      const shipmentPatchCommand = core.find((artifact) => artifact.templateId === "core-patch-command" && artifact.outputVariables?.domainName === "shipment");
      expect((shipmentPatchCommand?.model as { fields: { name: string }[] }).fields.map((field) => field.name))
        .toEqual(["id", "status", "statusProvided", "note", "noteProvided", "customerId", "customerIdProvided"]);
      const shipmentCreateTest = core.find((artifact) => artifact.templateId === "core-create-usecase-interactor-test" && artifact.outputVariables?.domainName === "shipment");
      expect((shipmentCreateTest?.model as { commandArguments: string[] }).commandArguments).toEqual([
        'UUID.fromString("11111111-1111-1111-1111-111111111112")',
        '"sample"',
        '"sample-3"',
        'UUID.fromString("11111111-1111-1111-1111-111111111112")',
      ]);
      const shipmentCreateRequest = rest.find((artifact) => artifact.templateId === "entrypoints-rest-domain-create-request" && artifact.outputVariables?.domainName === "shipment");
      expect(shipmentCreateRequest?.model).toMatchObject({
        components: [
          { name: "status", type: "String" },
          { name: "id", type: "UUID" },
          { name: "note", type: "String" },
          { name: "customerId", type: "UUID" },
        ],
        commandArguments: ["id", "status", "note", "customerId"],
      });
      const shipmentUpdateRequest = rest.find((artifact) => artifact.templateId === "entrypoints-rest-domain-update-request" && artifact.outputVariables?.domainName === "shipment");
      expect(shipmentUpdateRequest?.model).toMatchObject({
        components: [
          { name: "status", type: "String" },
          { name: "note", type: "String" },
          { name: "customerId", type: "UUID" },
        ],
        commandArguments: ["id", "status", "note", "customerId"],
      });
      const shipmentControllerTest = await engine.render(
        "entrypoints-rest/domain/controller-test.java.njk",
        rest.find((artifact) => artifact.templateId === "entrypoints-rest-controller-test" && artifact.outputVariables?.domainName === "shipment")!.model,
      );
      expect(shipmentControllerTest).toContain("new CreateShipmentCommand(SHIPMENT_ID, SHIPMENT_STATUS, SHIPMENT_NOTE, SHIPMENT_CUSTOMER_ID);");
      expect(shipmentControllerTest).toContain("new UpdateShipmentCommand(SHIPMENT_ID, SHIPMENT_STATUS, SHIPMENT_NOTE, SHIPMENT_CUSTOMER_ID);");
      expect(shipmentControllerTest).toContain("new PatchShipmentCommand(SHIPMENT_ID, SHIPMENT_STATUS, true, SHIPMENT_NOTE, true, SHIPMENT_CUSTOMER_ID, true);");
      expect(shipmentControllerTest).toContain("new Shipment(SHIPMENT_STATUS, SHIPMENT_ID, SHIPMENT_NOTE,");

      const tenantControllerTest = await engine.render(
        "entrypoints-rest/domain/controller-test.java.njk",
        rest.find((artifact) => artifact.templateId === "entrypoints-rest-controller-test" && artifact.outputVariables?.domainName === "tenant")!.model,
      );
      expect(tenantControllerTest).toContain("void shouldRejectInvalidIdentifier() throws Exception");
      expect(tenantControllerTest).toContain(".content(\"{\\\"id\\\":[],\\\"label\\\":\\\"sample-2\\\"}\")");
      expect(tenantControllerTest).not.toContain("/not-an-identifier");

      const customerInteractorTest = await engine.render(
        "core/usecase/create/interactor-test.java.njk",
        core.find((artifact) => artifact.templateId === "core-create-usecase-interactor-test" && artifact.outputVariables?.domainName === "customer")!.model,
      );
      expect(customerInteractorTest).toContain("new CreateCustomerUseCaseInteractor(gateway)");
      expect(customerInteractorTest).not.toContain("getLocalDateTime");
      const customerCreateInteractor = await engine.render(
        "core/usecase/create/interactor.java.njk",
        core.find((artifact) => artifact.templateId === "core-create-usecase-interactor" && artifact.outputVariables?.domainName === "customer")!.model,
      );
      expect(customerCreateInteractor).not.toContain("secondaryDependencyType");
      expect(customerCreateInteractor).toContain("customerGateway.createWithRelationships(command)");

      const testRoots = [
        join(dir, "core", "src", "test", "java"),
        join(dir, "entrypoints", "rest", "src", "test", "java"),
      ];
      const testClassNames: string[] = [];
      for (const root of testRoots) {
        for (const path of await listJavaSources(root)) {
          const source = readFileSync(path, "utf8");
          const className = classNameFromSource(source);
          if (className.endsWith("ControllerTests") || className.endsWith("RestTestApplication")) continue;
          if (!source.includes("@Test")) continue;
          testClassNames.push(className);
        }
      }
      expect(testClassNames).toEqual(expect.arrayContaining([
        `${namespace}.core.domains.order.usecase.create.CreateOrderUseCaseInteractorTests`,
        `${namespace}.core.domains.order.usecase.patch.PatchOrderUseCaseInteractorTests`,
        `${namespace}.core.domains.shipment.usecase.create.CreateShipmentUseCaseInteractorTests`,
        `${namespace}.core.domains.shipment.usecase.update.UpdateShipmentUseCaseInteractorTests`,
        `${namespace}.core.domains.shipment.usecase.patch.PatchShipmentUseCaseInteractorTests`,
        `${namespace}.core.domains.shipment.model.ShipmentValidationTests`,
        `${namespace}.core.domains.customer.usecase.patch.PatchCustomerUseCaseInteractorTests`,
        `${namespace}.core.domains.link.model.LinkValidationTests`,
        `${namespace}.core.common.filter.FilterConditionTests`,
        `${namespace}.entrypoint.rest.common.filter.RestFilterParserTests`,
      ]));

      await writeExternalValidationStubs(write);
      await writeExternalRestStubs(write);
      await write("Harness.java", buildHarnessSource(testClassNames));
      const argFile = join(dir, "sources.txt");
      await writeFile(argFile, files.join("\n"));
      execFileSync("javac", ["-d", dir, `@${argFile}`], { stdio: "pipe", maxBuffer: 32 * 1024 * 1024 });
      execFileSync("java", ["-cp", dir, "Harness"], { stdio: "pipe", maxBuffer: 32 * 1024 * 1024 });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 180_000);
});

async function writeExternalValidationStubs(write: (path: string, content: string) => Promise<void>): Promise<void> {
  await write("jakarta/validation/constraints/NotNull.java", `package jakarta.validation.constraints;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.FIELD, ElementType.METHOD, ElementType.PARAMETER, ElementType.TYPE_USE})
public @interface NotNull { String message() default "{jakarta.validation.constraints.NotNull.message}"; }
`);
  await write("jakarta/validation/Path.java", `package jakarta.validation;
public interface Path { }
`);
  await write("jakarta/validation/ConstraintViolation.java", `package jakarta.validation;
public interface ConstraintViolation<T> {
  String getMessage();
  String getMessageTemplate();
  Path getPropertyPath();
}
`);
  await write("jakarta/validation/MessageInterpolator.java", `package jakarta.validation;
public interface MessageInterpolator {
  String interpolate(String messageTemplate, Context context);
  String interpolate(String messageTemplate, Context context, java.util.Locale locale);
  interface Context { }
}
`);
  await write("jakarta/validation/Validator.java", `package jakarta.validation;
import java.util.Set;
public interface Validator { <T> Set<ConstraintViolation<T>> validate(T object); }
`);
  await write("jakarta/validation/ValidatorFactory.java", `package jakarta.validation;
public interface ValidatorFactory { Validator getValidator(); }
`);
  await write("jakarta/validation/Configuration.java", `package jakarta.validation;
public interface Configuration {
  Configuration messageInterpolator(MessageInterpolator interpolator);
  ValidatorFactory buildValidatorFactory();
}
`);
  await write("jakarta/validation/Validation.java", `package jakarta.validation;
import jakarta.validation.constraints.NotNull;
import java.lang.reflect.Field;
import java.util.HashSet;
import java.util.Set;
public final class Validation {
  private Validation() { }
  public static Provider byDefaultProvider() { return new Provider(); }
  public static final class Provider {
    public Configuration configure() {
      return new Configuration() {
        public Configuration messageInterpolator(MessageInterpolator interpolator) { return this; }
        public ValidatorFactory buildValidatorFactory() {
          return () -> new Validator() {
            public <T> Set<ConstraintViolation<T>> validate(T object) {
              Set<ConstraintViolation<T>> violations = new HashSet<>();
              for (Class<?> type = object.getClass(); type != null && type != Object.class; type = type.getSuperclass()) {
                for (Field field : type.getDeclaredFields()) {
                  NotNull annotation = field.getAnnotation(NotNull.class);
                  if (annotation == null) continue;
                  field.setAccessible(true);
                  try {
                    if (field.get(object) != null) continue;
                  } catch (IllegalAccessException error) {
                    throw new IllegalStateException(error);
                  }
                  final String fieldName = field.getName();
                  violations.add(new ConstraintViolation<T>() {
                    public String getMessage() { return "must not be null"; }
                    public String getMessageTemplate() { return annotation.message(); }
                    public Path getPropertyPath() {
                      return new Path() { public String toString() { return fieldName; } };
                    }
                  });
                }
              }
              return violations;
            }
          };
        }
      };
    }
  }
}
`);
}

async function writeExternalRestStubs(write: (path: string, content: string) => Promise<void>): Promise<void> {
  await write("org/junit/jupiter/api/BeforeEach.java", `package org.junit.jupiter.api;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface BeforeEach { }
`);
  await write("org/junit/jupiter/api/Test.java", `package org.junit.jupiter.api;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface Test { }
`);
  await write("org/junit/jupiter/api/function/Executable.java", `package org.junit.jupiter.api.function;
@FunctionalInterface
public interface Executable { void execute() throws Throwable; }
`);
  await write("org/junit/jupiter/api/Assertions.java", `package org.junit.jupiter.api;
import java.util.Objects;
import org.junit.jupiter.api.function.Executable;
public final class Assertions {
  private Assertions() { }
  public static void assertEquals(Object expected, Object actual) {
    if (!Objects.equals(expected, actual)) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertEquals(int expected, int actual) {
    if (expected != actual) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertEquals(int expected, Integer actual) {
    if (actual == null || expected != actual) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertEquals(Integer expected, int actual) {
    if (expected == null || expected != actual) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertEquals(long expected, long actual) {
    if (expected != actual) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertEquals(long expected, Long actual) {
    if (actual == null || expected != actual) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertEquals(Long expected, long actual) {
    if (expected == null || expected != actual) throw new AssertionError("expected: <" + expected + "> but was: <" + actual + ">");
  }
  public static void assertSame(Object expected, Object actual) {
    if (expected != actual) throw new AssertionError("expected same instance");
  }
  public static void assertTrue(boolean condition) { if (!condition) throw new AssertionError("expected true"); }
  public static void assertFalse(boolean condition) { if (condition) throw new AssertionError("expected false"); }
  public static <T extends Throwable> T assertThrows(Class<T> expected, Executable executable) {
    try {
      executable.execute();
    } catch (Throwable error) {
      if (expected.isInstance(error)) return expected.cast(error);
      throw new AssertionError("unexpected exception type: " + error.getClass().getName(), error);
    }
    throw new AssertionError("expected " + expected.getName() + " to be thrown");
  }
}
`);
  await write("io/swagger/v3/oas/annotations/media/Schema.java", `package io.swagger.v3.oas.annotations.media;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface Schema {
  String description() default "";
  String type() default "";
  String format() default "";
  String defaultValue() default "";
  String minimum() default "";
  Class<?> implementation() default Object.class;
}
`);
  await write("io/swagger/v3/oas/annotations/media/ArraySchema.java", `package io.swagger.v3.oas.annotations.media;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface ArraySchema { Schema schema() default @Schema; }
`);
  await write("io/swagger/v3/oas/annotations/media/Content.java", `package io.swagger.v3.oas.annotations.media;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface Content { Schema schema() default @Schema; }
`);
  await write("io/swagger/v3/oas/annotations/Operation.java", `package io.swagger.v3.oas.annotations;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface Operation { String summary() default ""; String description() default ""; }
`);
  await write("io/swagger/v3/oas/annotations/Parameters.java", `package io.swagger.v3.oas.annotations;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface Parameters { Parameter[] value(); }
`);
  await write("io/swagger/v3/oas/annotations/Parameter.java", `package io.swagger.v3.oas.annotations;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import java.lang.annotation.Repeatable;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
@Repeatable(Parameters.class)
public @interface Parameter {
  String name() default "";
  String description() default "";
  String example() default "";
  boolean required() default false;
  ParameterIn in() default ParameterIn.DEFAULT;
  ArraySchema array() default @ArraySchema;
  Schema schema() default @Schema;
}
`);
  await write("io/swagger/v3/oas/annotations/enums/ParameterIn.java", `package io.swagger.v3.oas.annotations.enums;
public enum ParameterIn { DEFAULT, PATH, QUERY, HEADER, COOKIE }
`);
  await write("io/swagger/v3/oas/annotations/headers/Header.java", `package io.swagger.v3.oas.annotations.headers;
import io.swagger.v3.oas.annotations.media.Schema;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface Header {
  String name() default "";
  String description() default "";
  Schema schema() default @Schema;
}
`);
  await write("io/swagger/v3/oas/annotations/responses/ApiResponse.java", `package io.swagger.v3.oas.annotations.responses;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.Content;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface ApiResponse {
  String responseCode() default "";
  String description() default "";
  Header[] headers() default {};
  Content[] content() default {};
}
`);
  await write("io/swagger/v3/oas/annotations/responses/ApiResponses.java", `package io.swagger.v3.oas.annotations.responses;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface ApiResponses { ApiResponse[] value(); }
`);
  await write("io/swagger/v3/oas/annotations/tags/Tag.java", `package io.swagger.v3.oas.annotations.tags;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
@Retention(RetentionPolicy.RUNTIME)
public @interface Tag { String name() default ""; String description() default ""; }
`);
  await write("org/springframework/http/MediaType.java", `package org.springframework.http;
public final class MediaType {
  public static final MediaType APPLICATION_JSON = new MediaType();
  private MediaType() { }
}
`);
  await write("org/springframework/http/ResponseEntity.java", `package org.springframework.http;
import java.net.URI;
public final class ResponseEntity<T> {
  private final int status;
  private final URI location;
  private final T body;
  private ResponseEntity(int status, URI location, T body) {
    this.status = status;
    this.location = location;
    this.body = body;
  }
  public static <T> BodyBuilder<T> created(URI location) { return new BodyBuilder<>(201, location); }
  public static BodyBuilder<Void> noContent() { return new BodyBuilder<>(204, null); }
  public int statusCode() { return status; }
  public URI location() { return location; }
  public T body() { return body; }
  public static final class BodyBuilder<T> {
    private final int status;
    private final URI location;
    private BodyBuilder(int status, URI location) { this.status = status; this.location = location; }
    public <R> ResponseEntity<R> body(R body) { return new ResponseEntity<>(status, location, body); }
    public ResponseEntity<T> build() { return new ResponseEntity<>(status, location, null); }
  }
}
`);
  const springAnnotations: readonly [string, string][] = [
    ["org/springframework/web/bind/annotation/RestController.java", "package org.springframework.web.bind.annotation; public @interface RestController { }"],
    ["org/springframework/web/bind/annotation/RequestMapping.java", "package org.springframework.web.bind.annotation; public @interface RequestMapping { String[] value() default {}; }"],
    ["org/springframework/web/bind/annotation/GetMapping.java", "package org.springframework.web.bind.annotation; public @interface GetMapping { String[] value() default {}; }"],
    ["org/springframework/web/bind/annotation/PostMapping.java", "package org.springframework.web.bind.annotation; public @interface PostMapping { String[] value() default {}; }"],
    ["org/springframework/web/bind/annotation/PutMapping.java", "package org.springframework.web.bind.annotation; public @interface PutMapping { String[] value() default {}; }"],
    ["org/springframework/web/bind/annotation/PatchMapping.java", "package org.springframework.web.bind.annotation; public @interface PatchMapping { String[] value() default {}; }"],
    ["org/springframework/web/bind/annotation/DeleteMapping.java", "package org.springframework.web.bind.annotation; public @interface DeleteMapping { String[] value() default {}; }"],
    ["org/springframework/web/bind/annotation/PathVariable.java", "package org.springframework.web.bind.annotation; public @interface PathVariable { String value() default \"\"; }"],
    ["org/springframework/web/bind/annotation/RequestBody.java", "package org.springframework.web.bind.annotation; public @interface RequestBody { }"],
    ["org/springframework/web/bind/annotation/RequestParam.java", "package org.springframework.web.bind.annotation; public @interface RequestParam { String name() default \"\"; boolean required() default true; }"],
    ["org/springframework/beans/factory/annotation/Autowired.java", "package org.springframework.beans.factory.annotation; public @interface Autowired { }"],
    ["org/springframework/boot/autoconfigure/SpringBootApplication.java", "package org.springframework.boot.autoconfigure; public @interface SpringBootApplication { }"],
    ["org/springframework/boot/test/context/TestConfiguration.java", "package org.springframework.boot.test.context; public @interface TestConfiguration { }"],
    ["org/springframework/context/annotation/Bean.java", "package org.springframework.context.annotation; public @interface Bean { }"],
    ["org/springframework/context/annotation/Primary.java", "package org.springframework.context.annotation; public @interface Primary { }"],
    ["org/springframework/context/annotation/Import.java", "package org.springframework.context.annotation; public @interface Import { Class<?>[] value(); }"],
    ["org/springframework/boot/webmvc/test/autoconfigure/AutoConfigureMockMvc.java", "package org.springframework.boot.webmvc.test.autoconfigure; public @interface AutoConfigureMockMvc { boolean addFilters() default true; }"],
    ["org/springframework/boot/webmvc/test/autoconfigure/WebMvcTest.java", "package org.springframework.boot.webmvc.test.autoconfigure; public @interface WebMvcTest { Class<?>[] controllers() default {}; }"],
  ];
  for (const [path, source] of springAnnotations) await write(path, source);
  await write("org/hamcrest/Matcher.java", `package org.hamcrest;
public interface Matcher<T> { boolean matches(Object value); }
`);
  await write("org/hamcrest/Matchers.java", `package org.hamcrest;
public final class Matchers {
  private Matchers() { }
  public static <T> Matcher<T> is(T value) { return new Matcher<T>() { public boolean matches(Object actual) { return java.util.Objects.equals(value, actual); } }; }
  public static Matcher<java.util.Collection<?>> hasSize(int size) { return new Matcher<java.util.Collection<?>>() { public boolean matches(Object actual) { return actual instanceof java.util.Collection<?> c && c.size() == size; } }; }
}
`);
  await write("org/springframework/test/web/servlet/MockMvc.java", `package org.springframework.test.web.servlet;
public class MockMvc {
  public ResultActions perform(RequestBuilder request) { return new ResultActions(); }
}
`);
  await write("org/springframework/test/web/servlet/RequestBuilder.java", `package org.springframework.test.web.servlet;
import org.springframework.http.MediaType;
public final class RequestBuilder {
  public RequestBuilder content(String content) { return this; }
  public RequestBuilder contentType(MediaType type) { return this; }
  public RequestBuilder accept(MediaType type) { return this; }
}
`);
  await write("org/springframework/test/web/servlet/ResultActions.java", `package org.springframework.test.web.servlet;
public final class ResultActions {
  public ResultActions andExpect(ResultMatcher matcher) { return this; }
}
`);
  await write("org/springframework/test/web/servlet/ResultMatcher.java", `package org.springframework.test.web.servlet;
@FunctionalInterface
public interface ResultMatcher { void match(Object result); }
`);
  await write("org/springframework/test/web/servlet/request/MockMvcRequestBuilders.java", `package org.springframework.test.web.servlet.request;
import org.springframework.test.web.servlet.RequestBuilder;
public final class MockMvcRequestBuilders {
  private MockMvcRequestBuilders() { }
  public static RequestBuilder get(String path) { return new RequestBuilder(); }
  public static RequestBuilder post(String path) { return new RequestBuilder(); }
  public static RequestBuilder put(String path) { return new RequestBuilder(); }
  public static RequestBuilder patch(String path) { return new RequestBuilder(); }
  public static RequestBuilder delete(String path) { return new RequestBuilder(); }
}
`);
  await write("org/springframework/test/web/servlet/result/MockMvcResultMatchers.java", `package org.springframework.test.web.servlet.result;
import org.hamcrest.Matcher;
import org.springframework.test.web.servlet.ResultMatcher;
public final class MockMvcResultMatchers {
  private MockMvcResultMatchers() { }
  public static StatusResultMatchers status() { return new StatusResultMatchers(); }
  public static ContentResultMatchers content() { return new ContentResultMatchers(); }
  public static HeaderResultMatchers header() { return new HeaderResultMatchers(); }
  public static JsonPathResultMatchers jsonPath(String expression, Object... expected) { return new JsonPathResultMatchers(); }
  public static final class StatusResultMatchers {
    public ResultMatcher isOk() { return matcher(); }
    public ResultMatcher isCreated() { return matcher(); }
    public ResultMatcher isNoContent() { return matcher(); }
    public ResultMatcher isBadRequest() { return matcher(); }
    public ResultMatcher is4xxClientError() { return matcher(); }
    private static ResultMatcher matcher() { return value -> { }; }
  }
  public static final class ContentResultMatchers {
    public ResultMatcher json(String content) { return value -> { }; }
  }
  public static final class HeaderResultMatchers {
    public ResultMatcher string(String name, String expected) { return value -> { }; }
  }
  public static final class JsonPathResultMatchers implements ResultMatcher {
    public void match(Object result) { }
  }
}
`);
  await write("org/mockito/ArgumentMatchers.java", `package org.mockito;
public final class ArgumentMatchers {
  private ArgumentMatchers() { }
  public static <T> T any() { return null; }
}
`);
  await write("org/mockito/VerificationMode.java", `package org.mockito;
public interface VerificationMode { }
`);
  await write("org/mockito/OngoingStubbing.java", `package org.mockito;
public interface OngoingStubbing<T> { OngoingStubbing<T> thenReturn(T value); }
`);
  await write("org/mockito/Mockito.java", `package org.mockito;
public final class Mockito {
  private Mockito() { }
  @SuppressWarnings("unchecked")
  public static <T> T mock(Class<T> type) { return (T) null; }
  public static <T> OngoingStubbing<T> when(T methodCall) {
    return new OngoingStubbing<T>() { public OngoingStubbing<T> thenReturn(T value) { return this; } };
  }
  public static VerificationMode times(int count) { return new VerificationMode() { }; }
  public static <T> T verify(T mock, VerificationMode mode) { return mock; }
  public static void verifyNoMoreInteractions(Object... mocks) { }
  public static void reset(Object... mocks) { }
}
`);
}

function buildHarnessSource(testClassNames: readonly string[]): string {
  const classes = testClassNames.map((name) => `"${name}"`).join(",\n      ");
  return `import java.math.BigDecimal;
import java.net.URI;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import io.example.core.common.exception.ValidationException;
import io.example.core.common.filter.FilterExpression;
import io.example.core.common.paging.PageRequest;
import io.example.core.common.paging.PageResult;
import io.example.core.domains.budget.model.Budget;
import io.example.core.domains.customer.gateway.CustomerGateway;
import io.example.core.domains.customer.model.Customer;
import io.example.core.domains.customer.model.CustomerTombstone;
import io.example.core.domains.customer.usecase.create.CreateCustomerCommand;
import io.example.core.domains.customer.usecase.create.CreateCustomerUseCase;
import io.example.core.domains.customer.usecase.create.CreateCustomerUseCaseInteractor;
import io.example.core.domains.customer.usecase.patch.PatchCustomerCommand;
import io.example.core.domains.customer.usecase.update.UpdateCustomerCommand;
import io.example.core.domains.day.model.Day;
import io.example.core.domains.flag.model.Flag;
import io.example.core.domains.link.model.Link;
import io.example.core.domains.moment.model.Moment;
import io.example.core.domains.order.gateway.OrderGateway;
import io.example.core.domains.order.model.Order;
import io.example.core.domains.order.model.OrderTombstone;
import io.example.core.domains.order.usecase.create.CreateOrderCommand;
import io.example.core.domains.order.usecase.create.CreateOrderUseCase;
import io.example.core.domains.order.usecase.delete.DeleteOrderUseCase;
import io.example.core.domains.order.usecase.find.FindDeletedOrderByIdUseCase;
import io.example.core.domains.order.usecase.find.FindDeletedOrdersByFilterPageUseCase;
import io.example.core.domains.order.usecase.find.FindOrderByIdUseCase;
import io.example.core.domains.order.usecase.find.FindOrdersByFilterPageUseCase;
import io.example.core.domains.order.usecase.patch.PatchOrderCommand;
import io.example.core.domains.order.usecase.patch.PatchOrderUseCase;
import io.example.core.domains.order.usecase.restore.RestoreOrderUseCase;
import io.example.core.domains.order.usecase.update.UpdateOrderCommand;
import io.example.core.domains.order.usecase.update.UpdateOrderUseCase;
import io.example.core.domains.region.model.Region;
import io.example.core.domains.segment.model.Segment;
import io.example.core.domains.shipment.model.Shipment;
import io.example.core.domains.shipment.model.ShipmentTombstone;
import io.example.core.domains.shipment.usecase.create.CreateShipmentCommand;
import io.example.core.domains.shipment.usecase.patch.PatchShipmentCommand;
import io.example.core.domains.shipment.usecase.update.UpdateShipmentCommand;
import io.example.core.domains.tier.model.Tier;
import io.example.core.domains.tenant.model.Tenant;
import io.example.entrypoint.rest.domains.customer.CustomerResponse;
import io.example.entrypoint.rest.domains.order.OrderController;
import io.example.entrypoint.rest.common.OrderPageResponse;
import io.example.entrypoint.rest.domains.order.OrderResponse;
import io.example.entrypoint.rest.domains.order.OrderTombstoneResponse;
import io.example.entrypoint.rest.domains.order.request.CreateOrderRequest;
import io.example.entrypoint.rest.domains.order.request.PatchOrderRequest;
import io.example.entrypoint.rest.domains.order.request.UpdateOrderRequest;
import io.example.entrypoint.rest.domains.shipment.ShipmentController;
import io.example.entrypoint.rest.domains.shipment.request.CreateShipmentRequest;
import io.example.entrypoint.rest.domains.shipment.request.PatchShipmentRequest;
import io.example.entrypoint.rest.domains.shipment.request.UpdateShipmentRequest;
import org.springframework.http.ResponseEntity;

public class Harness {
  private static void check(boolean condition, String message) {
    if (!condition) throw new AssertionError(message);
  }

  private static Customer customer(UUID id, Tier tier) {
    return new Customer(
        id,
        "customer-name",
        "customer-alias",
        LocalDateTime.parse("2026-01-15T10:30:00"),
        LocalDateTime.parse("2026-01-15T10:31:00"),
        tier);
  }

  private static void runGeneratedTests() {
    String[] testClasses = {
      ${classes}
    };
    for (String className : testClasses) {
      try {
        Class<?> type = Class.forName(className);
        var constructor = type.getDeclaredConstructor();
        constructor.setAccessible(true);
        Object instance = constructor.newInstance();
        int executed = 0;
        for (var method : type.getDeclaredMethods()) {
          if (method.getAnnotation(org.junit.jupiter.api.Test.class) == null) continue;
          executed++;
          method.setAccessible(true);
          try {
            method.invoke(instance);
          } catch (java.lang.reflect.InvocationTargetException error) {
            throw new AssertionError(className + "." + method.getName(), error.getCause());
          }
        }
        check(executed > 0, "No tests executed for " + className);
      } catch (ReflectiveOperationException error) {
        throw new RuntimeException("Failed to execute " + className, error);
      }
    }
  }

  private static ValidationException expectValidation(Runnable action, String description) {
    try {
      action.run();
    } catch (ValidationException error) {
      return error;
    }
    throw new AssertionError("Expected ValidationException for " + description);
  }

  public static void main(String[] args) {
    runGeneratedTests();

    Tier tier = new Tier(UUID.fromString("00000000-0000-0000-0000-000000000101"), "gold");
    Customer customer = customer(UUID.fromString("00000000-0000-0000-0000-000000000102"), tier);
    Customer referrer = customer(UUID.fromString("00000000-0000-0000-0000-000000000103"), tier);
    Region region = new Region(11L, "south");
    Tenant tenant = new Tenant("tenant-1", "Tenant One");
    Segment segment = new Segment(7, "retail");
    Budget budget = new Budget(new BigDecimal("130.50"), "annual");
    Day day = new Day(LocalDate.parse("2026-02-01"), "February");
    Moment moment = new Moment(OffsetDateTime.parse("2026-02-01T12:15:00Z"), "noon");
    Flag flag = new Flag(true, "priority");
    UUID orderId = UUID.fromString("00000000-0000-0000-0000-000000000100");
    Order order = new Order(
        orderId,
        "open",
        "note",
        customer,
        referrer,
        region,
        tenant,
        segment,
        budget,
        day,
        moment,
        flag);

    ValidationException missingCustomer = expectValidation(
        () -> new Order(orderId, "open", "note", null, referrer, region, tenant, segment, budget, day, moment, flag),
        "missing required relationship customer");
    check(missingCustomer.getFields().stream().anyMatch(field -> field.name().equals("customer")), "domain validation should report relationship property name");
    ValidationException linkMissingOrder = expectValidation(() -> new Link(null, null, null), "required relationship-only validation");
    check(linkMissingOrder.getFields().stream().map(field -> field.name()).toList().equals(List.of("order")), "required relationship-only validation should report order");

    CreateOrderRequest createRequest = new CreateOrderRequest(
        orderId,
        "open",
        "note",
        customer.getId(),
        referrer.getId(),
        region.getId(),
        tenant.getId(),
        segment.getId(),
        budget.getId(),
        day.getId(),
        moment.getId(),
        flag.getId());
    CreateOrderCommand createCommand = createRequest.toCommand();
    check(createCommand.customerId().equals(customer.getId()), "create customer id");
    check(createCommand.referrerId().equals(referrer.getId()), "create referrer id");
    check(createCommand.regionId().equals(11L), "create region id");
    check(createCommand.tenantId().equals("tenant-1"), "create tenant id");
    check(createCommand.segmentId().equals(7), "create segment id");
    check(createCommand.budgetId().equals(new BigDecimal("130.50")), "create budget id");
    check(createCommand.deliveryDateId().equals(LocalDate.parse("2026-02-01")), "create date id");
    check(createCommand.scheduledAtId().equals(OffsetDateTime.parse("2026-02-01T12:15:00Z")), "create datetime id");
    check(createCommand.flagId().equals(true), "create boolean id");

    UpdateOrderRequest updateRequest = new UpdateOrderRequest(
        "closed",
        "updated",
        customer.getId(),
        referrer.getId(),
        region.getId(),
        tenant.getId(),
        segment.getId(),
        budget.getId(),
        day.getId(),
        moment.getId(),
        flag.getId());
    UpdateOrderCommand updateCommand = updateRequest.toCommand(orderId);
    check(updateCommand.id().equals(orderId) && updateCommand.status().equals("closed"), "update command attributes");
    check(updateCommand.customerId().equals(customer.getId()) && updateCommand.flagId().equals(true), "update command relationships");

    PatchOrderRequest absentReferrer = new PatchOrderRequest();
    absentReferrer.setStatus("patched");
    PatchOrderCommand absentReferrerCommand = absentReferrer.toCommand(orderId);
    check(absentReferrerCommand.referrerId() == null, "absent optional relationship value");
    check(!absentReferrerCommand.referrerIdProvided(), "absent optional relationship presence");
    check(absentReferrerCommand.flagId() == null && !absentReferrerCommand.flagIdProvided(), "absent boolean relationship presence");

    PatchOrderRequest nullReferrer = new PatchOrderRequest();
    nullReferrer.setStatus("patched");
    nullReferrer.setReferrerId(null);
    PatchOrderCommand nullReferrerCommand = nullReferrer.toCommand(orderId);
    check(nullReferrerCommand.referrerId() == null && nullReferrerCommand.referrerIdProvided(), "explicit null optional relationship");
    check(nullReferrerCommand.customerId() == null && !nullReferrerCommand.customerIdProvided(), "absent required relationship value");

    PatchOrderRequest suppliedReferrer = new PatchOrderRequest();
    suppliedReferrer.setStatus("patched");
    suppliedReferrer.setReferrerId(referrer.getId());
    suppliedReferrer.setFlagId(false);
    PatchOrderCommand suppliedReferrerCommand = suppliedReferrer.toCommand(orderId);
    check(referrer.getId().equals(suppliedReferrerCommand.referrerId()) && suppliedReferrerCommand.referrerIdProvided(), "supplied optional relationship");
    check(Boolean.FALSE.equals(suppliedReferrerCommand.flagId()) && suppliedReferrerCommand.flagIdProvided(), "supplied boolean relationship");

    PatchOrderRequest invalidCustomer = new PatchOrderRequest();
    invalidCustomer.setStatus("patched");
    invalidCustomer.setCustomerId(null);
    ValidationException patchMissingCustomer = expectValidation(() -> invalidCustomer.toCommand(orderId), "patch required relationship null");
    check(patchMissingCustomer.getFields().size() == 1, "patch required relationship single violation");
    check(patchMissingCustomer.getFields().getFirst().name().equals("customerId"), "patch required relationship field name");
    check(patchMissingCustomer.getFields().getFirst().messageKey().equals("order.customerId.required"), "patch required relationship message key");
    check(patchMissingCustomer.getFields().getFirst().defaultMessage().equals("customerId is required."), "patch required relationship message");

    CreateCustomerCommand customerCommand = new CreateCustomerCommand(
        customer.getId(),
        "customer-name",
        "customer-alias",
        tier.getId());
    CreateCustomerUseCaseInteractor customerInteractor = new CreateCustomerUseCaseInteractor(new CustomerGateway() {
      public List<Customer> findAll() { return List.of(); }
      public List<Customer> findByFilter(FilterExpression expression) { return List.of(); }
      public PageResult<Customer> findPage(PageRequest pageRequest) { return null; }
      public PageResult<Customer> findByFilterPage(FilterExpression expression, PageRequest pageRequest) { return null; }
      public Customer findById(UUID id) { return null; }
      public CustomerTombstone findDeletedById(UUID id) { return null; }
      public PageResult<CustomerTombstone> findDeletedByFilterPage(FilterExpression expression, PageRequest pageRequest) { return null; }
      public Customer create(Customer entity) { return null; }
      public Customer update(Customer entity) { return null; }
      public void deleteById(UUID id) { }
      public void restoreById(UUID id) { }
      public Customer createWithRelationships(CreateCustomerCommand command) {
        check(command.tierId().equals(tier.getId()), "audited relationship interactor command");
        return customer;
      }
      public Customer updateWithRelationships(UpdateCustomerCommand command) { return null; }
      public Customer patchWithRelationships(PatchCustomerCommand command) { return null; }
    });
    CreateCustomerUseCase customerUseCase = customerInteractor;
    check(customerUseCase.execute(customerCommand) == customer, "audited relationship create interactor single dependency");

    OrderTombstone tombstone = new OrderTombstone(orderId, "open", "note", Instant.parse("2026-02-02T08:00:00Z"));
    CreateOrderCommand[] receivedCreate = new CreateOrderCommand[1];
    UpdateOrderCommand[] receivedUpdate = new UpdateOrderCommand[1];
    PatchOrderCommand[] receivedPatch = new PatchOrderCommand[1];
    boolean[] deleteCalled = new boolean[1];
    boolean[] restoreCalled = new boolean[1];
    OrderController controller = new OrderController(
        (expression, pageRequest) -> new PageResult<>(List.of(order), 0, 20, 1L),
        id -> order,
        command -> { receivedCreate[0] = command; return order; },
        command -> { receivedUpdate[0] = command; return order; },
        command -> { receivedPatch[0] = command; return order; },
        command -> deleteCalled[0] = true,
        (expression, pageRequest) -> new PageResult<>(List.of(tombstone), 0, 20, 1L),
        id -> tombstone,
        command -> restoreCalled[0] = true);

    ResponseEntity<OrderResponse> created = controller.create(createRequest);
    check(created.statusCode() == 201 && created.location().equals(URI.create("/orders/" + orderId)), "create response status/location");
    OrderResponse createdBody = created.body();
    check(createdBody.id().equals(orderId) && createdBody.status().equals("open") && createdBody.note().equals("note"), "create response attributes");
    check(createdBody.customerId().equals(customer.getId()) && createdBody.referrerId().equals(referrer.getId()), "create response uuid relationships");
    check(createdBody.regionId().equals(11L) && createdBody.tenantId().equals("tenant-1") && createdBody.segmentId().equals(7), "create response scalar relationships");
    check(createdBody.budgetId().equals(new BigDecimal("130.50")), "create response decimal relationship");
    check(createdBody.deliveryDateId().equals(LocalDate.parse("2026-02-01")), "create response date relationship");
    check(createdBody.scheduledAtId().equals(OffsetDateTime.parse("2026-02-01T12:15:00Z")), "create response datetime relationship");
    check(createdBody.flagId().equals(true), "create response boolean relationship");
    check(receivedCreate[0] != null && receivedCreate[0].budgetId().equals(new BigDecimal("130.50")), "controller create command");

    OrderResponse updated = controller.update(orderId, updateRequest);
    check(updated.status().equals("open") && updated.customerId().equals(customer.getId()), "controller update response");
    check(receivedUpdate[0].id().equals(orderId) && receivedUpdate[0].deliveryDateId().equals(LocalDate.parse("2026-02-01")), "controller update command");

    OrderResponse patched = controller.patch(orderId, nullReferrer);
    check(patched.referrerId().equals(referrer.getId()), "controller patch response");
    check(receivedPatch[0].referrerId() == null && receivedPatch[0].referrerIdProvided(), "controller patch presence");

    OrderResponse byId = controller.findById(orderId);
    check(byId.customerId().equals(customer.getId()) && byId.scheduledAtId().equals(OffsetDateTime.parse("2026-02-01T12:15:00Z")), "controller find by id");

    OrderPageResponse page = controller.findAll(null, 0, 20, null);
    check(page.items().size() == 1 && page.items().getFirst().flagId().equals(true), "controller page response");

    OrderTombstoneResponse deleted = controller.findDeletedById(orderId);
    check(deleted.id().equals(orderId) && deleted.deletedAt().equals(Instant.parse("2026-02-02T08:00:00Z")), "controller tombstone response");

    CustomerResponse customerResponse = CustomerResponse.from(customer);
    check(customerResponse.tierId().equals(tier.getId()), "audited response relationship id");
    check(customerResponse.createdAt().equals(LocalDateTime.parse("2026-01-15T10:30:00")), "audited response created at");
    check(customerResponse.updatedAt().equals(LocalDateTime.parse("2026-01-15T10:31:00")), "audited response updated at");

    controller.delete(orderId);
    check(deleteCalled[0], "controller delete");
    controller.restore(orderId);
    check(restoreCalled[0], "controller restore");

    UUID shipmentId = UUID.fromString("00000000-0000-0000-0000-000000000200");
    Shipment shipment = new Shipment("ready", shipmentId, "fragile", customer);
    CreateShipmentRequest shipmentCreateRequest = new CreateShipmentRequest("ready", shipmentId, "fragile", customer.getId());
    CreateShipmentCommand shipmentCreateCommand = shipmentCreateRequest.toCommand();
    check(shipmentCreateCommand.id().equals(shipmentId), "non-first identifier create command id");
    check(shipmentCreateCommand.status().equals("ready"), "non-first identifier create command status");
    check(shipmentCreateCommand.note().equals("fragile"), "non-first identifier create command note");
    check(shipmentCreateCommand.customerId().equals(customer.getId()), "non-first identifier create command relationship");

    UpdateShipmentRequest shipmentUpdateRequest = new UpdateShipmentRequest("closed", "updated", customer.getId());
    UpdateShipmentCommand shipmentUpdateCommand = shipmentUpdateRequest.toCommand(shipmentId);
    check(shipmentUpdateCommand.id().equals(shipmentId), "non-first identifier update command id");
    check(shipmentUpdateCommand.status().equals("closed"), "non-first identifier update command status");
    check(shipmentUpdateCommand.note().equals("updated"), "non-first identifier update command note");
    check(shipmentUpdateCommand.customerId().equals(customer.getId()), "non-first identifier update command relationship");

    PatchShipmentRequest shipmentPatchRequest = new PatchShipmentRequest();
    shipmentPatchRequest.setStatus("patched");
    shipmentPatchRequest.setCustomerId(customer.getId());
    PatchShipmentCommand shipmentPatchCommand = shipmentPatchRequest.toCommand(shipmentId);
    check(shipmentPatchCommand.id().equals(shipmentId), "non-first identifier patch command id");
    check(shipmentPatchCommand.status().equals("patched") && shipmentPatchCommand.statusProvided(), "non-first identifier patch command status");
    check(shipmentPatchCommand.note() == null && !shipmentPatchCommand.noteProvided(), "non-first identifier patch command omitted note");
    check(shipmentPatchCommand.customerId().equals(customer.getId()) && shipmentPatchCommand.customerIdProvided(), "non-first identifier patch command relationship");

    ShipmentTombstone shipmentTombstone = new ShipmentTombstone("ready", shipmentId, "fragile", Instant.parse("2026-02-02T08:00:00Z"));
    CreateShipmentCommand[] receivedShipmentCreate = new CreateShipmentCommand[1];
    UpdateShipmentCommand[] receivedShipmentUpdate = new UpdateShipmentCommand[1];
    PatchShipmentCommand[] receivedShipmentPatch = new PatchShipmentCommand[1];
    ShipmentController shipmentController = new ShipmentController(
        (expression, pageRequest) -> new PageResult<>(List.of(shipment), 0, 20, 1L),
        id -> shipment,
        command -> { receivedShipmentCreate[0] = command; return shipment; },
        command -> { receivedShipmentUpdate[0] = command; return shipment; },
        command -> { receivedShipmentPatch[0] = command; return shipment; },
        command -> { },
        (expression, pageRequest) -> new PageResult<>(List.of(shipmentTombstone), 0, 20, 1L),
        id -> shipmentTombstone,
        command -> { });
    ResponseEntity<io.example.entrypoint.rest.domains.shipment.ShipmentResponse> shipmentCreated = shipmentController.create(shipmentCreateRequest);
    check(shipmentCreated.statusCode() == 201 && shipmentCreated.location().equals(URI.create("/shipments/" + shipmentId)), "non-first identifier controller create response");
    check(receivedShipmentCreate[0].id().equals(shipmentId) && receivedShipmentCreate[0].status().equals("ready") && receivedShipmentCreate[0].customerId().equals(customer.getId()), "non-first identifier controller create command");
    shipmentController.update(shipmentId, shipmentUpdateRequest);
    check(receivedShipmentUpdate[0].id().equals(shipmentId) && receivedShipmentUpdate[0].status().equals("closed") && receivedShipmentUpdate[0].note().equals("updated"), "non-first identifier controller update command");
    shipmentController.patch(shipmentId, shipmentPatchRequest);
    check(receivedShipmentPatch[0].id().equals(shipmentId) && receivedShipmentPatch[0].status().equals("patched") && receivedShipmentPatch[0].customerId().equals(customer.getId()), "non-first identifier controller patch command");
  }
}
`;
}
