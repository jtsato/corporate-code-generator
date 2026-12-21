package io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.UUID;

public record PatchCustomerCommand(
    UUID id,
    String name,
    boolean nameProvided,
    String email,
    boolean emailProvided
) {
    public PatchCustomerCommand {
        var fields = new java.util.ArrayList<FieldViolation>();
        if (nameProvided && name == null) {
            fields.add(new FieldViolation(
                "name",
                "customer.name.required",
                "Name is required."
            ));
        }
        if (emailProvided && email == null) {
            fields.add(new FieldViolation(
                "email",
                "customer.email.required",
                "Email is required."
            ));
        }
        if (!(nameProvided || emailProvided)) {
            fields.add(new FieldViolation(
                "command",
                "common.patch.field.required",
                "At least one field must be provided."
            ));
        }
        if (id == null) {
            fields.add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }
        if (!fields.isEmpty()) {
            throw new ValidationException(fields);
        }
    }
}
