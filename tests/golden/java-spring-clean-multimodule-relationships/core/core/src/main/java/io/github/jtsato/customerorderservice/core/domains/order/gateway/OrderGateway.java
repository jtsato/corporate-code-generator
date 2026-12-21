package io.github.jtsato.customerorderservice.core.domains.order.gateway;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import java.util.List;
import java.util.UUID;

public interface OrderGateway {
    List<Order> findAll();

    List<Order> findByFilter(FilterExpression filterExpression);

    PageResult<Order> findPage(PageRequest pageRequest);

    PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest);

    Order findById(UUID id);

    OrderTombstone findDeletedById(UUID id);

    PageResult<OrderTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest);

    Order create(Order order);

    Order update(Order order);

    void deleteById(UUID id);

    void restoreById(UUID id);
    Order createWithRelationships(CreateOrderCommand command);
    Order updateWithRelationships(UpdateOrderCommand command);
    Order patchWithRelationships(PatchOrderCommand command);

}
