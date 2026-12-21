package io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerCommand;

public interface RestoreCustomerUseCase {
    void execute(RestoreCustomerCommand command);
}
