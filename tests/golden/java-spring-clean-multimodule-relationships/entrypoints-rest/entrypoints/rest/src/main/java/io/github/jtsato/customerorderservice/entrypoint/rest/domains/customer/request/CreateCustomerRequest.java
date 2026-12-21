package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.request;

import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerCommand;
import java.util.UUID;

public record CreateCustomerRequest(
    UUID id,
    String name,
    String email
) {
    public CreateCustomerCommand toCommand() {
        return new CreateCustomerCommand(
            id,
            name,
            email
        );
    }
}
