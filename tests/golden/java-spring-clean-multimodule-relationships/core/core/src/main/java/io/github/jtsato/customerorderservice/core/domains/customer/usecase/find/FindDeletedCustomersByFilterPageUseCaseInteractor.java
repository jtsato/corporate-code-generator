package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import java.util.List;

public final class FindDeletedCustomersByFilterPageUseCaseInteractor implements FindDeletedCustomersByFilterPageUseCase {
    private final CustomerGateway customerGateway;

    public FindDeletedCustomersByFilterPageUseCaseInteractor(CustomerGateway customerGateway) {
        this.customerGateway = customerGateway;
    }

    @Override
    public PageResult<CustomerTombstone> execute(FilterExpression filterExpression, PageRequest pageRequest) {
        if (filterExpression == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "filterExpression",
                "common.filter.expression.required",
                "Filter expression is required."
            )));
        }
        if (pageRequest == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "pageRequest",
                "common.paging.page-request.required",
                "Page request is required."
            )));
        }

        return customerGateway.findDeletedByFilterPage(filterExpression, pageRequest);
    }
}
