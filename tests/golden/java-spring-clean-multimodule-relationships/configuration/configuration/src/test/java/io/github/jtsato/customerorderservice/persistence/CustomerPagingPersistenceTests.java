package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.common.paging.SortOrder;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersPageUseCase;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.util.ArrayList;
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
class CustomerPagingPersistenceTests {
    @Autowired
    private FindCustomersPageUseCase findCustomersPageUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @BeforeEach
    void arrange() {
        customerRepository.deleteAll();
        customerRepository.saveAllAndFlush(List.of(
            new CustomerEntity(UUID.fromString("11111111-1111-1111-1111-111111111115"), "sample", "sample-5"),
            new CustomerEntity(UUID.fromString("11111111-1111-1111-1111-111111111114"), "sample", "sample-4"),
            new CustomerEntity(UUID.fromString("11111111-1111-1111-1111-111111111113"), "sample", "sample-3"),
            new CustomerEntity(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample", "sample-2"),
            new CustomerEntity(UUID.fromString("11111111-1111-1111-1111-111111111111"), "sample", "sample")
        ));
    }

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldReturnFirstPage() {
        PageResult<Customer> result = findCustomersPageUseCase.execute(PageRequest.of(0, 2));

        assertThat(result.items()).hasSize(2);
        assertThat(result.totalItems()).isEqualTo(5);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.page()).isEqualTo(0);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldReturnSecondPage() {
        PageResult<Customer> result = findCustomersPageUseCase.execute(PageRequest.of(1, 2));

        assertThat(result.items()).hasSize(2);
        assertThat(result.totalItems()).isEqualTo(5);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldReturnLastPage() {
        PageResult<Customer> result = findCustomersPageUseCase.execute(PageRequest.of(2, 2));

        assertThat(result.items()).hasSize(1);
        assertThat(result.totalItems()).isEqualTo(5);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.page()).isEqualTo(2);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldReturnEmptyPageOutOfRange() {
        PageResult<Customer> result = findCustomersPageUseCase.execute(PageRequest.of(10, 2));

        assertThat(result.items()).hasSize(0);
        assertThat(result.totalItems()).isEqualTo(5);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.page()).isEqualTo(10);
        assertThat(result.size()).isEqualTo(2);
    }

    @Test
    void shouldOrderByIdentifierWithoutSort() {
        var identifiers = new ArrayList<UUID>();
        for (int page = 0; page < 3; page++) {
            findCustomersPageUseCase.execute(PageRequest.of(page, 2)).items().forEach(item -> identifiers.add(item.getId()));
        }

        assertThat(identifiers).containsExactly(UUID.fromString("11111111-1111-1111-1111-111111111111"), UUID.fromString("11111111-1111-1111-1111-111111111112"), UUID.fromString("11111111-1111-1111-1111-111111111113"), UUID.fromString("11111111-1111-1111-1111-111111111114"), UUID.fromString("11111111-1111-1111-1111-111111111115"));
    }

    @Test
    void shouldOrderTiedRecordsByIdentifier() {
        var identifiers = new ArrayList<UUID>();
        for (int page = 0; page < 3; page++) {
            findCustomersPageUseCase.execute(PageRequest.of(page, 2, List.of(SortOrder.asc("name")))).items().forEach(item -> identifiers.add(item.getId()));
        }

        assertThat(identifiers).containsExactly(UUID.fromString("11111111-1111-1111-1111-111111111111"), UUID.fromString("11111111-1111-1111-1111-111111111112"), UUID.fromString("11111111-1111-1111-1111-111111111113"), UUID.fromString("11111111-1111-1111-1111-111111111114"), UUID.fromString("11111111-1111-1111-1111-111111111115"));
    }

}
