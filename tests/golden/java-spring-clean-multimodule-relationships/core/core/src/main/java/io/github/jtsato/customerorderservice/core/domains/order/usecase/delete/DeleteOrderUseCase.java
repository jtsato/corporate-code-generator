package io.github.jtsato.customerorderservice.core.domains.order.usecase.delete;

import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderCommand;

public interface DeleteOrderUseCase {
    void execute(DeleteOrderCommand command);
}
