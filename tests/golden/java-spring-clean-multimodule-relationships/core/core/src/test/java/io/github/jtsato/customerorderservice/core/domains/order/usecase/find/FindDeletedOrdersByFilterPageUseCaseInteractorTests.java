package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterCondition;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroup;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class FindDeletedOrdersByFilterPageUseCaseInteractorTests {
    private static final class FakeOrderGateway implements OrderGateway {
        private final List<Order> result = new ArrayList<>();
        private FilterExpression receivedFilter;
        private PageRequest receivedPageRequest;
        private PageResult<OrderTombstone> pageResult;
        private int findAllCallCount;
        private int findByFilterCallCount;
        private int findPageCallCount;
        private int findByFilterPageCallCount;

        @Override
        public List<Order> findAll() {
            findAllCallCount++;
            return result;
        }

        @Override
        public List<Order> findByFilter(FilterExpression filterExpression) {
            findByFilterCallCount++;
            return result;
        }

        @Override
        public PageResult<Order> findPage(PageRequest pageRequest) {
            findPageCallCount++;
            return null;

        }

        @Override
        public PageResult<OrderTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
            findByFilterPageCallCount++;
            receivedFilter = filterExpression;
            receivedPageRequest = pageRequest;
            return pageResult;
        }

        @Override
        public PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }


        @Override
        public Order findById(UUID id) {
            return null;
        }

        @Override
        public OrderTombstone findDeletedById(UUID id) { return null; }



        @Override
        public Order create(Order entity) { return null; }

        @Override
        public Order update(Order entity) { return null; }

        @Override
        public void deleteById(UUID id) { }

        @Override
        public void restoreById(UUID id) { }
        @Override public Order createWithRelationships(CreateOrderCommand command) { return null; }
        @Override public Order updateWithRelationships(UpdateOrderCommand command) { return null; }
        @Override public Order patchWithRelationships(PatchOrderCommand command) { return null; }
    }

    @Test
    void shouldDelegateFilterAndPageRequestToGatewayAndReturnItsResult() {
        var gateway = new FakeOrderGateway();
        var expression = FilterExpression.of(FilterGroup.and(List.of(FilterCondition.isNotNull("id"))));
        var pageRequest = PageRequest.of(1, 2);
        gateway.pageResult = new PageResult<>(List.of(), 1, 2, 0);

        var result = new FindDeletedOrdersByFilterPageUseCaseInteractor(gateway).execute(expression, pageRequest);

        assertSame(expression, gateway.receivedFilter);
        assertSame(pageRequest, gateway.receivedPageRequest);
        assertSame(gateway.pageResult, result);
        assertEquals(1, gateway.findByFilterPageCallCount);
        assertEquals(0, gateway.findAllCallCount);
        assertEquals(0, gateway.findByFilterCallCount);
        assertEquals(0, gateway.findPageCallCount);
    }

    @Test
    void shouldAcceptEmptyFilterExpression() {
        var gateway = new FakeOrderGateway();
        var expression = FilterExpression.empty();
        var pageRequest = PageRequest.of(0, 2);
        gateway.pageResult = new PageResult<>(List.of(), 0, 2, 0);

        var result = new FindDeletedOrdersByFilterPageUseCaseInteractor(gateway).execute(expression, pageRequest);

        assertFalse(gateway.receivedFilter.hasFilters());
        assertSame(gateway.pageResult, result);
        assertEquals(1, gateway.findByFilterPageCallCount);
    }

    @Test
    void shouldRejectNullFilterExpression() {
        var gateway = new FakeOrderGateway();
        var pageRequest = PageRequest.of(0, 2);

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindDeletedOrdersByFilterPageUseCaseInteractor(gateway).execute(null, pageRequest)
        );

        assertEquals("filterExpression", exception.getFields().getFirst().name());
        assertEquals("common.filter.expression.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByFilterPageCallCount);
    }

    @Test
    void shouldRejectNullPageRequest() {
        var gateway = new FakeOrderGateway();
        var expression = FilterExpression.empty();

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindDeletedOrdersByFilterPageUseCaseInteractor(gateway).execute(expression, null)
        );

        assertEquals("pageRequest", exception.getFields().getFirst().name());
        assertEquals("common.paging.page-request.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByFilterPageCallCount);
    }
}
