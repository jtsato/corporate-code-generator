package io.github.jtsato.customerorderservice.core.domains.order.usecase.patch;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import java.util.List;
import java.util.UUID;

public final class PatchOrderUseCaseInteractor implements PatchOrderUseCase {
    private final OrderGateway orderGateway;

    public PatchOrderUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public Order execute(PatchOrderCommand command) {
        if (command == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "command",
                "common.command.required",
                "Command is required."
            )));
        }
        return orderGateway.patchWithRelationships(command);
    }
}
