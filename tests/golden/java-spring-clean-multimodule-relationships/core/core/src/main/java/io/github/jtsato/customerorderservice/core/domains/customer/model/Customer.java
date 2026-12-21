package io.github.jtsato.customerorderservice.core.domains.customer.model;

import io.github.jtsato.customerorderservice.core.common.validation.SelfValidating;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public class Customer extends SelfValidating<Customer> {
    @NotNull
    private final UUID id;
    @NotNull
    private final String name;
    @NotNull
    private final String email;

    public Customer(UUID id, String name, String email) {
        this.id = id;
        this.name = name;
        this.email = email;
        validateSelf();
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }
}
