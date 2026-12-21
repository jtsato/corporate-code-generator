package io.github.jtsato.customerorderservice.infra.database.domains.order.entity;

import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "orders")
public class OrderEntity {
    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "total", nullable = false)
    private BigDecimal total;

    @Column(name = "status", nullable = false)
    private String status;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false, foreignKey = @ForeignKey(name = "fk_orders_customer_id"))
    private CustomerEntity customer;

    protected OrderEntity() {
    }

    public OrderEntity(UUID id, BigDecimal total, String status, CustomerEntity customer) {
        this.id = id;
        this.total = total;
        this.status = status;
        this.customer = customer;
        this.deletedAt = null;
        this.deletionScope = ACTIVE_SCOPE;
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

    public CustomerEntity getCustomer() {
        return customer;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }
    public boolean isActive() {
        return deletedAt == null && ACTIVE_SCOPE.equals(deletionScope);
    }

    public void markDeleted(String deletionScope) {
        this.deletedAt = Instant.now();
        this.deletionScope = deletionScope;
    }

    public void restore() {
        this.deletedAt = null;
        this.deletionScope = ACTIVE_SCOPE;
    }

    public static final String ACTIVE_SCOPE = "ACTIVE";

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "deletion_scope", nullable = false)
    private String deletionScope;
}
