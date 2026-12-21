package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import java.util.List;
import java.util.UUID;

public final class FindDeletedOrderByIdUseCaseInteractor implements FindDeletedOrderByIdUseCase {
    private final OrderGateway orderGateway;

    public FindDeletedOrderByIdUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public OrderTombstone execute(UUID id) {
        if (id == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "id",
                "common.identifier.required",
                "Identifier is required."
            )));
        }

        return orderGateway.findDeletedById(id);
    }
}
