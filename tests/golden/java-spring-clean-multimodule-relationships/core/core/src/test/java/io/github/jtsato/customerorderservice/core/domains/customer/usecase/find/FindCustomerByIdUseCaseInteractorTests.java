package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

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
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class FindCustomerByIdUseCaseInteractorTests {
    private static final class FakeCustomerGateway implements CustomerGateway {
        private UUID received;
        private Customer result;
        private int findByIdCallCount;

        @Override
        public List<Customer> findAll() { return List.of(); }

        @Override
        public List<Customer> findByFilter(FilterExpression filterExpression) { return List.of(); }

        @Override
        public PageResult<Customer> findPage(PageRequest pageRequest) { return null; }

        @Override
        public PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) { return null; }

        @Override
        public Customer findById(UUID id) {
            findByIdCallCount++;
            received = id;
            return result;
        }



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
        public void restoreById(UUID id) { }
    }

    @Test
    void shouldDelegateIdentifierToGatewayAndReturnItsResult() {
        var gateway = new FakeCustomerGateway();
        var identifier = UUID.fromString("11111111-1111-1111-1111-111111111111");
        gateway.result = new Customer(
            UUID.fromString("11111111-1111-1111-1111-111111111111"),
            "sample-2",
            "sample-3"
        );


        var result = new FindCustomerByIdUseCaseInteractor(gateway).execute(identifier);

        assertSame(identifier, gateway.received);
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findByIdCallCount);
    }

    @Test
    void shouldRejectNullIdentifier() {
        var gateway = new FakeCustomerGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindCustomerByIdUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("id", exception.getFields().getFirst().name());
        assertEquals("common.identifier.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByIdCallCount);
    }
}
