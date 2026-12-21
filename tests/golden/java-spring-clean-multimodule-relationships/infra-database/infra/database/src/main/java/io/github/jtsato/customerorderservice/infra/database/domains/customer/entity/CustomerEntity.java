package io.github.jtsato.customerorderservice.infra.database.domains.customer.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "customers")
public class CustomerEntity {
    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "email", nullable = false)
    private String email;

    protected CustomerEntity() {
    }

    public CustomerEntity(UUID id, String name, String email) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.deletedAt = null;
        this.deletionScope = ACTIVE_SCOPE;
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
