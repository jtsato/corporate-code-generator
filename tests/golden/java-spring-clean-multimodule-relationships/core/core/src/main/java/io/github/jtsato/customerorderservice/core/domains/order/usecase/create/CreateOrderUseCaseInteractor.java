package io.github.jtsato.customerorderservice.core.domains.order.usecase.create;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import java.util.List;
import java.util.UUID;

public final class CreateOrderUseCaseInteractor implements CreateOrderUseCase {
    private final OrderGateway orderGateway;

    public CreateOrderUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public Order execute(CreateOrderCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }
        return orderGateway.createWithRelationships(command);
    }
}
