# ADR-113 — Unexpected-Error Logging in the Generated Java Service

## Status

Accepted — Hardening Package 2 (between milestones 8.11 and 8.12). Complements the error contract of
[ADR-025](ADR-025-standard-rest-error-contract-and-i18n-foundation.md), which maps unexpected errors to 500 but defines no logging
policy.

## Context

The generated `GlobalExceptionHandler` (`java-spring-clean-multimodule`, `configuration` module) handles `Exception.class` in
`handleUnexpectedException`, returns 500 with the localized `common.error.internal-server-error` message and never logs. A 500 in a
generated service left no server-side trace. The .NET Golden Path logs it (`logger.LogError(exception, "Unhandled exception.")`) and
NestJS relies on Nest's default exception filter, which logs. The single-module `java-spring-clean` profile has no exception handler
and is not affected.

## Decision

- `handleUnexpectedException` logs the exception at ERROR through SLF4J: `LOGGER.error("Unhandled exception.", exception);`. The
  throwable is the last argument so the stack trace is printed. The message text matches the .NET handler.
- The logger is `private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);`. Plain SLF4J is used
  because no generated Java class uses Lombok. The class name is a literal in the template; no model field and no template
  conditional is added.
- The HTTP response is unchanged: status 500, localized body, no exception detail. The detail goes only to the server log.
- Only the unexpected handler logs. The 400, 404 and 409 handlers map expected client errors (ADR-025) and would add noise and risk
  logging user input.
- No dependency change: `spring-boot-starter-web` already provides SLF4J and Logback, and `spring-boot-starter-test` already provides
  `OutputCaptureExtension`.
- The generated `GlobalExceptionHandlerTests` gains `logsUnexpectedExceptionWithoutChangingResponse` (3 to 4 tests). It uses
  `OutputCaptureExtension` and asserts that the log contains `Unhandled exception.` and the exception message, and that the response
  is 500 with `Internal server error.` and without the exception message.

## Consequences

- Framework exceptions that have no dedicated handler (for example an unsupported media type or method) already fall through to the
  `Exception.class` handler and return 500; they now also log at ERROR. This existing behavior is not changed here.
- The exception message can appear in the server log; it is never returned to the client.
- Generated artifact counts do not change; two goldens change (the handler and its test).

## Alternatives rejected

- `@Slf4j`: requires Lombok, which generated code does not use.
- Logging in every handler: expected client errors would flood the log.
- A Logback `ListAppender` in the test: more code than `OutputCaptureExtension`, which is already on the test classpath.
