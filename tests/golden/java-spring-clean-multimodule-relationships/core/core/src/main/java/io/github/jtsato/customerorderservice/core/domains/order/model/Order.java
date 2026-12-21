package io.github.jtsato.customerorderservice.core.domains.order.model;

import io.github.jtsato.customerorderservice.core.common.validation.SelfValidating;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public class Order extends SelfValidating<Order> {
    @NotNull
    private final UUID id;
    @NotNull
    private final BigDecimal total;
    @NotNull
    private final String status;
    @NotNull
    private final Customer customer;

    public Order(UUID id, BigDecimal total, String status, Customer customer) {
        this.id = id;
        this.total = total;
        this.status = status;
        this.customer = customer;
        validateSelf();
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

    public Customer getCustomer() {
        return customer;
    }
}
