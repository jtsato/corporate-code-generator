package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.filter;

import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterFieldDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterOperator;
import java.util.List;

public final class CustomerRestFilterDefinition {
    private CustomerRestFilterDefinition() { }
    public static RestFilterDefinition create() { return RestFilterDefinition.of(List.of(
        RestFilterFieldDefinition.of("id", "id", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL)),
        RestFilterFieldDefinition.of("name", "name", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.CONTAINS, RestFilterOperator.STARTS, RestFilterOperator.ENDS, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL)),
        RestFilterFieldDefinition.of("email", "email", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.CONTAINS, RestFilterOperator.STARTS, RestFilterOperator.ENDS, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL))

    )); }
}
