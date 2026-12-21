package io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerCommand;

public interface PatchCustomerUseCase {
    Customer execute(PatchCustomerCommand command);
}
