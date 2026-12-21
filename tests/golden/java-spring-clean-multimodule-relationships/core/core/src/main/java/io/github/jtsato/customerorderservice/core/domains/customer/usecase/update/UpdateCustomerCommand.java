package io.github.jtsato.customerorderservice.core.domains.customer.usecase.update;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.UUID;

public record UpdateCustomerCommand(
    UUID id,
    String name,
    String email
) {
    public UpdateCustomerCommand {
        var fields = new java.util.ArrayList<FieldViolation>();
        if (id == null) {
            fields.add(new FieldViolation(
                "id",
                "common.identifier.required",
                "Identifier is required."
            ));
        }
        if (name == null) {
            fields.add(new FieldViolation(
                "name",
                "customer.name.required",
                "Name is required."
            ));
        }
        if (email == null) {
            fields.add(new FieldViolation(
                "email",
                "customer.email.required",
                "Email is required."
            ));
        }
        if (!fields.isEmpty()) {
            throw new ValidationException(fields);
        }
    }
}
