package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import java.util.List;

public class FindCustomersUseCaseInteractor implements FindCustomersUseCase {
    private final CustomerGateway customerGateway;

    public FindCustomersUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public List<Customer> execute() {
        return customerGateway.findAll();
    }
}
