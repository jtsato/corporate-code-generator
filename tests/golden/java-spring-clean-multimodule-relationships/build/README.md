# customer-order-service

Spring Boot multi-module service generated from an application model with a
clean-architecture Golden Path. The Maven coordinates are
`io.github.jtsato:customer-order-service:0.1.0-SNAPSHOT`, targeting Java 25
and Spring Boot 4.1.0.

## Modules

| Module | Responsibility | Depends on |
| --- | --- | --- |
| `core` | Domain models, use cases, commands, gateway ports, paging, filtering and validation. Framework-free. | nothing |
| `entrypoints/rest` | REST controllers, request/response representations, filter and sort parsing. | `core` |
| `infra/database` | JPA entities, Spring Data repositories, Querydsl predicates and gateway providers. | `core` |
| `configuration` | Composition root, Spring wiring, cross-cutting configuration and the executable application. | `core`, `entrypoints/rest`, `infra/database` |

Dependencies point inward. `core` never depends on Spring, JPA or HTTP types,
and `entrypoints/rest` never depends on `infra/database`. These rules are
enforced by the generated architecture tests.

## Requirements

- JDK 25
- Maven 3.9 or newer

## Task runner

`run.sh` and `run.cmd` dispatch the common Maven commands, including the ones
behind opt-in profiles that are easy to forget:

```bash
sh run.sh            # same as: sh run.sh verify
sh run.sh app        # run the application
sh run.sh mutation   # mutation testing
sh run.sh integration # database integration tests, needs Docker
```

`Smoke.http` is an executable tour of the HTTP surface below, for the REST
Client extension in VS Code or the HTTP client in IntelliJ IDEA. Start the
application first.

## Build and test

```bash
mvn clean verify
```

Run a single module with `-pl`, adding `-am` to also build what it depends on:

```bash
mvn test -pl core
mvn test -pl infra/database -am
```

## Mutation testing

Line coverage says which code ran; mutation testing says whether the tests would
notice if it changed. PIT is configured for `core`, targeting the use-case
interactors, and is opt-in: it lives in a Maven profile, so `mvn clean verify`
never runs it.

```bash
mvn -P mutation -pl core verify
```

The report is written to `core/target/pit-reports`. No mutation threshold is
enforced, so this reports rather than gates.

## Run

```bash
mvn spring-boot:run -pl configuration -am
```

The application starts on port 8080 with an in-memory H2
database, so it needs no external services. The OpenAPI specification is served
at `/v3/api-docs` and Swagger UI at `/swagger-ui.html`.

## Container

The `Dockerfile` is multi-stage: it builds the reactor with Maven and ships only
the executable jar on a JRE base image. Build and run it directly:

```bash
docker build -t customer-order-service:0.1.0-SNAPSHOT .
docker run --rm -p 8080:8080 customer-order-service:0.1.0-SNAPSHOT
```

Or use Compose, which builds the same image:

```bash
docker compose up --build
```

The container runs as the unprivileged user `10001:10001`,
never as root. Its `HEALTHCHECK` polls `/actuator/health`, the Spring
Boot Actuator health endpoint, so `docker ps` reports the container healthy only
once the application is actually serving traffic.

## HTTP API

### Customer

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/customers` | List, filter, sort and page active records |
| `GET` | `/customers/{id}` | Read one active record |
| `POST` | `/customers` | Create a record |
| `PUT` | `/customers/{id}` | Replace a record |
| `PATCH` | `/customers/{id}` | Partially update a record |
| `DELETE` | `/customers/{id}` | Soft delete a record |
| `POST` | `/customers/{id}/restore` | Restore a soft-deleted record |
| `GET` | `/customers/deleted` | List soft-deleted records |
| `GET` | `/customers/deleted/{id}` | Read one soft-deleted record |

### Order

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/orders` | List, filter, sort and page active records |
| `GET` | `/orders/{id}` | Read one active record |
| `POST` | `/orders` | Create a record |
| `PUT` | `/orders/{id}` | Replace a record |
| `PATCH` | `/orders/{id}` | Partially update a record |
| `DELETE` | `/orders/{id}` | Soft delete a record |
| `POST` | `/orders/{id}/restore` | Restore a soft-deleted record |
| `GET` | `/orders/deleted` | List soft-deleted records |
| `GET` | `/orders/deleted/{id}` | Read one soft-deleted record |

Errors use a single contract: a numeric `code`, a localized `message`, and a
`fields` array that is always present and lists every invalid field.

## Configuration profiles

| Profile | Purpose |
| --- | --- |
| default | Shared safe defaults, including the in-memory datasource |
| `local` | Developer diagnostics |
| `test` | Deterministic test configuration |
| `prod` | Environment-variable references only; no usable secret defaults |

Select one with `-Dspring.profiles.active=<profile>`.

## Regenerating

This project is generated. Prefer changing the application model and
regenerating over editing generated files by hand, so that manual edits are not
lost on the next generation.
