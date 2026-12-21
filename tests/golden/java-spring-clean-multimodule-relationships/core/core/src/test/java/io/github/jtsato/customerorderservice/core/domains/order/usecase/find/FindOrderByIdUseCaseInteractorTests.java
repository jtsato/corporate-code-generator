package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class FindOrderByIdUseCaseInteractorTests {
    private static final class FakeOrderGateway implements OrderGateway {
        private UUID received;
        private Order result;
        private int findByIdCallCount;

        @Override
        public List<Order> findAll() { return List.of(); }

        @Override
        public List<Order> findByFilter(FilterExpression filterExpression) { return List.of(); }

        @Override
        public PageResult<Order> findPage(PageRequest pageRequest) { return null; }

        @Override
        public PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

        @Override
        public Order findById(UUID id) {
            findByIdCallCount++;
            received = id;
            return result;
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
    void shouldDelegateIdentifierToGatewayAndReturnItsResult() {
        var gateway = new FakeOrderGateway();
        var identifier = UUID.fromString("11111111-1111-1111-1111-111111111111");
        gateway.result = new Order(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            new BigDecimal("124.45"),
            "sample-3",
            new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3")
        );


        var result = new FindOrderByIdUseCaseInteractor(gateway).execute(identifier);

        assertSame(identifier, gateway.received);
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findByIdCallCount);
    }

    @Test
    void shouldRejectNullIdentifier() {
        var gateway = new FakeOrderGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindOrderByIdUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByIdCallCount);
    }
}
