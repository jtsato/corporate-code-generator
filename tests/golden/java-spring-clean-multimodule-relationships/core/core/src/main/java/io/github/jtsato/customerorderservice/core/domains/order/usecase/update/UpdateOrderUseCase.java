package io.github.jtsato.customerorderservice.core.domains.order.usecase.update;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;

public interface UpdateOrderUseCase {
    Order execute(UpdateOrderCommand command);
}
