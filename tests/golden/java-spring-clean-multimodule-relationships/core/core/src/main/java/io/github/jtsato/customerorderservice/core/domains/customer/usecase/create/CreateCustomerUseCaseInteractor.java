package io.github.jtsato.customerorderservice.core.domains.customer.usecase.create;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerCommand;
import java.util.List;

public final class CreateCustomerUseCaseInteractor implements CreateCustomerUseCase {
    private final CustomerGateway customerGateway;

    public CreateCustomerUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public Customer execute(CreateCustomerCommand command) {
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

        return customerGateway.create(entity);
    }
}
