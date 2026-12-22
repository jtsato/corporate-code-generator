import { describe, expect, it } from "vitest";

import { alreadyExistsMessage } from "../src/rules/PersistenceMessageRules.js";
import { notFoundDefaultMessage, requiredDefaultMessage } from "../src/rules/CoreMessageRules.js";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  catalogOf,
  commonMessages,
  alreadyExistsText,
  notFoundText,
  requiredText,
  relationshipConflictText,
} from "../src/rules/LocalizationRules.js";
import { deletedParentConflict, hasChildrenConflict } from "../src/rules/RelationshipGuardRules.js";
import type { LocalizationEntity } from "../src/rules/LocalizationRules.js";

const WALLET: LocalizationEntity = {
  typeName: "Wallet",
  requiredAttributes: [{ attribute: "balance", property: "Balance" }],
};

const LEDGER: LocalizationEntity = {
  typeName: "Ledger",
  requiredAttributes: [
    { attribute: "postedAt", property: "PostedAt" },
    { attribute: "amount", property: "Amount" },
  ],
};

const PORTUGUESE_COMMON: readonly (readonly [string, string])[] = [
  ["common.conflict.value.duplicate", "O valor já está em uso."],
  ["common.error.internal-server-error", "Erro interno do servidor."],
  ["common.error.invalid-request", "Requisição inválida."],
  ["common.error.invalid-value", "Valor inválido."],
  ["common.filter.field.unsupported", "Campo de filtro não suportado."],
  ["common.identifier.required", "Identificador é obrigatório."],
  ["common.paging.page.invalid", "O índice da página deve ser maior ou igual a zero."],
  ["common.paging.size.invalid", "O tamanho da página deve ser maior que zero."],
  ["common.paging.size.too-large", "O tamanho da página deve ser menor ou igual a 100."],
  ["common.patch.field.required", "Pelo menos um campo deve ser informado."],
  ["common.rest.filter.field.unsupported", "Campo de filtro não suportado."],
  ["common.rest.filter.format.invalid", "O formato do filtro é inválido."],
  ["common.rest.filter.operator.not-allowed", "O operador de filtro não é permitido para este campo."],
  ["common.rest.filter.operator.unsupported", "Operador de filtro não suportado."],
  ["common.rest.filter.value.invalid", "O valor do filtro é inválido."],
  ["common.rest.filter.value.not-allowed", "O valor do filtro não é permitido para este operador."],
  ["common.rest.filter.value.required", "O valor do filtro é obrigatório."],
  ["common.rest.sort.direction.unsupported", "Direção de ordenação não suportada."],
  ["common.rest.sort.field.unsupported", "Campo de ordenação não suportado."],
  ["common.rest.sort.format.invalid", "O formato da ordenação é inválido."],
  ["common.sort.field.unsupported", "Campo de ordenação não suportado."],
];

const ENGLISH_COMMON: readonly (readonly [string, string])[] = [
  ["common.conflict.value.duplicate", "Value is already in use."],
  ["common.error.internal-server-error", "Internal server error."],
  ["common.error.invalid-request", "Invalid request."],
  ["common.error.invalid-value", "Invalid value."],
  ["common.filter.field.unsupported", "Unsupported filter field."],
  ["common.identifier.required", "Identifier is required."],
  ["common.paging.page.invalid", "Page index must be greater than or equal to zero."],
  ["common.paging.size.invalid", "Page size must be greater than zero."],
  ["common.paging.size.too-large", "Page size must be less than or equal to 100."],
  ["common.patch.field.required", "At least one field must be provided."],
  ["common.rest.filter.field.unsupported", "Unsupported filter field."],
  ["common.rest.filter.format.invalid", "Filter format is invalid."],
  ["common.rest.filter.operator.not-allowed", "Filter operator is not allowed for this field."],
  ["common.rest.filter.operator.unsupported", "Unsupported filter operator."],
  ["common.rest.filter.value.invalid", "Filter value is invalid."],
  ["common.rest.filter.value.not-allowed", "Filter value is not allowed for this operator."],
  ["common.rest.filter.value.required", "Filter value is required."],
  ["common.rest.sort.direction.unsupported", "Unsupported sort direction."],
  ["common.rest.sort.field.unsupported", "Unsupported sort field."],
  ["common.rest.sort.format.invalid", "Sort format is invalid."],
  ["common.sort.field.unsupported", "Unsupported sort field."],
];

const entries = (messages: readonly { readonly key: string; readonly text: string }[]): (readonly [string, string])[] =>
  messages.map(({ key, text }) => [key, text]);

describe("LocalizationRules", () => {
  it("allows English as the default and Brazilian Portuguese, each with the language it collapses to", () => {
    expect(DEFAULT_LOCALE).toBe("en");
    expect(SUPPORTED_LOCALES).toEqual([
      { tag: "en", language: "en" },
      { tag: "pt-BR", language: "pt" },
    ]);
  });

  it("gives the exact common texts of every locale, sorted ordinally by key", () => {
    expect(entries(commonMessages("pt-BR"))).toEqual(PORTUGUESE_COMMON);
    expect(entries(commonMessages("en"))).toEqual(ENGLISH_COMMON);
  });

  it("gives the entity-specific texts of every locale in the neutral form of the generated identifier", () => {
    expect(requiredText("pt-BR", "Balance")).toBe("O campo Balance é obrigatório.");
    expect(notFoundText("pt-BR", "Wallet")).toBe("Recurso Wallet não encontrado.");
    expect(requiredText("en", "Balance")).toBe("Balance is required.");
    expect(notFoundText("en", "Wallet")).toBe("Wallet was not found.");
  });

  it("makes the English text the default message of the rule for every entity-specific key", () => {
    expect(requiredText("en", "PostedAt")).toBe(requiredDefaultMessage("PostedAt"));
    expect(notFoundText("en", "Ledger")).toBe(notFoundDefaultMessage("Ledger"));
    expect(alreadyExistsText("pt-BR", "Wallet")).toBe("Recurso Wallet já existe.");
    expect(alreadyExistsText("en", "Wallet")).toBe(alreadyExistsMessage("Wallet"));
  });

  it("rejects a locale that is not supported", () => {
    expect(() => requiredText("fr", "Balance")).toThrow("Unsupported locale: fr");
    expect(() => notFoundText("fr", "Wallet")).toThrow("Unsupported locale: fr");
    expect(() => alreadyExistsText("fr", "Wallet")).toThrow("Unsupported locale: fr");
    expect(() => commonMessages("fr")).toThrow("Unsupported locale: fr");
    expect(() => catalogOf("fr", [])).toThrow("Unsupported locale: fr");
  });

  it("lists the common keys, then every entity in model order with its required attributes in attribute order then its not-found and already-exists messages", () => {
    const catalog = catalogOf("pt-BR", [WALLET, LEDGER]);

    expect(entries(catalog)).toEqual([
      ...PORTUGUESE_COMMON,
      ["wallet.balance.required", "O campo Balance é obrigatório."],
      ["wallet.not-found", "Recurso Wallet não encontrado."],
      ["wallet.already-exists", "Recurso Wallet já existe."],
      ["ledger.postedAt.required", "O campo PostedAt é obrigatório."],
      ["ledger.amount.required", "O campo Amount é obrigatório."],
      ["ledger.not-found", "Recurso Ledger não encontrado."],
      ["ledger.already-exists", "Recurso Ledger já existe."],
    ]);
    expect(entries(catalogOf("en", [LEDGER]))).toEqual([
      ...ENGLISH_COMMON,
      ["ledger.postedAt.required", "PostedAt is required."],
      ["ledger.amount.required", "Amount is required."],
      ["ledger.not-found", "Ledger was not found."],
      ["ledger.already-exists", "Ledger already exists."],
    ]);
  });

  it("ends an entity with the conflicts of its relationships, in the sentences of the Java Golden Path", () => {
    const relationshipConflicts = [
      hasChildrenConflict("Customer", "Order", "Orders"),
      deletedParentConflict("Order", "BillingCustomer", "Customer"),
    ];
    const conflictsOf = (tag: string): unknown => entries(catalogOf(tag, [{ typeName: "Order", requiredAttributes: [], relationshipConflicts }])).slice(-3);

    expect(conflictsOf("en")).toEqual([
      ["order.already-exists", "Order already exists."],
      ["customer.has-orders", "Customer has active orders."],
      ["order.billing-customer-deleted", "Order cannot be restored because its billing customer is deleted."],
    ]);
    expect(conflictsOf("pt-BR")).toEqual([
      ["order.already-exists", "Recurso Order já existe."],
      ["customer.has-orders", "Customer: existem registros ativos de Order."],
      ["order.billing-customer-deleted", "Order: não é possível restaurar porque o registro de Customer foi excluído."],
    ]);
    expect(() => relationshipConflictText("fr", relationshipConflicts[0]!)).toThrow("Unsupported locale: fr");
  });

  it("contributes only the not-found and already-exists messages for an identifier-only entity and nothing for no entity", () => {
    expect(catalogOf("en", [{ typeName: "Marker", requiredAttributes: [] }]).map(({ key }) => key).slice(-3)).toEqual([
      "common.sort.field.unsupported",
      "marker.not-found",
      "marker.already-exists",
    ]);
    expect(catalogOf("en", [])).toEqual(commonMessages("en"));
  });

  it("gives every locale the same keys, once each, and no key without text", () => {
    const keysOf = (tag: string): string[] => catalogOf(tag, [WALLET, LEDGER]).map(({ key }) => key);

    for (const { tag } of SUPPORTED_LOCALES) {
      expect(new Set(keysOf(tag)).size, tag).toBe(keysOf(tag).length);
      expect(keysOf(tag), tag).toEqual(keysOf(DEFAULT_LOCALE));
      expect(catalogOf(tag, [WALLET, LEDGER]).every(({ text }) => text.trim().length > 0), tag).toBe(true);
    }
  });

  it("keeps every text free of what would break a C# string literal or a JSON-built expectation", () => {
    for (const { tag } of SUPPORTED_LOCALES) {
      for (const { key, text } of catalogOf(tag, [WALLET, LEDGER])) {
        // eslint-disable-next-line no-control-regex
        expect(text, `${tag} ${key}`).not.toMatch(/["\\{}\u0000-\u001f|]/);
        expect(key, key).toMatch(/^[a-zA-Z0-9.-]+$/);
      }
    }
  });
});
