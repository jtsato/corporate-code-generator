package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterCondition;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroup;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroupOperator;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class FindOrdersByCustomerUseCaseInteractorTests {
    private static final UUID PARENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111112");

    private static final class Recorder {
        private final List<UUID> parentLookups = new ArrayList<>();
        private final List<FilterExpression> childFilters = new ArrayList<>();
        private final PageResult<Order> page = new PageResult<>(List.of(), 0, 20, 0);
        private boolean parentMissing;

        FindCustomerByIdUseCase parentUseCase() {
            return id -> {
                parentLookups.add(id);
                if (parentMissing) {
                    throw new NotFoundException("customer.not-found", "Customer was not found.");
                }
                return null;
            };
        }

        FindOrdersByFilterPageUseCase childUseCase() {
            return (filterExpression, pageRequest) -> {
                childFilters.add(filterExpression);
                return page;
            };
        }

        FindOrdersByCustomerUseCaseInteractor interactor() {
            return new FindOrdersByCustomerUseCaseInteractor(parentUseCase(), childUseCase());
        }
    }

    @Test
    void shouldResolveTheParentThenListItsRecords() {
        var recorder = new Recorder();

        var result = recorder.interactor().execute(PARENT_ID, FilterExpression.empty(), PageRequest.of(0, 20));

        assertSame(recorder.page, result);
        assertEquals(List.of(PARENT_ID), recorder.parentLookups);
        assertEquals(1, recorder.childFilters.size());
        var root = recorder.childFilters.getFirst().root().orElseThrow();
        assertEquals(FilterGroupOperator.AND, root.operator());
        assertEquals(List.of(FilterCondition.of("customerId", FilterOperator.EQUALS, String.valueOf(PARENT_ID))), root.conditions());
        assertTrue(root.groups().isEmpty());
    }

    @Test
    void shouldCombineTheParentConditionWithTheCallersFilter() {
        var recorder = new Recorder();
        var callerGroup = FilterGroup.or(List.of(FilterCondition.isNotNull("id")));

        recorder.interactor().execute(PARENT_ID, FilterExpression.of(callerGroup), PageRequest.of(0, 20));

        var root = recorder.childFilters.getFirst().root().orElseThrow();
        assertEquals(FilterGroupOperator.AND, root.operator());
        assertEquals("customerId", root.conditions().getFirst().field());
        assertEquals(List.of(callerGroup), root.groups());
    }

    @Test
    void shouldReportAMissingParentWithoutListingRecords() {
        var recorder = new Recorder();
        recorder.parentMissing = true;

        var exception = assertThrows(
            NotFoundException.class,
            () -> recorder.interactor().execute(PARENT_ID, FilterExpression.empty(), PageRequest.of(0, 20))
        );

        assertEquals("customer.not-found", exception.getMessageKey());
        assertTrue(recorder.childFilters.isEmpty());
    }

    @Test
    void shouldRejectNullArgumentsWithoutLookingAnythingUp() {
        var recorder = new Recorder();

        var noIdentifier = assertThrows(ValidationException.class, () -> recorder.interactor().execute(null, FilterExpression.empty(), PageRequest.of(0, 20)));
        var noFilter = assertThrows(ValidationException.class, () -> recorder.interactor().execute(PARENT_ID, null, PageRequest.of(0, 20)));
        var noPage = assertThrows(ValidationException.class, () -> recorder.interactor().execute(PARENT_ID, FilterExpression.empty(), null));

        assertEquals("common.identifier.required", noIdentifier.getFields().getFirst().messageKey());
        assertEquals("common.filter.expression.required", noFilter.getFields().getFirst().messageKey());
        assertEquals("common.paging.page-request.required", noPage.getFields().getFirst().messageKey());
        assertTrue(recorder.parentLookups.isEmpty());
        assertTrue(recorder.childFilters.isEmpty());
    }
}
