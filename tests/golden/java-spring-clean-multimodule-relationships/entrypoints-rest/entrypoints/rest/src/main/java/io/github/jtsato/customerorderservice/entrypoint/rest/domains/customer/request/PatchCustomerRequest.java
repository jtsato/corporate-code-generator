package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.request;

import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerCommand;
import java.util.UUID;

public final class PatchCustomerRequest {
    private String name;
    private boolean nameProvided;
    private String email;
    private boolean emailProvided;

    public PatchCustomerRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
        this.nameProvided = true;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
        this.emailProvided = true;
    }

    public PatchCustomerCommand toCommand(UUID id) {
        return new PatchCustomerCommand(
            id,
            name,
            nameProvided,
            email,
            emailProvided
        );
    }
}
