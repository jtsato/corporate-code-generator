package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import java.util.List;

public final class FindCustomersByFilterUseCaseInteractor implements FindCustomersByFilterUseCase {
    private final CustomerGateway customerGateway;

    public FindCustomersByFilterUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public List<Customer> execute(FilterExpression filterExpression) {
        if (filterExpression == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "filterExpression",
                "common.filter.expression.required",
                "Filter expression is required."
            )));
        }

        return customerGateway.findByFilter(filterExpression);
    }
}
