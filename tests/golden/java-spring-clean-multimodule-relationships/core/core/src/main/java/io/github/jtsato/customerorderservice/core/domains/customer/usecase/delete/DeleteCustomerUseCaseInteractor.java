package io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;
import java.util.List;

public final class DeleteCustomerUseCaseInteractor implements DeleteCustomerUseCase {
    private final CustomerGateway customerGateway;

    public DeleteCustomerUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public void execute(DeleteCustomerCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }

        customerGateway.deleteById(command.id());
    }
}
