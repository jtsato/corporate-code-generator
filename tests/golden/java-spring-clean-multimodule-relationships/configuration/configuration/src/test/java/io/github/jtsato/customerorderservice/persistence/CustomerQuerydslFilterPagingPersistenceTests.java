package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterCondition;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroup;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterPageUseCase;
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
class CustomerQuerydslFilterPagingPersistenceTests {
    private static final UUID CUSTOMER_ID1 =
        UUID.fromString("11111111-1111-1111-1111-111111111111");

    private static final UUID CUSTOMER_ID2 =
        UUID.fromString("11111111-1111-1111-1111-111111111112");

    private static final UUID CUSTOMER_ID3 =
        UUID.fromString("11111111-1111-1111-1111-111111111113");

    private static final UUID CUSTOMER_ID4 =
        UUID.fromString("11111111-1111-1111-1111-111111111114");

    private static final UUID CUSTOMER_ID5 =
        UUID.fromString("11111111-1111-1111-1111-111111111115");

    @Autowired
    private FindCustomersByFilterPageUseCase findCustomersByFilterPageUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @BeforeEach
    void arrange() {
        customerRepository.deleteAll();
        customerRepository.saveAllAndFlush(List.of(
            new CustomerEntity(CUSTOMER_ID1, "sample", "sample"),
            new CustomerEntity(CUSTOMER_ID2, "sample-2", "sample"),
            new CustomerEntity(CUSTOMER_ID3, "sample-3", "sample"),
            new CustomerEntity(CUSTOMER_ID4, "sample-4", "sample"),
            new CustomerEntity(CUSTOMER_ID5, "sample-5", "sample")
        ));
    }

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldReturnFirstPageForEmptyFilter() {
        PageResult<Customer> result = findCustomersByFilterPageUseCase.execute(
            FilterExpression.empty(),
            PageRequest.of(0, 2)
        );

        assertThat(result.items()).hasSize(2);
        assertThat(result.totalItems()).isEqualTo(5);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.page()).isEqualTo(0);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldFilterByNameAndReturnFirstPage() {
        PageResult<Customer> result = findCustomersByFilterPageUseCase.execute(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.IN, List.of("sample-3", "sample-4", "sample-5"))))),
            PageRequest.of(0, 2)
        );

        assertThat(result.items()).hasSize(2);
        assertThat(result.totalItems()).isEqualTo(3);
        assertThat(result.totalPages()).isEqualTo(2);
        assertThat(result.page()).isEqualTo(0);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldFilterByNameAndReturnSecondPage() {
        PageResult<Customer> result = findCustomersByFilterPageUseCase.execute(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.IN, List.of("sample-3", "sample-4", "sample-5"))))),
            PageRequest.of(1, 2)
        );

        assertThat(result.items()).hasSize(1);
        assertThat(result.totalItems()).isEqualTo(3);
        assertThat(result.totalPages()).isEqualTo(2);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldApplyNameAndFilterWithPaging() {
        PageResult<Customer> result = findCustomersByFilterPageUseCase.execute(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.NOT_EQUALS, "sample"), FilterCondition.of("name", FilterOperator.EQUALS, "sample-2")))),
            PageRequest.of(0, 2)
        );

        assertThat(result.items()).hasSize(1);
        assertThat(result.totalItems()).isEqualTo(1);
        assertThat(result.totalPages()).isEqualTo(1);
        assertThat(result.page()).isEqualTo(0);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldReturnEmptyPageForNameFilterOutOfRange() {
        PageResult<Customer> result = findCustomersByFilterPageUseCase.execute(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("name", FilterOperator.IN, List.of("sample-3", "sample-4", "sample-5"))))),
            PageRequest.of(5, 2)
        );

        assertThat(result.items()).hasSize(0);
        assertThat(result.totalItems()).isEqualTo(3);
        assertThat(result.totalPages()).isEqualTo(2);
        assertThat(result.page()).isEqualTo(5);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldPropagateInvalidFilter() {
        assertThatThrownBy(() -> findCustomersByFilterPageUseCase.execute(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("unsupported", FilterOperator.EQUALS, "value")))),
            PageRequest.of(0, 2)
        )).isInstanceOf(ValidationException.class);
    }

}
