package io.github.jtsato.customerorderservice.infra.database.domains.customer.filter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CustomerQuerydslFilterDefinitionTests {
    @Test void shouldCreateDefinition() {
        var definition = CustomerQuerydslFilterDefinition.create();
        assertEquals(UUID.class, definition.findField("id").orElseThrow().valueType());
        assertEquals(String.class, definition.findField("name").orElseThrow().valueType());
        assertEquals(String.class, definition.findField("email").orElseThrow().valueType());
    }
}
