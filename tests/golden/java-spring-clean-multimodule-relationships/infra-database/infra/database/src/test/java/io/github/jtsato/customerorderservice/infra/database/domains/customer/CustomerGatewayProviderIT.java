package io.github.jtsato.customerorderservice.infra.database.domains.customer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

/**
 * Persistence integration test for {@link CustomerGatewayProvider}.
 *
 * <p>The slice test runs against an embedded database, which accepts mappings and queries a
 * production engine can reject. This test runs the same provider against postgres:18-alpine in a
 * container, so the JPA mapping, the schema generated from it and the paging query are verified on
 * a real database engine.</p>
 *
 * <p>The class is named {@code *IT} so Surefire ignores it during {@code mvn test}. Failsafe runs
 * it only under the {@code integration-test} Maven profile, which requires a running Docker
 * daemon.</p>
 */
@Testcontainers
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(CustomerGatewayProvider.class)
class CustomerGatewayProviderIT {
    @Container
    private static final PostgreSQLContainer DATABASE = new PostgreSQLContainer("postgres:18-alpine");

    private static final UUID CREATED_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111121");
    private static final String CREATED_CUSTOMER_NAME = "sample-11";
    private static final String CREATED_CUSTOMER_EMAIL = "sample-12";
    private static final UUID SEEDED_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

    @Autowired
    private CustomerGatewayProvider customerGatewayProvider;

    @Autowired
    private CustomerRepository customerRepository;

    @DynamicPropertySource
    static void registerContainerDataSource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", DATABASE::getJdbcUrl);
        registry.add("spring.datasource.username", DATABASE::getUsername);
        registry.add("spring.datasource.password", DATABASE::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
    }

    @Test
    void shouldCreateAndReadRecordOnTheContainerDatabase() {
        customerGatewayProvider.create(new Customer(CREATED_CUSTOMER_ID, CREATED_CUSTOMER_NAME, CREATED_CUSTOMER_EMAIL));

        Customer customer = customerGatewayProvider.findById(CREATED_CUSTOMER_ID);

        assertThat(customer).isNotNull();
        assertThat(customer.getId()).isEqualTo(CREATED_CUSTOMER_ID);
        assertThat(customer.getName()).isEqualTo(CREATED_CUSTOMER_NAME);
        assertThat(customer.getEmail()).isEqualTo(CREATED_CUSTOMER_EMAIL);
        assertThat(customerRepository.count()).isEqualTo(1L);
    }

    @Test
    void shouldFailToFindUnknownIdentifierOnTheContainerDatabase() {
        assertThatThrownBy(() -> customerGatewayProvider.findById(SEEDED_CUSTOMER_ID))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void shouldPageActiveRecordsOnTheContainerDatabase() {
        customerGatewayProvider.create(new Customer(CREATED_CUSTOMER_ID, CREATED_CUSTOMER_NAME, CREATED_CUSTOMER_EMAIL));

        PageResult<Customer> page = customerGatewayProvider.findByFilterPage(
            FilterExpression.empty(),
            PageRequest.of(0, 20, List.of())
        );

        assertThat(page.items()).hasSize(1);
        assertThat(page.page()).isZero();
        assertThat(page.size()).isEqualTo(20);
        assertThat(page.totalItems()).isEqualTo(1L);
        assertThat(page.totalPages()).isEqualTo(1L);
    }

    @Test
    void shouldSoftDeleteAndExposeTombstoneOnTheContainerDatabase() {
        customerGatewayProvider.create(new Customer(CREATED_CUSTOMER_ID, CREATED_CUSTOMER_NAME, CREATED_CUSTOMER_EMAIL));

        customerGatewayProvider.deleteById(CREATED_CUSTOMER_ID);

        assertThatThrownBy(() -> customerGatewayProvider.findById(CREATED_CUSTOMER_ID))
            .isInstanceOf(NotFoundException.class);

        CustomerTombstone tombstone = customerGatewayProvider.findDeletedById(CREATED_CUSTOMER_ID);
        assertThat(tombstone.getDeletedAt()).isNotNull();
        assertThat(customerRepository.count()).isEqualTo(1L);
    }
}
