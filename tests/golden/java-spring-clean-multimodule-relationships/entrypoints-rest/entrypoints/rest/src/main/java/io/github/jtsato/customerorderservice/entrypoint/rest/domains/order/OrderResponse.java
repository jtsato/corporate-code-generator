package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.math.BigDecimal;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
@Schema(description = "Order response")
public record OrderResponse(
    @Schema(description = "Order id.") UUID id,
    @Schema(description = "Order total.") BigDecimal total,
    @Schema(description = "Order status.") String status,
    @Schema(description = "Order customerId.") UUID customerId
) {
    public static OrderResponse from(Order order) {
        return new OrderResponse(
            order.getId(),
            order.getTotal(),
            order.getStatus(),
            order.getCustomer() == null ? null : order.getCustomer().getId()
        );
    }
}
