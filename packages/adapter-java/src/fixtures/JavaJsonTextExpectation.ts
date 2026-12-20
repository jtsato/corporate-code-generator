export interface JavaJsonTextExpectation {
  readonly comparisonExpression: string;
  readonly import?: string;
}

/**
 * Builds the Java expression that compares a serialized JSON field's text (read through
 * `JsonNode.asText()`) against the fixture constant. `String.valueOf` matches Jackson's
 * JSON text for every primitive except temporal values whose `toString()` drops a
 * trailing zero-seconds component (for example `OffsetDateTime` at `10:30:00Z`).
 */
export function resolveJavaJsonTextExpectation(javaType: string, constantName: string): JavaJsonTextExpectation {
  switch (javaType) {
    case "LocalDate":
      return temporal("ISO_LOCAL_DATE", constantName);
    case "LocalDateTime":
      return temporal("ISO_LOCAL_DATE_TIME", constantName);
    case "OffsetDateTime":
      return temporal("ISO_OFFSET_DATE_TIME", constantName);
    default:
      return { comparisonExpression: `String.valueOf(${constantName})` };
  }
}

function temporal(formatter: string, constantName: string): JavaJsonTextExpectation {
  return {
    comparisonExpression: `DateTimeFormatter.${formatter}.format(${constantName})`,
    import: "java.time.format.DateTimeFormatter",
  };
}
