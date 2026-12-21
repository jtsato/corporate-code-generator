package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import java.util.List;
import java.util.UUID;

public final class FindCustomerByIdUseCaseInteractor implements FindCustomerByIdUseCase {
    private final CustomerGateway customerGateway;

    public FindCustomerByIdUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public Customer execute(UUID id) {
        if (id == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "id",
                "common.identifier.required",
                "Identifier is required."
            )));
        }

        return customerGateway.findById(id);
    }
}
