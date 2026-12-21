package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.sort;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortFieldDefinition;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.List;
import org.junit.jupiter.api.Test;

class CustomerRestSortDefinitionTests {
    @Test void shouldCreateDefinitionWithExpectedFields() {
        var definition = CustomerRestSortDefinition.create();
        assertEquals(List.of("id", "name", "email"), definition.fields().stream().map(RestSortFieldDefinition::publicName).toList());
        assertEquals("id", definition.findField("id").orElseThrow().domainName());
        assertEquals("name", definition.findField("name").orElseThrow().domainName());
        assertEquals("email", definition.findField("email").orElseThrow().domainName());
    }

    @Test void shouldRejectDuplicateFieldsInDefinition() {
        var field = RestSortFieldDefinition.of("duplicate", "duplicate");
        var exception = assertThrows(ValidationException.class, () -> RestSortDefinition.of(List.of(field, field)));
        assertEquals("common.rest.sort.definition.fields.duplicate", exception.getFields().getFirst().messageKey());
    }
}
