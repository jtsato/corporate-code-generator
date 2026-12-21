package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.sort;

import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortFieldDefinition;
import java.util.List;

public final class OrderRestSortDefinition {
    private OrderRestSortDefinition() { }
    public static RestSortDefinition create() { return RestSortDefinition.of(List.of(
        RestSortFieldDefinition.of("id", "id"),
        RestSortFieldDefinition.of("total", "total"),
        RestSortFieldDefinition.of("status", "status")
    )); }
}
