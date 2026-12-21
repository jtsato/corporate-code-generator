package io.github.jtsato.customerorderservice.core.domains.order.usecase.create;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.math.BigDecimal;
import java.util.UUID;

public record CreateOrderCommand(
    UUID id,
    BigDecimal total,
    String status,
    UUID customerId
) {
    public CreateOrderCommand {
        var fields = new java.util.ArrayList<FieldViolation>();
        if (id == null) {
            fields.add(new FieldViolation(
                "id",
                "common.identifier.required",
                "Identifier is required."
            ));
        }
        if (total == null) {
            fields.add(new FieldViolation(
                "total",
                "order.total.required",
                "Total is required."
            ));
        }
        if (status == null) {
            fields.add(new FieldViolation(
                "status",
                "order.status.required",
                "Status is required."
            ));
        }
        if (customerId == null) {
            fields.add(new FieldViolation(
                "customerId",
                "order.customerId.required",
                "customerId is required."
            ));
        }
        if (!fields.isEmpty()) {
            throw new ValidationException(fields);
        }
    }
}
