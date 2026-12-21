package io.github.jtsato.customerorderservice.core.domains.order.model;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.List;
import org.junit.jupiter.api.Test;
class OrderValidationTests {
    @Test void rejectsMissingRequiredFields() {
        ValidationException exception = assertThrows(ValidationException.class, () -> new Order(null, null, null, null));
        assertEquals(List.of("customer", "id", "status", "total"), exception.getFields().stream().map(field -> field.name()).toList());
        exception.getFields().forEach(field -> { assertFalse(field.name().isBlank()); assertFalse(field.messageKey().isBlank()); assertFalse(field.defaultMessage().isBlank()); });
    }
}
