package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.List;

public class FindOrdersUseCaseInteractor implements FindOrdersUseCase {
    private final OrderGateway orderGateway;

    public FindOrdersUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public List<Order> execute() {
        return orderGateway.findAll();
    }
}
