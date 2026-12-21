package io.github.jtsato.customerorderservice.infra.database.domains.order.query;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.UUID;
import java.math.BigDecimal;

import org.junit.jupiter.api.Test;

class OrderPredicateBuilderTests {
    @Test void shouldBuildIdEqualsPredicate() { assertNotNull(OrderPredicateBuilder.idEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"))); }
    @Test void shouldRejectNullId() { assertViolation("id", "common.querydsl.order.id.required", () -> OrderPredicateBuilder.idEquals(null)); }
    @Test void shouldBuildTotalEqualsPredicate() { assertNotNull(OrderPredicateBuilder.totalEquals(new BigDecimal("124.45"))); }
    @Test void shouldRejectNullTotal() { assertViolation("total", "common.querydsl.order.total.required", () -> OrderPredicateBuilder.totalEquals(null)); }
    @Test void shouldBuildStatusEqualsPredicate() { assertNotNull(OrderPredicateBuilder.statusEquals("sample-3")); }
    @Test void shouldRejectNullStatus() { assertViolation("status", "common.querydsl.order.status.required", () -> OrderPredicateBuilder.statusEquals(null)); }

    private static void assertViolation(String name, String key, org.junit.jupiter.api.function.Executable executable) { var violation = assertThrows(ValidationException.class, executable).getFields().getFirst(); assertEquals(name, violation.name()); assertEquals(key, violation.messageKey()); }
}
