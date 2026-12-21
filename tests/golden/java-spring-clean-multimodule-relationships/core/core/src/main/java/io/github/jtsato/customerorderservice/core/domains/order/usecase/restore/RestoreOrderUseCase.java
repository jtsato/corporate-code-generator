package io.github.jtsato.customerorderservice.core.domains.order.usecase.restore;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderCommand;

public interface RestoreOrderUseCase {
    void execute(RestoreOrderCommand command);
}
