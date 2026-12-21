package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.request;

import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import java.math.BigDecimal;
import java.util.UUID;

public record UpdateOrderRequest(
    BigDecimal total,
    String status,
    UUID customerId
) {
    public UpdateOrderCommand toCommand(UUID id) {
        return new UpdateOrderCommand(
            id,
            total,
            status,
            customerId
        );
    }
}
