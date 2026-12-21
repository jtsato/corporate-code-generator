package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.sort;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortFieldDefinition;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.List;
import org.junit.jupiter.api.Test;

class OrderRestSortDefinitionTests {
    @Test void shouldCreateDefinitionWithExpectedFields() {
        var definition = OrderRestSortDefinition.create();
        assertEquals(List.of("id", "total", "status"), definition.fields().stream().map(RestSortFieldDefinition::publicName).toList());
        assertEquals("id", definition.findField("id").orElseThrow().domainName());
        assertEquals("total", definition.findField("total").orElseThrow().domainName());
        assertEquals("status", definition.findField("status").orElseThrow().domainName());
    }

    @Test void shouldRejectDuplicateFieldsInDefinition() {
        var field = RestSortFieldDefinition.of("duplicate", "duplicate");
        var exception = assertThrows(ValidationException.class, () -> RestSortDefinition.of(List.of(field, field)));
        assertEquals("common.rest.sort.definition.fields.duplicate", exception.getFields().getFirst().messageKey());
    }
}
