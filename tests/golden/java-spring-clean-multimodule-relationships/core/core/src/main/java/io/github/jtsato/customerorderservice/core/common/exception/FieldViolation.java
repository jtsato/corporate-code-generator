package io.github.jtsato.customerorderservice.core.common.exception;

public record FieldViolation(String name, String messageKey, String defaultMessage) {
}
