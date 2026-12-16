/**
 * The service lifetime every generated registration uses (ADR-106 D1). The
 * in-memory repository holds the stored records, so the repository, the
 * providers that read and write it and the use cases that depend on them all
 * share the application's single instance of each.
 */
export const REGISTRATION_METHOD = "AddSingleton";
