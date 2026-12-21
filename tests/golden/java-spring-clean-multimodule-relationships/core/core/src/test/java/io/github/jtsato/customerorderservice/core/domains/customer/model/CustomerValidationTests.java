package io.github.jtsato.customerorderservice.core.domains.customer.model;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.List;
import org.junit.jupiter.api.Test;
class CustomerValidationTests {
    @Test void rejectsMissingRequiredFields() {
        ValidationException exception = assertThrows(ValidationException.class, () -> new Customer(null, null, null));
        assertEquals(List.of("email", "id", "name"), exception.getFields().stream().map(field -> field.name()).toList());
        exception.getFields().forEach(field -> { assertFalse(field.name().isBlank()); assertFalse(field.messageKey().isBlank()); assertFalse(field.defaultMessage().isBlank()); });
    }
}
