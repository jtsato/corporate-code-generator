package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import java.util.List;

public interface FindCustomersByFilterUseCase {
    List<Customer> execute(FilterExpression filterExpression);
}
