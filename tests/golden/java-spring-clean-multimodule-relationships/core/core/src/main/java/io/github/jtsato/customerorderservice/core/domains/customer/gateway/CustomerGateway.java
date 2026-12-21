package io.github.jtsato.customerorderservice.core.domains.customer.gateway;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import java.util.List;
import java.util.UUID;

public interface CustomerGateway {
    List<Customer> findAll();

    List<Customer> findByFilter(FilterExpression filterExpression);

    PageResult<Customer> findPage(PageRequest pageRequest);

    PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest);

    Customer findById(UUID id);

    CustomerTombstone findDeletedById(UUID id);

    PageResult<CustomerTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest);

    Customer create(Customer customer);

    Customer update(Customer customer);

    void deleteById(UUID id);

    void restoreById(UUID id);
}
