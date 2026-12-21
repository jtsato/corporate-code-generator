package io.github.jtsato.customerorderservice.infra.database.common.paging;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import java.util.List;
import org.junit.jupiter.api.Test;

class SpringDataPageResultMapperTests {
    @Test void shouldMapPageMetadataAndContent() { var source = new org.springframework.data.domain.PageImpl<>(List.of("a", "bb"), org.springframework.data.domain.PageRequest.of(2, 2), 7); var result = SpringDataPageResultMapper.toPageResult(source, String::length); assertEquals(2, result.page()); assertEquals(2, result.size()); assertEquals(7, result.totalItems()); assertEquals(List.of(1, 2), result.items()); }
    @Test void shouldPreserveItemOrder() { var result = SpringDataPageResultMapper.toPageResult(new org.springframework.data.domain.PageImpl<>(List.of("a", "bb", "ccc")), value -> value); assertEquals(List.of("a", "bb", "ccc"), result.items()); }
    @Test void shouldRejectInvalidInput() { assertViolation("page", "common.paging.page.required", () -> SpringDataPageResultMapper.toPageResult(null, value -> value)); assertViolation("mapper", "common.paging.mapper.required", () -> SpringDataPageResultMapper.toPageResult(new org.springframework.data.domain.PageImpl<>(List.of("a")), null)); }
    private static void assertViolation(String name, String key, org.junit.jupiter.api.function.Executable executable) { var violation = assertThrows(ValidationException.class, executable).getFields().getFirst(); assertEquals(name, violation.name()); assertEquals(key, violation.messageKey()); }
}
