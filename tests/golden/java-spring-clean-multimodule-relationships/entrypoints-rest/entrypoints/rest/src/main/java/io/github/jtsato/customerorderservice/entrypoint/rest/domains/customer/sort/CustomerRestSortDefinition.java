package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.sort;

import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortFieldDefinition;
import java.util.List;

public final class CustomerRestSortDefinition {
    private CustomerRestSortDefinition() { }
    public static RestSortDefinition create() { return RestSortDefinition.of(List.of(
        RestSortFieldDefinition.of("id", "id"),
        RestSortFieldDefinition.of("name", "name"),
        RestSortFieldDefinition.of("email", "email")
    )); }
}
