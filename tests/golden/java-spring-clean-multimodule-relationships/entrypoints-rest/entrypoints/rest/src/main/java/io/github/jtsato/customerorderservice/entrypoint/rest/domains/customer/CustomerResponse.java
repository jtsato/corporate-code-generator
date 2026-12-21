package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
@Schema(description = "Customer response")
public record CustomerResponse(
    @Schema(description = "Customer id.") UUID id,
    @Schema(description = "Customer name.") String name,
    @Schema(description = "Customer email.") String email
) {
    public static CustomerResponse from(Customer customer) {
        return new CustomerResponse(
            customer.getId(),
            customer.getName(),
            customer.getEmail()
        );
    }
}
