package io.github.jtsato.customerorderservice.core.domains.customer.usecase.create;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerCommand;

public interface CreateCustomerUseCase {
    Customer execute(CreateCustomerCommand command);
}
