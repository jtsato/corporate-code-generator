package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import java.util.List;

public interface FindCustomersUseCase {
    List<Customer> execute();
}
