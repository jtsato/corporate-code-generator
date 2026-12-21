package io.github.jtsato.customerorderservice.core.domains.order.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public class OrderTombstone {
    private final UUID id;
    private final BigDecimal total;
    private final String status;
    private final Instant deletedAt;

    public OrderTombstone(UUID id, BigDecimal total, String status, Instant deletedAt) {
        this.id = id;
        this.total = total;
        this.status = status;
        this.deletedAt = deletedAt;
    }

    public UUID getId() {
        return id;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public String getStatus() {
        return status;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }
}
