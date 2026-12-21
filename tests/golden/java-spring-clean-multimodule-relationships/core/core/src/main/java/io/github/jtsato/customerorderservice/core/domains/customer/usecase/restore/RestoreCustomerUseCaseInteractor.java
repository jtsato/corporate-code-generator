package io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerCommand;
import java.util.List;

public final class RestoreCustomerUseCaseInteractor implements RestoreCustomerUseCase {
    private final CustomerGateway customerGateway;

    public RestoreCustomerUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public void execute(RestoreCustomerCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }

        customerGateway.restoreById(command.id());
    }
}
