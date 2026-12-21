package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import java.util.UUID;

public interface FindCustomerByIdUseCase {
    Customer execute(UUID id);
}
