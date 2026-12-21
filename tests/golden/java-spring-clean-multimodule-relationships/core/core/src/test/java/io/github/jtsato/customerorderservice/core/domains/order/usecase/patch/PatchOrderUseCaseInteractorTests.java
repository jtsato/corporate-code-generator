package io.github.jtsato.customerorderservice.core.domains.order.usecase.patch;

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

class PatchOrderUseCaseInteractorTests {
    private static final class FakeOrderGateway implements OrderGateway {
        private Order current;
        private Order received;
        private Order result;
        private int findByIdCallCount;
        private int updateCallCount;
        private int patchCallCount;
        private PatchOrderCommand receivedCommand;

        @Override public List<Order> findAll() { return List.of(); }
        @Override public List<Order> findByFilter(FilterExpression filterExpression) { return List.of(); }
        @Override public PageResult<Order> findPage(PageRequest pageRequest) { return null; }
        @Override public PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }
        @Override public Order findById(UUID id) { findByIdCallCount++; return current; }
        @Override public OrderTombstone findDeletedById(UUID id) { return null; }
        @Override public PageResult<OrderTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }
        @Override public Order create(Order entity) { return null; }
        @Override public Order update(Order entity) { updateCallCount++; received = entity; return result; }
        @Override public void deleteById(UUID id) { }
        @Override public void restoreById(UUID id) { }
        @Override public Order createWithRelationships(CreateOrderCommand command) { return null; }
        @Override public Order updateWithRelationships(UpdateOrderCommand command) { return null; }
        @Override public Order patchWithRelationships(PatchOrderCommand command) { patchCallCount++; receivedCommand = command; return result; }
    }

    @Test
    void shouldRejectNullCommand() {
        var gateway = new FakeOrderGateway();
        var exception = assertThrows(ValidationException.class, () -> new PatchOrderUseCaseInteractor(gateway).execute(null));
        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.command.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByIdCallCount);
        assertEquals(0, gateway.updateCallCount);
    }

    @Test
    void shouldRejectEmptyPatch() {
        var exception = assertThrows(ValidationException.class, () -> new PatchOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, false, null, false, null, false));
        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.patch.field.required", exception.getFields().getFirst().messageKey());
    }

    @Test
    void shouldRejectNullIdWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchOrderCommand(null, new BigDecimal("124.45"), true, "sample-3", true, UUID.fromString("11111111-1111-1111-1111-111111111112"), true));
        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullTotalWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, true, "sample-3", true, UUID.fromString("11111111-1111-1111-1111-111111111112"), true));
        assertEquals("total", exception.getFields().getFirst().name());
        assertEquals("order.total.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullStatusWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), new BigDecimal("124.45"), true, null, true, UUID.fromString("11111111-1111-1111-1111-111111111112"), true));
        assertEquals("status", exception.getFields().getFirst().name());
        assertEquals("order.status.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullCustomerIdWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), new BigDecimal("124.45"), true, "sample-3", true, null, true));
        assertEquals("customerId", exception.getFields().getFirst().name());
        assertEquals("order.customerId.required", exception.getFields().getFirst().messageKey());
    }

    @Test
    void shouldFindMergeAndUpdate() {
        var gateway = new FakeOrderGateway();
        gateway.current = new Order(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            new BigDecimal("124.45"),
            "sample-3",
            new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3")
        );
        gateway.result = new Order(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            new BigDecimal("124.45"),
            "sample-3",
            new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3")
        );
        var result = new PatchOrderUseCaseInteractor(gateway).execute(new PatchOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), new BigDecimal("125.45"), true, "sample-4", true, UUID.fromString("11111111-1111-1111-1111-111111111112"), true));
        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"), gateway.receivedCommand.id());
        assertEquals(new BigDecimal("125.45"), gateway.receivedCommand.total());
        assertEquals("sample-4", gateway.receivedCommand.status());
        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111112"), gateway.receivedCommand.customerId());
        assertEquals(true, gateway.receivedCommand.customerIdProvided());
        assertSame(gateway.result, result);
        assertEquals(0, gateway.findByIdCallCount);
        assertEquals(1, gateway.patchCallCount);
    }

    @Test
    void shouldPreserveOmittedTotal() {
        var gateway = new FakeOrderGateway();
        gateway.current = new Order(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            new BigDecimal("124.45"),
            "sample-3",
            new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3")
        );
        gateway.result = gateway.current;
        new PatchOrderUseCaseInteractor(gateway).execute(new PatchOrderCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, false, "sample-3", true, UUID.fromString("11111111-1111-1111-1111-111111111112"), true));
        assertEquals((Object) null, gateway.receivedCommand.total());
        assertEquals(false, gateway.receivedCommand.totalProvided());
    }

}
