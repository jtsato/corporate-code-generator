package io.github.jtsato.customerorderservice.core.domains.order.usecase.update;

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

class UpdateOrderUseCaseInteractorTests {
    private static final class FakeOrderGateway implements OrderGateway {
        private Order received;
        private Order result;
        private int updateCallCount;
        private UpdateOrderCommand receivedCommand;

        @Override
        public List<Order> findAll() { return List.of(); }

        @Override
        public List<Order> findByFilter(FilterExpression filterExpression) { return List.of(); }

        @Override
        public PageResult<Order> findPage(PageRequest pageRequest) { return null; }

        @Override
        public PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

        @Override
        public Order findById(UUID id) { return null; }

        @Override
        public OrderTombstone findDeletedById(UUID id) { return null; }

        @Override
        public PageResult<OrderTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

        @Override
        public Order create(Order entity) { return null; }

        @Override
        public Order update(Order entity) {
            updateCallCount++;
            received = entity;
            return result;
        }

        @Override
        public void deleteById(UUID id) { }

        @Override
        public void restoreById(UUID id) { }
        @Override public Order createWithRelationships(CreateOrderCommand command) { return null; }
        @Override public Order updateWithRelationships(UpdateOrderCommand command) { updateCallCount++; receivedCommand = command; return result; }
        @Override public Order patchWithRelationships(PatchOrderCommand command) { return null; }
    }

    @Test
    void shouldRejectNullCommand() {
        var gateway = new FakeOrderGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new UpdateOrderUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.command.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.updateCallCount);
    }

    @Test
    void shouldRejectNullIdInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new UpdateOrderCommand(null, new BigDecimal("124.45"), "sample-3", UUID.fromString("11111111-1111-1111-1111-111111111112"))
        );

        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullTotalInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new UpdateOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, "sample-3", UUID.fromString("11111111-1111-1111-1111-111111111112"))
        );

        assertEquals("total", exception.getFields().getFirst().name());
        assertEquals("order.total.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullStatusInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new UpdateOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), new BigDecimal("124.45"), null, UUID.fromString("11111111-1111-1111-1111-111111111112"))
        );

        assertEquals("status", exception.getFields().getFirst().name());
        assertEquals("order.status.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullCustomerIdInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new UpdateOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), new BigDecimal("124.45"), "sample-3", null)
        );

        assertEquals("customerId", exception.getFields().getFirst().name());
        assertEquals("order.customerId.required", exception.getFields().getFirst().messageKey());
    }


    @Test
    void shouldUpdateAndDelegateWalletPreservingItsValues() {
        var gateway = new FakeOrderGateway();
        gateway.result = new Order(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            new BigDecimal("124.45"),
            "sample-3",
            new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3")
        );
        var command = new UpdateOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), new BigDecimal("124.45"), "sample-3", UUID.fromString("11111111-1111-1111-1111-111111111112"));

        var result = new UpdateOrderUseCaseInteractor(gateway).execute(command);

        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"), gateway.receivedCommand.id());
        assertEquals(new BigDecimal("124.45"), gateway.receivedCommand.total());
        assertEquals("sample-3", gateway.receivedCommand.status());
        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111112"), gateway.receivedCommand.customerId());

        assertSame(gateway.result, result);
        assertEquals(1, gateway.updateCallCount);
    }
}
