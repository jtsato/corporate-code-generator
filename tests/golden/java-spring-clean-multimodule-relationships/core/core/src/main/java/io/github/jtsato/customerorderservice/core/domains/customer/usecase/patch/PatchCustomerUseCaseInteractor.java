package io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerCommand;
import java.util.List;

public final class PatchCustomerUseCaseInteractor implements PatchCustomerUseCase {
    private final CustomerGateway customerGateway;

    public PatchCustomerUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public Customer execute(PatchCustomerCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }

        Customer current = customerGateway.findById(command.id());
        Customer merged = new Customer(
            command.id(),
            command.nameProvided() ? command.name() : current.getName(),
            command.emailProvided() ? command.email() : current.getEmail()
        );
        return customerGateway.update(merged);
    }
}
