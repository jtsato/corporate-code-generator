package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class FindOrdersPageUseCaseInteractorTests {
    private static final class FakeOrderGateway implements OrderGateway {
        private PageRequest received;
        private PageResult<Order> result;
        private int findAllCallCount;
        private int findByFilterCallCount;
        private int findPageCallCount;

        @Override
        public List<Order> findAll() {
            findAllCallCount++;
            return List.of();
        }

        @Override
        public List<Order> findByFilter(FilterExpression filterExpression) {
            findByFilterCallCount++;
            return List.of();
        }

        @Override
        public PageResult<Order> findPage(PageRequest pageRequest) {
            findPageCallCount++;
            received = pageRequest;
            return result;
        }

        @Override
        public PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
            return null;
        }

        @Override
        public Order findById(UUID id) {
            return null;
        }

        @Override
        public OrderTombstone findDeletedById(UUID id) { return null; }

        @Override
        public PageResult<OrderTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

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
    void shouldDelegatePageRequestToGatewayAndReturnItsResult() {
        var gateway = new FakeOrderGateway();
        var pageRequest = PageRequest.of(0, 2);
        gateway.result = new PageResult<>(List.of(), 0, 2, 0);

        var result = new FindOrdersPageUseCaseInteractor(gateway).execute(pageRequest);

        assertSame(pageRequest, gateway.received);
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findPageCallCount);
        assertEquals(0, gateway.findAllCallCount);
        assertEquals(0, gateway.findByFilterCallCount);
    }

    @Test
    void shouldRejectNullPageRequest() {
        var gateway = new FakeOrderGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindOrdersPageUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("pageRequest", exception.getFields().getFirst().name());
        assertEquals("common.paging.page-request.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findPageCallCount);
    }
}
