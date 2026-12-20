import { describe, expect, it } from "vitest";
import { pluralize } from "../src/index.js";

describe("semantic pluralization", () => {
  it.each([
    ["person", "people"], ["Person", "People"], ["SalesPerson", "SalesPeople"],
    ["child", "children"], ["Child", "Children"], ["man", "men"], ["woman", "women"], ["mouse", "mice"],
    ["PERSON", "PEOPLE"], ["Category", "Categories"], ["Box", "Boxes"], ["Brush", "Brushes"],
    ["Wallet", "Wallets"], ["OrderItem", "OrderItems"], ["ledger-entry", "ledger-entries"], ["Item2", "Item2s"],
    ["Key", "Keys"], ["Status", "Statuses"], ["Buzz", "Buzzes"], ["Church", "Churches"],
    ["Woman", "Women"], ["Mouse", "Mice"], ["XMLPerson", "XMLPeople"], ["CATEGORY", "CATEGORIES"],
  ])("pluralizes %s as %s", (name, expected) => expect(pluralize(name)).toBe(expected));
  it("uses the complete explicit plural unchanged", () => expect(pluralize("Person", "Members")).toBe("Members"));
});
