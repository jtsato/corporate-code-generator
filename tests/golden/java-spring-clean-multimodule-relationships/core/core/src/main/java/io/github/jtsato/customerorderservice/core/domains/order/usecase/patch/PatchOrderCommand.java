package io.github.jtsato.customerorderservice.core.domains.order.usecase.patch;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.math.BigDecimal;
import java.util.UUID;

public record PatchOrderCommand(
    UUID id,
    BigDecimal total,
    boolean totalProvided,
    String status,
    boolean statusProvided,
    UUID customerId,
    boolean customerIdProvided
) {
    public PatchOrderCommand {
        var fields = new java.util.ArrayList<FieldViolation>();
        if (totalProvided && total == null) {
            fields.add(new FieldViolation(
                "total",
                "order.total.required",
                "Total is required."
            ));
        }
        if (statusProvided && status == null) {
            fields.add(new FieldViolation(
                "status",
                "order.status.required",
                "Status is required."
            ));
        }
        if (customerIdProvided && customerId == null) {
            fields.add(new FieldViolation(
                "customerId",
                "order.customerId.required",
                "customerId is required."
            ));
        }
        if (!(totalProvided || statusProvided || customerIdProvided)) {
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
