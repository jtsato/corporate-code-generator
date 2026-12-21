package io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerCommand;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class RestoreCustomerUseCaseInteractorTests {
    private static final class FakeCustomerGateway implements CustomerGateway {
        private int restoreCallCount;
        private UUID receivedId;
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
        public Customer create(Customer entity) { return null; }

        @Override
        public Customer update(Customer entity) { return null; }

        @Override
        public void deleteById(UUID id) { }

        @Override
        public void restoreById(UUID id) {
            restoreCallCount++;
            receivedId = id;
        }
    }

    @Test
    void shouldRejectNullCommand() {
        var gateway = new FakeCustomerGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new RestoreCustomerUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("command", exception.getFields().getFirst().name());
        assertEquals("common.command.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.restoreCallCount);
    }

    @Test
    void shouldRejectNullIdentifierInCommand() {
        var exception = assertThrows(
            ValidationException.class,
            () -> new RestoreCustomerCommand(null)
        );

        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
    }

    @Test
    void shouldDelegateIdentifierExactlyOnce() {
        var gateway = new FakeCustomerGateway();
        var id = UUID.fromString("11111111-1111-1111-1111-111111111111");
        new RestoreCustomerUseCaseInteractor(gateway).execute(new RestoreCustomerCommand(id));

        assertEquals(1, gateway.restoreCallCount);
        assertEquals(id, gateway.receivedId);
    }
}
