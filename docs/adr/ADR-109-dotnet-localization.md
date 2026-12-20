# ADR-109 — .NET Localization

## Status

Accepted — Milestone 8.9. Closes gap X3, decision XD4 and [ADR-101](ADR-101-dotnet-as-third-golden-path.md) open
decision 10 of the [.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md). Amends the default-message boundary
of [ADR-105](ADR-105-dotnet-web-api-entrypoint-and-error-contract.md) (a client now sees the catalog text for the
negotiated locale, not only the default text) and cites ADR-101 D7 (the rejected process-wide culture). Release 3 stays
open (see D9).

## Context

Every failure the generated .NET application reports already carries a stable message key and an English default text:
`CoreException(messageKey, defaultMessage)` and `FieldViolation(Field, MessageKey, DefaultMessage)`. Until milestone
8.8 the web API wrote only `exception.Message` and `violation.DefaultMessage`, so the key was unused and every
response was English. The NestJS Golden Path negotiates `Accept-Language` over an allowlist
([ADR-088](ADR-088-nestjs-locale-negotiation-policy.md)); the Java Golden Paths localize through resource bundles. The
hand-written .NET reference localizes with `.resx` and a request-localization filter that sets the process-wide current
culture, a defect ADR-101 D7 rejected.

Milestone 8.9 localizes every client-reachable message of `dotnet-clean-architecture` into Brazilian Portuguese, with
English as the default. The module list, `profile.yaml`, `GenerateCommand.ts`, `Program.cs`, `Bootstrap`, every
`.csproj`, `appsettings.json`, Core, `FieldViolation`, `ResponseStatus` and `ResponseStatusField` and the JSON shape
are unchanged.

## Decision

### D1 — Format: a generated C# catalog

The catalog is a generated C# class in `EntryPoint.WebApi`, `MessageCatalog`, holding one dictionary per locale
(`StringComparer.Ordinal`, indexer-form entries). It needs no package, no restore change, no `.resx` and no framework
namespace beyond those already imported. It is deterministic and compile-checked: a malformed entry fails the build.
The cost is explicit: adding a locale is a rule entry, a regenerated catalog and new test expectations, the same
shape as [ADR-088](ADR-088-nestjs-locale-negotiation-policy.md). Measured: the generated wallet builds with
`-warnaserror`, 0 warnings and 0 errors, with no package or project file change.

### D2 — Lookup

Two public static classes in `EntryPoint.WebApi.Commons.Localization`:

* `LocaleNegotiation`: `DefaultLocale` (`en`) and `Negotiate(string? acceptLanguage)`, which always returns a
  supported tag.
* `MessageCatalog`: `Translate(locale, key, defaultMessage)` (an unknown locale or key yields the default message),
  `Locales` and `Keys(locale)` for tests.

There is no dependency injection and no registration: `WebApiRegistrations` is unchanged. The handler reads
`httpContext.Request.Headers.AcceptLanguage` and writes `httpContext.Response.Headers.ContentLanguage`. Measured: both
compile with the usings the handler already had. Both type names are added to `GENERATED_TYPE_LOCATIONS`
(`EntryPoint.WebApi.Commons.Localization`) and `Localization` to `RESERVED_LAYOUT_SEGMENTS`; the `DOTNET020` groups are
unchanged.

### D3 — Negotiation

A pure function of the header, over the allowlist `en` and `pt-BR`, default `en`:

* The header is split on `,` and each entry on `;`, trimmed; empty entries are ignored; tags match case-insensitively.
* The highest `q` wins; equal weights keep the client's order (the first of equal weight wins); `q=0` excludes the tag;
  a `q` that does not parse (`high`), is out of range (`7`) or is negative disqualifies that tag. `q` is parsed with
  `decimal.TryParse`, `NumberStyles.AllowDecimalPoint` and `CultureInfo.InvariantCulture`.
* The primary subtag collapses to a supported locale: `pt`, `pt-BR` and `pt-PT` select `pt-BR`; `en`, `en-US` and
  `en-GB` select `en`. `*` selects the default. A malformed tag (`pt_BR`, an empty or over-long subtag, a non-letter
  primary subtag) is skipped.
* An unsupported, malformed, missing or empty header selects `en`. It is never an error, never `406`, and the
  requested tag is never echoed: `Content-Language` is only ever `en` or `pt-BR`.

The language map is rendered from the rule (`SUPPORTED_LOCALES`); the template holds no mapping logic.

### D4 — Handler

`WebApiExceptionHandler.TryHandleAsync` negotiates once per request, translates `exception.MessageKey` and every
`violation.MessageKey` through `MessageCatalog.Translate` (the default text is the fallback) and sets
`Content-Language` on every handled response (`400`, `404` and `500`). The `500` message gained a key,
`common.error.internal-server-error`, with the English default `Internal server error.`. No `CultureInfo.Current*`,
`CultureInfo.DefaultThread*`, middleware or `RequestLocalization` is used: the locale is a value passed down one call,
which is the point of ADR-101 D7. No `Vary: Accept-Language` header is written (a documented divergence below).

### D5 — Catalog contents and texts

Keys and English texts are the existing rule constants (`CoreMessageRules`, `PagingRules`, `FilterRules`,
`WebMessageRules`); `LocalizationRules.ts` adds the Portuguese texts and builds each catalog in a deterministic order
(common keys ordinal-sorted, then entities in model order: required attributes in attribute order, then not-found).
For the wallet the catalog holds 17 keys per locale: 15 common keys, `wallet.balance.required` and `wallet.not-found`.
Not client-reachable messages stay out: the already-exists text and the unknown-filter-field text of the persistence
rules (both are `500` paths today; `409` is milestone 8.12). The log message `Unhandled exception.` stays English.

Entity-specific Portuguese texts use the neutral form with the same identifier the English default uses
(`O campo Balance é obrigatório.`, `Recurso Wallet não encontrado.`); no per-entity translation is hard-coded. A text
contains no `"`, `\`, `{`, `}`, `|` or control character (a generator unit test).

### D6 — Encoding and JSON

The catalog is emitted as raw UTF-8 without a byte-order mark, LF line endings. Measured: the wallet builds with 0
warnings on Windows with the raw accented text, and the goldens are byte-stable across two generations. Measured on the
running host (`curl`, `od -c`): the response body carries the accented characters as raw UTF-8 (`ã` is the two bytes
`303 243`), not as `ã` escapes, with `Content-Type: application/json; charset=utf-8`. The design had assumed the
default encoder would `\u`-escape them; the measurement says otherwise for this text, and the generated tests parse the
body as JSON so they hold either way.

### D7 — Tests

* `LocaleNegotiationTests`: one theory of 17 rows and one fact over hostile headers (18 tests).
* `MessageCatalogTests` (5): the same keys per locale, no blank text, a known key, an unknown key and an unknown
  locale.
* `WebApiExceptionHandlerTests` (+3): the `500` in `pt-BR` with `Content-Language`, an unsupported tag falling back to
  `en` without echo, quality over client order.
* Per entity (+3): create with missing values, not found and a size above the maximum, each in `pt-BR`.
* The wallet therefore goes from 69 to 98 tests (web API 25 to 54).
* The generated-project gate goes from 10 to 13 tests (D8).
* A generator-side completeness test (`tests/integration/DotNetLocalizationCatalog.integration.test.ts`) extracts
  every message-key literal from the generated production sources, independently of the rules, and asserts each is in
  every locale's catalog and no catalog key is orphaned, for four example models; it also asserts that the generated
  sources contain no `CultureInfo.Current*`, `DefaultThread`, `RequestLocalization`, `AddLocalization`,
  `IStringLocalizer` or `ResourceManager`.

### D8 — Gate

`smoke:generated-project:dotnet` gains three tests on the real host: Portuguese on an invalid create, an unknown id,
a malformed id and invalid page, size and filter (message, `fields[].message`, `Content-Language`, body parsed as
JSON); `de;q=1.0, pt;q=0.1` and `pt-PT` selecting `pt-BR`, plus a localized `500` through a duplicate identifier; and
`fr-FR`, `xx-SECRET`, `pt;q=high`, `pt;q=0`, `*` and no header all answering English with `Content-Language: en`, the
tag never echoed and no `Vary` header. The existing English assertions are unchanged (Node's `fetch` sends
`accept-language: *`, which negotiates to `en`).

### D9 — Release readiness

Milestone 8.9 closes gap X3. Release 3 is not complete: update and delete, sorting, uniqueness and `409`, repository
hygiene, environment configuration, containers, generated CI, relational persistence, soft delete, auditing and the
module boundary gate remain planned.

### D10 — Files and counts

Four templates and manifest entries are added (`web-api-locale-negotiation`, `web-api-message-catalog` and their two
tests; 82 to 86 in the pack); `web-api-exception-handler`, `web-api-exception-handler-test` and the three endpoint test
templates change. Goldens: 4 new, 5 changed, 77 byte-identical. Dry-run: full profile 86; `build` 6; `core` 32;
`infra-persistence` 45; `web-api` 59; `bootstrap` 80; `build` + `infra-persistence` 51; `build` + `web-api` 65;
`build` + `bootstrap` 86. `npm run build` precompiles 393 templates in 4 packs. The three framework type-name lists
are not regenerated: the only framework names used are `HttpContext`, `JsonDocument` (tests), `StringContent` and
`HttpClient`, in namespaces already imported or listed.

## Divergences from the Java and NestJS contracts

1. Entity-specific Portuguese texts are neutral (`O campo Balance é obrigatório.`, `Recurso Wallet não encontrado.`),
   not the Java reference's `Saldo é obrigatório.` and `Carteira não encontrada.`: the generator knows the property
   name, not a translation of it.
2. `pt-PT` collapses to `pt-BR`; only one Portuguese catalog exists.
3. No `Vary: Accept-Language` header is written; a shared cache keyed on the URL alone could serve one locale's error to
   another client. Errors are not cacheable by default; revisit if a response cache is ever generated.
4. Raw UTF-8 over the wire, not `\u` escapes (D6).

## Alternatives rejected

* **`RequestLocalizationMiddleware`**: it sets the process-wide current culture per request, the defect ADR-101 D7
  rejected, and needs `Microsoft.AspNetCore.Localization`, a namespace new to the type-name lists.
* **`IStringLocalizer`, `.resx` and `ResourceManager`**: they need `Microsoft.Extensions.Localization`,
  `System.Resources` and `System.Reflection`, new framework namespaces, so the three type-name lists would be
  regenerated and re-verified, and the design-time resource accessor is not reproducible by `dotnet build`.
* **JSON or embedded resources**: a runtime file or an embedded-resource lookup moves the failure from compile time to
  request time and adds a project file change.
* **A localized message in Core**: Core carries the key and the default text only; localization stays an outer-layer
  concern.
* **`406 Not Acceptable`** for an unsupported language: the NestJS policy falls back instead of erroring.
* **`Vary: Accept-Language`**: see Divergence 3.

## Discrepancies with earlier ADRs and with the design

* ADR-105 documented the default text as what a response carries; from 8.9 a response carries the catalog text of the negotiated locale (the Status section).
* The design assumed the default JSON encoder `\u`-escapes the Portuguese letters; the host serves raw UTF-8 (D6).
* The design named a localized page-size test text `pageSizeInvalidMessage`; the model field is
  `pageSizeTooLargeMessage` because the generated test exercises the size above the maximum.

## Consequences and risks

* The wallet example generates 86 files; goldens are 86 files.
* A new locale touches four places: the rule table, the language map, the regenerated catalog and the test
  expectations; the completeness test fails if a key is left out.
* A new client-reachable rule key fails the completeness test until both locales have it.
* Log messages and persistence failure texts remain English; success payloads and OpenAPI descriptions are not
  localized.
