package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.request;

import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import java.math.BigDecimal;
import java.util.UUID;

public final class PatchOrderRequest {
    private BigDecimal total;
    private boolean totalProvided;
    private String status;
    private boolean statusProvided;
    private UUID customerId;
    private boolean customerIdProvided;

    public PatchOrderRequest() {
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
        this.totalProvided = true;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
        this.statusProvided = true;
    }

    public UUID getCustomerId() {
        return customerId;
    }

    public void setCustomerId(UUID customerId) {
        this.customerId = customerId;
        this.customerIdProvided = true;
    }

    public PatchOrderCommand toCommand(UUID id) {
        return new PatchOrderCommand(
            id,
            total,
            totalProvided,
            status,
            statusProvided,
            customerId,
            customerIdProvided
        );
    }
}
