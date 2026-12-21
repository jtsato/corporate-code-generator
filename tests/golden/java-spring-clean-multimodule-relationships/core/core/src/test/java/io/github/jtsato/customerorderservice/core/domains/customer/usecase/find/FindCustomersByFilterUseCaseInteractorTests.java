package io.github.jtsato.customerorderservice.core.domains.customer.usecase.find;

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
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class FindCustomersByFilterUseCaseInteractorTests {
    private static final class FakeCustomerGateway implements CustomerGateway {
        private final List<Customer> result = new ArrayList<>();
        private FilterExpression received;
        private int findAllCallCount;
        private int findByFilterCallCount;

        @Override
        public List<Customer> findAll() {
            findAllCallCount++;
            return result;
        }

        @Override
        public List<Customer> findByFilter(FilterExpression filterExpression) {
            findByFilterCallCount++;
            received = filterExpression;
            return result;
        }

        @Override
        public PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
            return null;
        }

        @Override
        public PageResult<Customer> findPage(PageRequest pageRequest) {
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
    void shouldDelegateFilterExpressionToGatewayWithoutModifyingIt() {
        var gateway = new FakeCustomerGateway();
        var expression = FilterExpression.of(FilterGroup.and(List.of(FilterCondition.isNotNull("id"))));

        var result = new FindCustomersByFilterUseCaseInteractor(gateway).execute(expression);

        assertSame(expression, gateway.received);
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findByFilterCallCount);
        assertEquals(0, gateway.findAllCallCount);
    }

    @Test
    void shouldAcceptEmptyFilterExpression() {
        var gateway = new FakeCustomerGateway();
        var expression = FilterExpression.empty();

        var result = new FindCustomersByFilterUseCaseInteractor(gateway).execute(expression);

        assertSame(expression, gateway.received);
        assertFalse(gateway.received.hasFilters());
        assertSame(gateway.result, result);
        assertEquals(1, gateway.findByFilterCallCount);
    }

    @Test
    void shouldRejectNullFilterExpression() {
        var gateway = new FakeCustomerGateway();

        var exception = assertThrows(
            ValidationException.class,
            () -> new FindCustomersByFilterUseCaseInteractor(gateway).execute(null)
        );

        assertEquals("filterExpression", exception.getFields().getFirst().name());
        assertEquals("common.filter.expression.required", exception.getFields().getFirst().messageKey());
        assertEquals(0, gateway.findByFilterCallCount);
        assertEquals(0, gateway.findAllCallCount);
    }
}
