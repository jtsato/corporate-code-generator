package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.List;

public interface FindOrdersByFilterUseCase {
    List<Order> execute(FilterExpression filterExpression);
}
