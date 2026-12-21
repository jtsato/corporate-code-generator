package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.filter;

import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterFieldDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterOperator;
import java.util.List;

public final class OrderRestFilterDefinition {
    private OrderRestFilterDefinition() { }
    public static RestFilterDefinition create() { return RestFilterDefinition.of(List.of(
        RestFilterFieldDefinition.of("id", "id", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL)),
        RestFilterFieldDefinition.of("total", "total", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.GT, RestFilterOperator.GTE, RestFilterOperator.LT, RestFilterOperator.LTE, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL)),
        RestFilterFieldDefinition.of("status", "status", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.CONTAINS, RestFilterOperator.STARTS, RestFilterOperator.ENDS, RestFilterOperator.IN, RestFilterOperator.IS_NULL, RestFilterOperator.NOT_NULL))

    )); }
}
