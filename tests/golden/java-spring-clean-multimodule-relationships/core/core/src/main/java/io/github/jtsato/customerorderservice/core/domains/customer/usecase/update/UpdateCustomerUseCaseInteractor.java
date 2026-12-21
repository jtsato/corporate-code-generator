package io.github.jtsato.customerorderservice.core.domains.customer.usecase.update;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerCommand;
import java.util.List;

public final class UpdateCustomerUseCaseInteractor implements UpdateCustomerUseCase {
    private final CustomerGateway customerGateway;

    public UpdateCustomerUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public Customer execute(UpdateCustomerCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }

        Customer entity = new Customer(
            command.id(),
            command.name(),
            command.email()
        );

        return customerGateway.update(entity);
    }
}
