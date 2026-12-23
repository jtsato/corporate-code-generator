import { join } from "node:path";
import type { Attribute, Entity, PrimitiveType } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";
import { JavaSpringCleanMultimoduleInfraDatabaseArtifactProducer, createJavaPagingPersistenceTestModel } from "../src/index.js";
import { NunjucksTemplateEngine } from "../../template-engine-nunjucks/src/index.js";
import { selectTiedSortAttribute } from "../src/rules/JavaTiedSortAttributeRule.js";

const attribute = (name: string, type: PrimitiveType, extra: Partial<Attribute> = {}): Attribute => ({ name, type, required: true, identifier: false, ...extra });
const code = attribute("code", "string", { identifier: true });
const serial = attribute("serial", "int32", { unique: true });
const label = attribute("label", "string");
const rank = attribute("rank", "int32");
const entityOf = (attributes: readonly Attribute[], uniqueGroups?: readonly (readonly string[])[]): Entity => ({
  name: "Item",
  attributes: [...attributes],
  ...(uniqueGroups === undefined ? {} : { uniqueGroups }),
});

describe("selectTiedSortAttribute", () => {
  it("takes the first attribute that no uniqueness rule covers", () => {
    expect(selectTiedSortAttribute(entityOf([code, serial, label, rank]))).toBe(label);
    expect(selectTiedSortAttribute(entityOf([label, code]))).toBe(label);
  });

  it("skips every member of a unique group", () => {
    expect(selectTiedSortAttribute(entityOf([code, label, serial, rank], [["serial", "label"]]))).toBe(rank);
  });

  it("finds none when only the identifier and unique attributes are left", () => {
    expect(selectTiedSortAttribute(entityOf([code]))).toBeUndefined();
    expect(selectTiedSortAttribute(entityOf([code, serial]))).toBeUndefined();
    expect(selectTiedSortAttribute(entityOf([code, label, rank], [["label", "rank"]]))).toBeUndefined();
  });
});

describe("page-order scenarios of the paging persistence test", () => {
  it("saves the records from the last identifier to the first, with one tied attribute", () => {
    const model = createJavaPagingPersistenceTestModel(entityOf([code, serial, label]), "io.example");

    expect(model.records.map((record) => record.constructorArguments)).toEqual([
      ['"sample-5"', "46", '"sample"'],
      ['"sample-4"', "45", '"sample"'],
      ['"sample-3"', "44", '"sample"'],
      ['"sample-2"', "43", '"sample"'],
      ['"sample"', "42", '"sample"'],
    ]);
    expect(model.orderedIdentifiers).toEqual(['"sample"', '"sample-2"', '"sample-3"', '"sample-4"', '"sample-5"']);
  });

  it("walks every page without a sort and with a sort on the tied attribute", () => {
    const model = createJavaPagingPersistenceTestModel(entityOf([code, label]), "io.example");

    expect(model).toMatchObject({ walkTotalPages: 3, identifierJavaType: "String", identifierAccessorName: "getCode" });
    expect(model.orderScenarios).toEqual([
      { methodName: "shouldOrderByIdentifierWithoutSort", pageRequestArguments: "page, 2" },
      { methodName: "shouldOrderTiedRecordsByIdentifier", pageRequestArguments: 'page, 2, List.of(SortOrder.asc("label"))' },
    ]);
    expect(model.imports).toEqual(expect.arrayContaining(["java.util.ArrayList", "io.example.core.common.paging.SortOrder"]));
  });

  it("keeps only the walk without a sort when no attribute can be tied", () => {
    const model = createJavaPagingPersistenceTestModel(entityOf([code, serial]), "io.example");

    expect(model.orderScenarios.map((scenario) => scenario.methodName)).toEqual(["shouldOrderByIdentifierWithoutSort"]);
    expect(model.imports).not.toContain("io.example.core.common.paging.SortOrder");
  });
});

const templatePack = join(import.meta.dirname, "..", "..", "..", "template-packs", "java-spring-clean-multimodule");

describe("page order of the persistence module", () => {
  const module = { id: "infra-database", requires: ["core"] };
  const render = async (templateId: string, file: string): Promise<string> => {
    const artifact = new JavaSpringCleanMultimoduleInfraDatabaseArtifactProducer().produce({
      application: { schemaVersion: "1.0", name: "item-service", namespace: "io.example", entities: [entityOf([label, code])] },
      profile: {
        id: "java-spring-clean-multimodule",
        version: "0.1.0",
        technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
        architecture: { style: "clean-architecture" },
        templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
        modules: [module],
      },
      modules: [module],
    }).find((candidate) => candidate.templateId === templateId);
    expect(artifact).toBeDefined();
    return new NunjucksTemplateEngine([templatePack]).render(`infra-database/${file}`, artifact!.model);
  };

  it("passes the name of the identifier in every paged query of the provider", async () => {
    const provider = await render("infra-database-gateway-provider", "gateway-provider.java.njk");

    expect(provider.match(/SpringDataPageRequestMapper\.toPageable\(/g)).toHaveLength(3);
    expect(provider.match(/ {12}\),\n {12}"code"\n {8}\);/g)).toHaveLength(3);
  });

  it("ends the order with the identifier unless the request already sorts by it", async () => {
    const mapper = await render("infra-database-spring-data-page-request-mapper", "spring-data-page-request-mapper.java.njk");

    expect(mapper.match(/toPageable\(/g)).toHaveLength(1);
    expect(mapper).toContain("toPageable(PageRequest pageRequest, Map<String, String> sortPropertyMapping, String identifierProperty)");
    expect(mapper).toContain("if (orders.stream().noneMatch(order -> order.getProperty().equals(identifierProperty))) orders.add(Sort.Order.asc(identifierProperty));");
  });
});
