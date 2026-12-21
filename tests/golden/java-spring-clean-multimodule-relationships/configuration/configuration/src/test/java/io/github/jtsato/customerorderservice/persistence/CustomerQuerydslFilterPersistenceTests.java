package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.filter.FilterCondition;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroup;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroupOperator;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterUseCase;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class CustomerQuerydslFilterPersistenceTests {
    private static final UUID CUSTOMER_ID1 =
        UUID.fromString("11111111-1111-1111-1111-111111111111");

    private static final UUID CUSTOMER_ID2 =
        UUID.fromString("11111111-1111-1111-1111-111111111112");

    private static final UUID CUSTOMER_ID3 =
        UUID.fromString("11111111-1111-1111-1111-111111111113");

    @Autowired
    private FindCustomersByFilterUseCase findCustomersByFilterUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @BeforeEach
    void arrange() {
        customerRepository.deleteAll();
        customerRepository.saveAllAndFlush(List.of(
            new CustomerEntity(CUSTOMER_ID1, "sample", "sample"),
            new CustomerEntity(CUSTOMER_ID2, "sample-2", "sample"),
            new CustomerEntity(CUSTOMER_ID3, "sample-3", "sample")
        ));
    }

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldReturnAllRecordsWhenFilterExpressionIsEmpty() {
        assertThat(identifiersOf(FilterExpression.empty()))
            .containsExactlyInAnyOrder(CUSTOMER_ID1, CUSTOMER_ID2, CUSTOMER_ID3);
    }

    @Test
    void shouldFilterByNameEquals() {
        assertThat(identifiersOf(FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.EQUALS, "sample-2"))))))
            .containsExactlyInAnyOrder(CUSTOMER_ID2);
    }

    @Test
    void shouldFilterByNameIn() {
        assertThat(identifiersOf(FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.IN, List.of("sample", "sample-3")))))))
            .containsExactlyInAnyOrder(CUSTOMER_ID1, CUSTOMER_ID3);
    }

    @Test
    void shouldFilterByNameOrGroup() {
        assertThat(identifiersOf(FilterExpression.of(FilterGroup.or(List.of(FilterCondition.of("name", FilterOperator.EQUALS, "sample"), FilterCondition.of("name", FilterOperator.EQUALS, "sample-3"))))))
            .containsExactlyInAnyOrder(CUSTOMER_ID1, CUSTOMER_ID3);
    }

    @Test
    void shouldFilterByNameAndGroup() {
        assertThat(identifiersOf(FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.EQUALS, "sample-2"), FilterCondition.of("name", FilterOperator.NOT_EQUALS, "sample"))))))
            .containsExactlyInAnyOrder(CUSTOMER_ID2);
    }

    @Test
    void shouldFilterByNameNestedGroup() {
        assertThat(identifiersOf(FilterExpression.of(FilterGroup.of(FilterGroupOperator.AND, List.of(FilterCondition.of("name", FilterOperator.NOT_EQUALS, "sample")), List.of(FilterGroup.or(List.of(FilterCondition.of("name", FilterOperator.EQUALS, "sample-2"), FilterCondition.of("name", FilterOperator.EQUALS, "sample-3"))))))))
            .containsExactlyInAnyOrder(CUSTOMER_ID2, CUSTOMER_ID3);
    }

    private List<UUID> identifiersOf(FilterExpression filterExpression) {
        return findCustomersByFilterUseCase.execute(filterExpression)
            .stream()
            .map(Customer::getId)
            .toList();
    }
}
