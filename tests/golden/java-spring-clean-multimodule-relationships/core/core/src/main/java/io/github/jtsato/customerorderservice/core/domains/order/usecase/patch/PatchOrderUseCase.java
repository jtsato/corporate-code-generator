package io.github.jtsato.customerorderservice.core.domains.order.usecase.patch;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;

public interface PatchOrderUseCase {
    Order execute(PatchOrderCommand command);
}
