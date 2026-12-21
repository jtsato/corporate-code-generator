package io.github.jtsato.customerorderservice.core.domains.order.usecase.restore;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderCommand;
import java.util.List;

public final class RestoreOrderUseCaseInteractor implements RestoreOrderUseCase {
    private final OrderGateway orderGateway;

    public RestoreOrderUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public void execute(RestoreOrderCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }

        orderGateway.restoreById(command.id());
    }
}
