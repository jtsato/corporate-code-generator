package io.github.jtsato.customerorderservice.infra.database.domains.order.filter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import java.util.UUID;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class OrderQuerydslFilterDefinitionTests {
    @Test void shouldCreateDefinition() {
        var definition = OrderQuerydslFilterDefinition.create();
        assertEquals(UUID.class, definition.findField("id").orElseThrow().valueType());
        assertEquals(BigDecimal.class, definition.findField("total").orElseThrow().valueType());
        assertEquals(String.class, definition.findField("status").orElseThrow().valueType());
        assertEquals(UUID.class, definition.findField("customerId").orElseThrow().valueType());
    }
}
