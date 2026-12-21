package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.request;

import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import java.math.BigDecimal;
import java.util.UUID;

public record CreateOrderRequest(
    UUID id,
    BigDecimal total,
    String status,
    UUID customerId
) {
    public CreateOrderCommand toCommand() {
        return new CreateOrderCommand(
            id,
            total,
            status,
            customerId
        );
    }
}
