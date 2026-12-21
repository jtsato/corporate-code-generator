package io.github.jtsato.customerorderservice.core.domains.customer.model;

import java.time.Instant;
import java.util.UUID;

public class CustomerTombstone {
    private final UUID id;
    private final String name;
    private final String email;
    private final Instant deletedAt;

    public CustomerTombstone(UUID id, String name, String email, Instant deletedAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.deletedAt = deletedAt;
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

    public Instant getDeletedAt() {
        return deletedAt;
    }
}
