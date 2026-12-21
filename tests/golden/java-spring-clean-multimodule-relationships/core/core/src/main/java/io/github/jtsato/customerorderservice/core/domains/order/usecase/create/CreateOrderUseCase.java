package io.github.jtsato.customerorderservice.core.domains.order.usecase.create;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;

public interface CreateOrderUseCase {
    Order execute(CreateOrderCommand command);
}
