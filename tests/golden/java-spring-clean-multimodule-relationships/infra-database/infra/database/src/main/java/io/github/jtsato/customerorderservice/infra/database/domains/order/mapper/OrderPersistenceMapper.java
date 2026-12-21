package io.github.jtsato.customerorderservice.infra.database.domains.order.mapper;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.mapper.CustomerPersistenceMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.order.entity.OrderEntity;

public final class OrderPersistenceMapper {
    private OrderPersistenceMapper() {
    }

    public static OrderEntity toEntity(Order order) {
        return new OrderEntity(
            order.getId(),
            order.getTotal(),
            order.getStatus(),
            CustomerPersistenceMapper.toEntity(order.getCustomer())
        );
    }

    public static Order toDomain(OrderEntity orderEntity) {
        return new Order(
            orderEntity.getId(),
            orderEntity.getTotal(),
            orderEntity.getStatus(),
            CustomerPersistenceMapper.toDomain(orderEntity.getCustomer())
        );
    }

    public static OrderTombstone toTombstone(OrderEntity orderEntity) {
        return new OrderTombstone(
            orderEntity.getId(),
            orderEntity.getTotal(),
            orderEntity.getStatus(),
            orderEntity.getDeletedAt()
        );
    }
}
