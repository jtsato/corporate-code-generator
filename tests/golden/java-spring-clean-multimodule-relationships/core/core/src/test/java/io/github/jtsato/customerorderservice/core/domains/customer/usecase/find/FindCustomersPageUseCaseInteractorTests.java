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

class FindCustomersPageUseCaseInteractorTests {
    private static final class FakeCustomerGateway implements CustomerGateway {
        private PageRequest received;
        private PageResult<Customer> result;
        private int findAllCallCount;
        private int findByFilterCallCount;
        private int findPageCallCount;

        @Override
        public List<Customer> findAll() {
            findAllCallCount++;
            return List.of();
        }

        @Override
        public List<Customer> findByFilter(FilterExpression filterExpression) {
            findByFilterCallCount++;
            return List.of();
        }

        @Override
        public PageResult<Customer> findPage(PageRequest pageRequest) {
            findPageCallCount++;
            received = pageRequest;
            return result;
        }

        @Override
        public PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
            return null;
        }

        @Override
        public Customer findById(UUID id) {
            return null;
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
    void shouldDelegatePageRequestToGatewayAndReturnItsResult() {
        var gateway = new FakeCustomerGateway();
        var pageRequest = PageRequest.of(0, 2);
        gateway.result = new PageResult<>(List.of(), 0, 2, 0);

        var result = new FindCustomersPageUseCaseInteractor(gateway).execute(pageRequest);

        assertSame(pageRequest, gateway.received);
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findPageCallCount);
        assertEquals(0, gateway.findAllCallCount);
        assertEquals(0, gateway.findByFilterCallCount);
    }

    @Test
    void shouldRejectNullPageRequest() {
        var gateway = new FakeCustomerGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindCustomersPageUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("pageRequest", exception.getFields().getFirst().name());
        assertEquals("common.paging.page-request.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findPageCallCount);
    }
}
