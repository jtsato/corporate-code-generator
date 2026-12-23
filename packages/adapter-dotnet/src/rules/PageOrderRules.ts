import type { DotNetInitializerTemplateModel } from "../model/DotNetTemplateModels.js";
import type { PersistenceOption } from "../options/PersistenceOption.js";

/** What the generated tests expect of the order of a page, as C# expressions and names. */
export interface PageOrder {
  readonly unsortedTest: string;
  readonly unsortedComment: string;
  readonly tiedTest: string;
  readonly tiedComment: string;
  /** Both samples in the order of a page, stored second sample first. */
  readonly items: readonly string[];
  readonly replacedTest: string;
  /** Both samples in the order of a page, stored first sample first. */
  readonly replacedItems: readonly string[];
  /** The pages of one record that must split the tied page without a repeat or a gap. */
  readonly tiedPages: readonly number[];
  /** One when a database orders the records: its order must not depend on how it reads them, nor its offset overflow. */
  readonly databaseTests: readonly { readonly overflowPage: number; readonly overflowSize: number }[];
}

const INSERTION_ORDER: PageOrder = {
  unsortedTest: "ReturnsThePageInInsertionOrder",
  unsortedComment: "insertion order, not the order of the identifiers",
  tiedTest: "KeepsTheInsertionOrderOfEqualValuesInBothDirections",
  tiedComment: "keep the insertion order",
  items: ["Second()", "First()"],
  replacedTest: "KeepsTheInsertionPositionOfTheReplacedEntity",
  replacedItems: ["StoredModel()", "OtherModel()"],
  tiedPages: [],
  databaseTests: [],
};

/** 2^26 pages of 64 records: an offset of 2^32, which is 0 as an Int32. */
const OVERFLOW = { overflowPage: 67_108_864, overflowSize: 64 };

/** The order of a page without a sort, and of equal sort values: `memory` keeps the insertion order, `efcore` follows the identifier (ADR-107). */
export function pageOrder(persistence: PersistenceOption, identifierType: string): PageOrder {
  if (persistence === "memory") return INSERTION_ORDER;

  // The first boolean sample is true, which sorts after false.
  const firstComesFirst = identifierType !== "bool";

  return {
    unsortedTest: "ReturnsThePageInTheOrderOfTheIdentifiers",
    unsortedComment: "the order of the identifiers, not insertion order",
    tiedTest: "OrdersEqualValuesByTheIdentifierInBothDirections",
    tiedComment: "follow the identifier",
    items: firstComesFirst ? ["First()", "Second()"] : ["Second()", "First()"],
    replacedTest: "KeepsThePositionOfTheReplacedEntity",
    replacedItems: firstComesFirst ? ["StoredModel()", "OtherModel()"] : ["OtherModel()", "StoredModel()"],
    tiedPages: [0, 1],
    databaseTests: [OVERFLOW],
  };
}

/** Two instants whose local clocks are in the opposite order, stored in a date and time of an entity. */
export interface InstantTest {
  readonly methodName: string;
  readonly field: string;
  readonly property: string;
  readonly earlier: string;
  readonly later: string;
  readonly earlierInitializers: readonly DotNetInitializerTemplateModel[];
  readonly laterInitializers: readonly DotNetInitializerTemplateModel[];
}

/**
 * The test of the first declared date and time of an entity besides its
 * identifier; none for `memory`, which stores the value as it is. A foreign key
 * is no candidate: its value must be that of a stored parent.
 */
export function instantTests(
  persistence: PersistenceOption,
  identifierName: string,
  attributes: readonly { readonly name: string; readonly property: string; readonly kind: string }[],
  samples: readonly DotNetInitializerTemplateModel[],
  secondSamples: readonly DotNetInitializerTemplateModel[],
): readonly InstantTest[] {
  if (persistence === "memory") return [];

  return attributes
    .filter(({ property, kind }) => kind === "DateTime" && property !== identifierName)
    .slice(0, 1)
    .map(({ name, property }) => {
      const withInstant = (initializers: readonly DotNetInitializerTemplateModel[], value: string): readonly DotNetInitializerTemplateModel[] =>
        initializers.map((initializer) => (initializer.name === property ? { name: property, value } : initializer));

      return {
        methodName: `Sorts${property}ByInstantAndReadsItInUtc`,
        field: name,
        property,
        earlier: "new DateTimeOffset(2025, 1, 1, 1, 0, 0, TimeSpan.FromHours(3))",
        later: "new DateTimeOffset(2024, 12, 31, 23, 0, 0, TimeSpan.Zero)",
        earlierInitializers: withInstant(samples, "earlier"),
        laterInitializers: withInstant(secondSamples, "later"),
      };
    });
}
