package io.github.jtsato.customerorderservice.core.domains.customer.usecase.create;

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
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerCommand;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CreateCustomerUseCaseInteractorTests {
    private static final class FakeCustomerGateway implements CustomerGateway {
        private Customer received;
        private Customer result;
        private int createCallCount;

        @Override
        public List<Customer> findAll() { return List.of(); }

        @Override
        public List<Customer> findByFilter(FilterExpression filterExpression) { return List.of(); }

        @Override
        public PageResult<Customer> findPage(PageRequest pageRequest) { return null; }

        @Override
        public PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

        @Override
        public Customer findById(UUID id) { return null; }

        @Override
        public CustomerTombstone findDeletedById(UUID id) { return null; }

        @Override
        public PageResult<CustomerTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

        @Override
        public Customer create(Customer entity) {
            createCallCount++;
            received = entity;
            return result;
        }

        @Override
        public Customer update(Customer entity) { return null; }

        @Override
        public void deleteById(UUID id) { }

        @Override
        public void restoreById(UUID id) { }
    }

    @Test
    void shouldRejectNullCommand() {
        var gateway = new FakeCustomerGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new CreateCustomerUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.command.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.createCallCount);
    }

    @Test
    void shouldRejectNullIdInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new CreateCustomerCommand(null, "sample-2", "sample-3")
        );

        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullNameInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new CreateCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), null, "sample-3")
        );

        assertEquals("name", exception.getFields().getFirst().name());
        assertEquals("customer.name.required", exception.getFields().getFirst().messageKey());
    }
    @Test
    void shouldRejectNullEmailInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new CreateCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), "sample-2", null)
        );

        assertEquals("email", exception.getFields().getFirst().name());
        assertEquals("customer.email.required", exception.getFields().getFirst().messageKey());
    }


    @Test
    void shouldCreateAndDelegateWalletPreservingItsValues() {
        var gateway = new FakeCustomerGateway();
        gateway.result = new Customer(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            "sample-2",
            "sample-3"
        );
        var command = new CreateCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111111"), "sample-2", "sample-3");

        var result = new CreateCustomerUseCaseInteractor(gateway).execute(command);

        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"), gateway.received.getId());
        assertEquals("sample-2", gateway.received.getName());
        assertEquals("sample-3", gateway.received.getEmail());

        assertSame(gateway.result, result);
        assertEquals(1, gateway.createCallCount);
    }
}
