package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order;

import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
@Schema(description = "OrderTombstone response")
public record OrderTombstoneResponse(
    @Schema(description = "Order id.") UUID id,
    @Schema(description = "Order total.") BigDecimal total,
    @Schema(description = "Order status.") String status,
    @Schema(description = "Order deletion timestamp.") Instant deletedAt
) {
    public static OrderTombstoneResponse from(OrderTombstone orderTombstone) {
        return new OrderTombstoneResponse(
            orderTombstone.getId(),
            orderTombstone.getTotal(),
            orderTombstone.getStatus(),
            orderTombstone.getDeletedAt()
        );
    }
}
