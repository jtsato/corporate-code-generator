package io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerCommand;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PatchCustomerUseCaseInteractorTests {
    private static final class FakeCustomerGateway implements CustomerGateway {
        private Customer current;
        private Customer received;
        private Customer result;
        private int findByIdCallCount;
        private int updateCallCount;

        @Override public List<Customer> findAll() { return List.of(); }
        @Override public List<Customer> findByFilter(FilterExpression filterExpression) { return List.of(); }
        @Override public PageResult<Customer> findPage(PageRequest pageRequest) { return null; }
        @Override public PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }
        @Override public Customer findById(UUID id) { findByIdCallCount++; return current; }
        @Override public CustomerTombstone findDeletedById(UUID id) { return null; }
        @Override public PageResult<CustomerTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }
        @Override public Customer create(Customer entity) { return null; }
        @Override public Customer update(Customer entity) { updateCallCount++; received = entity; return result; }
        @Override public void deleteById(UUID id) { }
        @Override public void restoreById(UUID id) { }
    }

    @Test
    void shouldRejectNullCommand() {
        var gateway = new FakeCustomerGateway();
        var exception = assertThrows(ValidationException.class, () -> new PatchCustomerUseCaseInteractor(gateway).execute(null));
        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.command.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByIdCallCount);
        assertEquals(0, gateway.updateCallCount);
    }

    @Test
    void shouldRejectEmptyPatch() {
        var exception = assertThrows(ValidationException.class, () -> new PatchCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, false, null, false));
        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.patch.field.required", exception.getFields().getFirst().messageKey());
    }

    @Test
    void shouldRejectNullIdWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchCustomerCommand(null, "sample-2", true, "sample-3", true));
        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullNameWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, true, "sample-3", true));
        assertEquals("name", exception.getFields().getFirst().name());
        assertEquals("customer.name.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullEmailWhenProvided() {
        var exception = assertThrows(ValidationException.class, () -> new PatchCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), "sample-2", true, null, true));
        assertEquals("email", exception.getFields().getFirst().name());
        assertEquals("customer.email.required", exception.getFields().getFirst().messageKey());
    }

    @Test
    void shouldFindMergeAndUpdate() {
        var gateway = new FakeCustomerGateway();
        gateway.current = new Customer(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            "sample-2",
            "sample-3"
        );
        gateway.result = new Customer(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            "sample-2",
            "sample-3"
        );
        var result = new PatchCustomerUseCaseInteractor(gateway).execute(new PatchCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), "sample-3", true, "sample-4", true));
        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"), gateway.received.getId());
        assertEquals("sample-3", gateway.received.getName());
        assertEquals("sample-4", gateway.received.getEmail());
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findByIdCallCount);
        assertEquals(1, gateway.updateCallCount);
    }

    @Test
    void shouldPreserveOmittedName() {
        var gateway = new FakeCustomerGateway();
        gateway.current = new Customer(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            "sample-2",
            "sample-3"
        );
        gateway.result = gateway.current;
        new PatchCustomerUseCaseInteractor(gateway).execute(new PatchCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, false, "sample-3", true));
        assertEquals("sample-2", gateway.received.getName());
    }

}
