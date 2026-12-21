package io.github.jtsato.customerorderservice.infra.database.domains.customer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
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
import org.springframework.context.annotation.Import;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

/**
 * Persistence slice test for {@link CustomerGatewayProvider}.
 *
 * <p>Runs against a real embedded database with the schema derived from the JPA mapping, and
 * seeds one active row through SQL so the column mapping itself is exercised rather than assumed.
 * Each test method runs in its own rolled-back transaction.</p>
 */
@DataJpaTest
@Import(CustomerGatewayProvider.class)
@Sql("CustomerGatewayProviderTests.sql")
class CustomerGatewayProviderTests {
    private static final UUID SEEDED_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String SEEDED_CUSTOMER_NAME = "sample";
    private static final String SEEDED_CUSTOMER_EMAIL = "sample-2";
    private static final UUID CREATED_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111121");
    private static final String CREATED_CUSTOMER_NAME = "sample-11";
    private static final String CREATED_CUSTOMER_EMAIL = "sample-12";
    private static final UUID UPDATED_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111131");
    private static final String UPDATED_CUSTOMER_NAME = "sample-21";
    private static final String UPDATED_CUSTOMER_EMAIL = "sample-22";

    @Autowired
    private CustomerGatewayProvider customerGatewayProvider;

    @Autowired
    private CustomerRepository customerRepository;

    @Test
    void shouldFindSeededActiveRecordByIdentifier() {
        Customer customer = customerGatewayProvider.findById(SEEDED_CUSTOMER_ID);

        assertThat(customer).isNotNull();
        assertThat(customer.getId()).isEqualTo(SEEDED_CUSTOMER_ID);
        assertThat(customer.getName()).isEqualTo(SEEDED_CUSTOMER_NAME);
        assertThat(customer.getEmail()).isEqualTo(SEEDED_CUSTOMER_EMAIL);
        assertThat(customerRepository.count()).isEqualTo(1L);
    }

    @Test
    void shouldFailToFindUnknownIdentifier() {
        assertThatThrownBy(() -> customerGatewayProvider.findById(CREATED_CUSTOMER_ID))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void shouldCreateAndPersistRecord() {
        Customer created = customerGatewayProvider.create(new Customer(CREATED_CUSTOMER_ID, CREATED_CUSTOMER_NAME, CREATED_CUSTOMER_EMAIL));

        assertThat(created).isNotNull();
        assertThat(created.getId()).isEqualTo(CREATED_CUSTOMER_ID);
        assertThat(customerRepository.findById(CREATED_CUSTOMER_ID)).isPresent();
        assertThat(customerRepository.count()).isEqualTo(2L);
    }

    @Test
    void shouldRejectCreatingAnExistingIdentifier() {
        assertThatThrownBy(() -> customerGatewayProvider.create(new Customer(SEEDED_CUSTOMER_ID, SEEDED_CUSTOMER_NAME, SEEDED_CUSTOMER_EMAIL)))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void shouldUpdateExistingRecord() {
        Customer updated = customerGatewayProvider.update(new Customer(SEEDED_CUSTOMER_ID, UPDATED_CUSTOMER_NAME, UPDATED_CUSTOMER_EMAIL));

        assertThat(updated).isNotNull();
        assertThat(customerRepository.count()).isEqualTo(1L);
    }

    @Test
    void shouldSoftDeleteThenExposeRecordAsTombstone() {
        customerGatewayProvider.deleteById(SEEDED_CUSTOMER_ID);

        assertThatThrownBy(() -> customerGatewayProvider.findById(SEEDED_CUSTOMER_ID))
            .isInstanceOf(NotFoundException.class);

        CustomerTombstone tombstone = customerGatewayProvider.findDeletedById(SEEDED_CUSTOMER_ID);
        assertThat(tombstone.getId()).isEqualTo(SEEDED_CUSTOMER_ID);
        assertThat(tombstone.getDeletedAt()).isNotNull();
        assertThat(customerRepository.count()).isEqualTo(1L);
    }

    @Test
    void shouldRestoreSoftDeletedRecord() {
        customerGatewayProvider.deleteById(SEEDED_CUSTOMER_ID);
        customerGatewayProvider.restoreById(SEEDED_CUSTOMER_ID);

        assertThat(customerGatewayProvider.findById(SEEDED_CUSTOMER_ID)).isNotNull();
    }

    @Test
    void shouldReturnOnlyActiveRecordsFromFindAll() {
        List<Customer> before = customerGatewayProvider.findAll();
        assertThat(before).hasSize(1);

        customerGatewayProvider.deleteById(SEEDED_CUSTOMER_ID);

        assertThat(customerGatewayProvider.findAll()).isEmpty();
    }

    @Test
    void shouldPageActiveRecordsWithMetadata() {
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
    void shouldPageDeletedRecordsAfterSoftDelete() {
        customerGatewayProvider.deleteById(SEEDED_CUSTOMER_ID);

        PageResult<CustomerTombstone> page = customerGatewayProvider.findDeletedByFilterPage(
            FilterExpression.empty(),
            PageRequest.of(0, 20, List.of())
        );

        assertThat(page.items()).hasSize(1);
        assertThat(page.totalItems()).isEqualTo(1L);
    }
}
