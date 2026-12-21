package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.filter;

import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterFieldDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterOperator;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

public class CustomerRestFilterDefinitionTests {
    @Test void shouldCreateDefinitionWithExpectedFieldsAndOperators() { var definition = CustomerRestFilterDefinition.create(); assertEquals(List.of("id", "name", "email"), definition.fields().stream().map(RestFilterFieldDefinition::publicName).toList());
        assertEquals("id", definition.findField("id").orElseThrow().domainName());
        assertEquals(List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL), definition.findField("id").orElseThrow().supportedOperators());
        assertEquals("name", definition.findField("name").orElseThrow().domainName());
        assertEquals(List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.CONTAINS, RestFilterOperator.STARTS, RestFilterOperator.ENDS, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL), definition.findField("name").orElseThrow().supportedOperators());
        assertEquals("email", definition.findField("email").orElseThrow().domainName());
        assertEquals(List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.CONTAINS, RestFilterOperator.STARTS, RestFilterOperator.ENDS, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL), definition.findField("email").orElseThrow().supportedOperators());
    }
    @Test void shouldRejectDuplicateFieldsInDefinition() { var field = RestFilterFieldDefinition.of("id", "id", List.of(RestFilterOperator.EQ)); var exception = assertThrows(ValidationException.class, () -> RestFilterDefinition.of(List.of(field, field))); assertEquals("common.rest.filter.definition.fields.duplicate", exception.getFields().getFirst().messageKey()); }
}
