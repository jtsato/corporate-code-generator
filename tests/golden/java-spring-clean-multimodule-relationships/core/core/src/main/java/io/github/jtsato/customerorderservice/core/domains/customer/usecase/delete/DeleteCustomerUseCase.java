package io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete;

import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;

public interface DeleteCustomerUseCase {
    void execute(DeleteCustomerCommand command);
}
