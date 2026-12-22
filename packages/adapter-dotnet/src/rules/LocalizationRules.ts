import {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  PATCH_EMPTY_DEFAULT_MESSAGE,
  PATCH_EMPTY_MESSAGE_KEY,
  VALIDATION_DEFAULT_MESSAGE,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "./CoreMessageRules.js";
import {
  CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE,
  CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY,
  FILTER_FIELD_UNSUPPORTED,
  FILTER_FORMAT_INVALID,
  FILTER_OPERATOR_NOT_ALLOWED,
  FILTER_OPERATOR_UNSUPPORTED,
  FILTER_VALUE_INVALID,
  FILTER_VALUE_NOT_ALLOWED,
  FILTER_VALUE_REQUIRED,
} from "./FilterRules.js";
import {
  CONFLICT_FIELD_DEFAULT_MESSAGE,
  CONFLICT_FIELD_MESSAGE_KEY,
  alreadyExistsMessage,
  alreadyExistsMessageKey,
} from "./PersistenceMessageRules.js";
import {
  MAX_SIZE,
  PAGE_INVALID_DEFAULT_MESSAGE,
  PAGE_INVALID_MESSAGE_KEY,
  SIZE_INVALID_DEFAULT_MESSAGE,
  SIZE_INVALID_MESSAGE_KEY,
  SIZE_TOO_LARGE_DEFAULT_MESSAGE,
  SIZE_TOO_LARGE_MESSAGE_KEY,
} from "./PagingRules.js";
import type { RelationshipConflict } from "./RelationshipGuardRules.js";
import {
  CORE_SORT_FIELD_UNSUPPORTED,
  SORT_DIRECTION_UNSUPPORTED,
  SORT_FIELD_UNSUPPORTED,
  SORT_FORMAT_INVALID,
} from "./SortRules.js";
import {
  INTERNAL_SERVER_ERROR_MESSAGE,
  INTERNAL_SERVER_ERROR_MESSAGE_KEY,
  INVALID_VALUE_DEFAULT_MESSAGE,
  INVALID_VALUE_MESSAGE_KEY,
} from "./WebMessageRules.js";

/**
 * The locales of the generated web API's message catalog (ADR-109). The
 * negotiation is a pure function of the `Accept-Language` header over this
 * allowlist; a tag outside it is never echoed. `language` is the primary
 * subtag a requested tag is collapsed to, so `pt`, `pt-PT` and `pt-BR` all
 * select `pt-BR`.
 */
export const DEFAULT_LOCALE = "en";

export interface SupportedLocale {
  readonly tag: string;
  readonly language: string;
}

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = [
  { tag: DEFAULT_LOCALE, language: "en" },
  { tag: "pt-BR", language: "pt" },
];

export interface LocalizedMessage {
  readonly key: string;
  readonly text: string;
}

/** An entity as the catalog sees it: what its type name and its required attributes contribute. */
export interface LocalizationEntity {
  readonly typeName: string;
  /** The required non-identifier attributes in model order: the model name (the key) and the generated property (the text). */
  readonly requiredAttributes: readonly { readonly attribute: string; readonly property: string }[];
  /** The conflicts the relationships of the entity can raise, each key once. */
  readonly relationshipConflicts?: readonly RelationshipConflict[];
}

interface LocaleTexts {
  /** The key-to-text table of the messages no entity contributes. */
  readonly common: ReadonlyMap<string, string>;
  readonly required: (property: string) => string;
  readonly notFound: (typeName: string) => string;
  readonly alreadyExists: (typeName: string) => string;
  readonly relationshipConflict: (conflict: RelationshipConflict) => string;
}

const ENGLISH: LocaleTexts = {
  common: new Map([
    [VALIDATION_MESSAGE_KEY, VALIDATION_DEFAULT_MESSAGE],
    [INVALID_VALUE_MESSAGE_KEY, INVALID_VALUE_DEFAULT_MESSAGE],
    [INTERNAL_SERVER_ERROR_MESSAGE_KEY, INTERNAL_SERVER_ERROR_MESSAGE],
    [IDENTIFIER_REQUIRED_MESSAGE_KEY, IDENTIFIER_REQUIRED_DEFAULT_MESSAGE],
    [PATCH_EMPTY_MESSAGE_KEY, PATCH_EMPTY_DEFAULT_MESSAGE],
    [CONFLICT_FIELD_MESSAGE_KEY, CONFLICT_FIELD_DEFAULT_MESSAGE],
    [PAGE_INVALID_MESSAGE_KEY, PAGE_INVALID_DEFAULT_MESSAGE],
    [SIZE_INVALID_MESSAGE_KEY, SIZE_INVALID_DEFAULT_MESSAGE],
    [SIZE_TOO_LARGE_MESSAGE_KEY, SIZE_TOO_LARGE_DEFAULT_MESSAGE],
    [CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY, CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE],
    ...[
      FILTER_FORMAT_INVALID,
      FILTER_FIELD_UNSUPPORTED,
      FILTER_OPERATOR_UNSUPPORTED,
      FILTER_OPERATOR_NOT_ALLOWED,
      FILTER_VALUE_REQUIRED,
      FILTER_VALUE_NOT_ALLOWED,
      FILTER_VALUE_INVALID,
    ].map((message): [string, string] => [message.key, message.message]),
    ...[
      CORE_SORT_FIELD_UNSUPPORTED,
      SORT_FORMAT_INVALID,
      SORT_FIELD_UNSUPPORTED,
      SORT_DIRECTION_UNSUPPORTED,
    ].map((message): [string, string] => [message.key, message.message]),
  ]),
  required: requiredDefaultMessage,
  notFound: notFoundDefaultMessage,
  alreadyExists: alreadyExistsMessage,
  relationshipConflict: ({ message }) => message,
};

/**
 * The entity-specific texts use the generated identifier (`Balance`, `Wallet`)
 * in the neutral form, exactly as the English defaults do: no per-entity
 * translation exists, so no gender or article agreement is attempted. The
 * relationship conflicts are the sentences of the Java Golden Path (ADR-135).
 */
const PORTUGUESE_BRAZIL: LocaleTexts = {
  common: new Map([
    [VALIDATION_MESSAGE_KEY, "Requisição inválida."],
    [INVALID_VALUE_MESSAGE_KEY, "Valor inválido."],
    [INTERNAL_SERVER_ERROR_MESSAGE_KEY, "Erro interno do servidor."],
    [IDENTIFIER_REQUIRED_MESSAGE_KEY, "Identificador é obrigatório."],
    [PATCH_EMPTY_MESSAGE_KEY, "Pelo menos um campo deve ser informado."],
    [CONFLICT_FIELD_MESSAGE_KEY, "O valor já está em uso."],
    [PAGE_INVALID_MESSAGE_KEY, "O índice da página deve ser maior ou igual a zero."],
    [SIZE_INVALID_MESSAGE_KEY, "O tamanho da página deve ser maior que zero."],
    [SIZE_TOO_LARGE_MESSAGE_KEY, `O tamanho da página deve ser menor ou igual a ${MAX_SIZE}.`],
    [CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY, "Campo de filtro não suportado."],
    [FILTER_FORMAT_INVALID.key, "O formato do filtro é inválido."],
    [FILTER_FIELD_UNSUPPORTED.key, "Campo de filtro não suportado."],
    [FILTER_OPERATOR_UNSUPPORTED.key, "Operador de filtro não suportado."],
    [FILTER_OPERATOR_NOT_ALLOWED.key, "O operador de filtro não é permitido para este campo."],
    [FILTER_VALUE_REQUIRED.key, "O valor do filtro é obrigatório."],
    [FILTER_VALUE_NOT_ALLOWED.key, "O valor do filtro não é permitido para este operador."],
    [FILTER_VALUE_INVALID.key, "O valor do filtro é inválido."],
    [CORE_SORT_FIELD_UNSUPPORTED.key, "Campo de ordenação não suportado."],
    [SORT_FORMAT_INVALID.key, "O formato da ordenação é inválido."],
    [SORT_FIELD_UNSUPPORTED.key, "Campo de ordenação não suportado."],
    [SORT_DIRECTION_UNSUPPORTED.key, "Direção de ordenação não suportada."],
  ]),
  required: (property) => `O campo ${property} é obrigatório.`,
  notFound: (typeName) => `Recurso ${typeName} não encontrado.`,
  alreadyExists: (typeName) => `Recurso ${typeName} já existe.`,
  relationshipConflict: ({ kind, childTypeName, parentTypeName }) => (kind === "has-children"
    ? `${parentTypeName}: existem registros ativos de ${childTypeName}.`
    : `${childTypeName}: não é possível restaurar porque o registro de ${parentTypeName} foi excluído.`),
};

const TEXTS_BY_LOCALE: ReadonlyMap<string, LocaleTexts> = new Map([
  [DEFAULT_LOCALE, ENGLISH],
  ["pt-BR", PORTUGUESE_BRAZIL],
]);

function textsOf(locale: string): LocaleTexts {
  const texts = TEXTS_BY_LOCALE.get(locale);

  if (texts === undefined) {
    throw new Error(`Unsupported locale: ${locale}`);
  }

  return texts;
}

/** The text of an entity's required-attribute violation in this locale, for the generated property. */
export function requiredText(locale: string, property: string): string {
  return textsOf(locale).required(property);
}

/** The text of an entity's conflict failure in this locale. */
export function alreadyExistsText(locale: string, typeName: string): string {
  return textsOf(locale).alreadyExists(typeName);
}

/** The text of an entity's not-found failure in this locale. */
export function notFoundText(locale: string, typeName: string): string {
  return textsOf(locale).notFound(typeName);
}

/** The text of a relationship conflict in this locale. */
export function relationshipConflictText(locale: string, conflict: RelationshipConflict): string {
  return textsOf(locale).relationshipConflict(conflict);
}

/** The key-to-text table of the messages no entity contributes, ordinal-sorted by key. */
export function commonMessages(locale: string): readonly LocalizedMessage[] {
  return [...textsOf(locale).common]
    .map(([key, text]) => ({ key, text }))
    .sort((left, right) => compareOrdinal(left.key, right.key));
}

/**
 * Every message of the locale in a deterministic order: the common keys in
 * ordinal order, then each entity in model order with its required attributes
 * in attribute order, then its not-found and already-exists messages, then the
 * conflicts of its relationships.
 */
export function catalogOf(locale: string, entities: readonly LocalizationEntity[]): readonly LocalizedMessage[] {
  return [
    ...commonMessages(locale),
    ...entities.flatMap((entity) => [
      ...entity.requiredAttributes.map(({ attribute, property }) => ({
        key: requiredMessageKey(entity.typeName, attribute),
        text: requiredText(locale, property),
      })),
      { key: notFoundMessageKey(entity.typeName), text: notFoundText(locale, entity.typeName) },
      { key: alreadyExistsMessageKey(entity.typeName), text: alreadyExistsText(locale, entity.typeName) },
      ...(entity.relationshipConflicts ?? []).map((conflict) => ({
        key: conflict.key,
        text: relationshipConflictText(locale, conflict),
      })),
    ]),
  ];
}

function compareOrdinal(left: string, right: string): number {
  if (left < right) {
    return -1;
  }

  return left > right ? 1 : 0;
}
