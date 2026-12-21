package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.UUID;

/** Lists the Order records that belong to one Customer. */
public interface FindOrdersByCustomerUseCase {
    PageResult<Order> execute(UUID customerId, FilterExpression filterExpression, PageRequest pageRequest);
}
