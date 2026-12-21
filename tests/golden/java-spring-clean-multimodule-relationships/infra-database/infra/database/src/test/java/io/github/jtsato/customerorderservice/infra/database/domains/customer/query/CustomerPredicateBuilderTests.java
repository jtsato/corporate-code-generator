package io.github.jtsato.customerorderservice.infra.database.domains.customer.query;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.UUID;

import org.junit.jupiter.api.Test;

class CustomerPredicateBuilderTests {
    @Test void shouldBuildIdEqualsPredicate() { assertNotNull(CustomerPredicateBuilder.idEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"))); }
    @Test void shouldRejectNullId() { assertViolation("id", "common.querydsl.customer.id.required", () -> CustomerPredicateBuilder.idEquals(null)); }
    @Test void shouldBuildNameEqualsPredicate() { assertNotNull(CustomerPredicateBuilder.nameEquals("sample-2")); }
    @Test void shouldRejectNullName() { assertViolation("name", "common.querydsl.customer.name.required", () -> CustomerPredicateBuilder.nameEquals(null)); }
    @Test void shouldBuildEmailEqualsPredicate() { assertNotNull(CustomerPredicateBuilder.emailEquals("sample-3")); }
    @Test void shouldRejectNullEmail() { assertViolation("email", "common.querydsl.customer.email.required", () -> CustomerPredicateBuilder.emailEquals(null)); }

    private static void assertViolation(String name, String key, org.junit.jupiter.api.function.Executable executable) { var violation = assertThrows(ValidationException.class, executable).getFields().getFirst(); assertEquals(name, violation.name()); assertEquals(key, violation.messageKey()); }
}
