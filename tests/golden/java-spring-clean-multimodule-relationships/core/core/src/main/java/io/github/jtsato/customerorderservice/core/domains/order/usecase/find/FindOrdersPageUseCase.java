package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;

public interface FindOrdersPageUseCase {
    PageResult<Order> execute(PageRequest pageRequest);
}
