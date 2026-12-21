package io.github.jtsato.customerorderservice.core.domains.order.usecase.delete;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderCommand;
import java.util.List;

public final class DeleteOrderUseCaseInteractor implements DeleteOrderUseCase {
    private final OrderGateway orderGateway;

    public DeleteOrderUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public void execute(DeleteOrderCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }

        orderGateway.deleteById(command.id());
    }
}
