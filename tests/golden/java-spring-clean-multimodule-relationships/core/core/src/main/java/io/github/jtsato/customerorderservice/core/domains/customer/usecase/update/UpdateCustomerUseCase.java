package io.github.jtsato.customerorderservice.core.domains.customer.usecase.update;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerCommand;

public interface UpdateCustomerUseCase {
    Customer execute(UpdateCustomerCommand command);
}
