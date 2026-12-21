package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.request;

import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerCommand;
import java.util.UUID;

public record UpdateCustomerRequest(
    String name,
    String email
) {
    public UpdateCustomerCommand toCommand(UUID id) {
        return new UpdateCustomerCommand(
            id,
            name,
            email
        );
    }
}
