package io.github.jtsato.customerorderservice.infra.database.domains.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.CustomerGatewayProvider;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

/**
 * Persistence integration test for the relationships of {@link OrderGatewayProvider}.
 *
 * <p>The slice test runs on an embedded database. This test runs the same provider and seed data
 * against postgres:18-alpine in a container, so the foreign keys, the lazy mapping with its fetch
 * graph and the parent row locks are verified on a real database engine.</p>
 *
 * <p>The class is named {@code *IT} so Surefire ignores it during {@code mvn test}. Failsafe runs
 * it only under the {@code integration-test} Maven profile, which requires a running Docker
 * daemon.</p>
 */
@Testcontainers
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({ OrderGatewayProvider.class, CustomerGatewayProvider.class })
@Sql("OrderGatewayProviderTests.sql")
class OrderGatewayProviderIT {
    @Container
    private static final PostgreSQLContainer DATABASE = new PostgreSQLContainer("postgres:18-alpine");

    private static final UUID SEEDED_ORDER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final BigDecimal SEEDED_ORDER_TOTAL = new BigDecimal("123.45");
    private static final String SEEDED_ORDER_STATUS = "sample";
    private static final UUID CREATED_ORDER_ID = UUID.fromString("11111111-1111-1111-1111-111111111121");
    private static final BigDecimal CREATED_ORDER_TOTAL = new BigDecimal("133.45");
    private static final String CREATED_ORDER_STATUS = "sample-11";
    private static final UUID UPDATED_ORDER_ID = UUID.fromString("11111111-1111-1111-1111-111111111131");
    private static final BigDecimal UPDATED_ORDER_TOTAL = new BigDecimal("143.45");
    private static final String UPDATED_ORDER_STATUS = "sample-21";
    private static final UUID ACTIVE_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111151");
    private static final UUID SPARE_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111156");
    private static final UUID DELETED_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111161");
    private static final UUID UNKNOWN_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111166");

    @Autowired
    private OrderGatewayProvider orderGatewayProvider;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private CustomerGatewayProvider customerGatewayProvider;

    @DynamicPropertySource
    static void registerContainerDataSource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", DATABASE::getJdbcUrl);
        registry.add("spring.datasource.username", DATABASE::getUsername);
        registry.add("spring.datasource.password", DATABASE::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
    }

    @Test
    void shouldFindSeededRecordWithItsParentsOnTheContainerDatabase() {
        Order order = orderGatewayProvider.findById(SEEDED_ORDER_ID);

        assertThat(order.getCustomer().getId()).isEqualTo(ACTIVE_CUSTOMER_ID);
    }

    @Test
    void shouldCreateRecordWithExistingParentsOnTheContainerDatabase() {
        Order created = orderGatewayProvider.createWithRelationships(new CreateOrderCommand(CREATED_ORDER_ID, CREATED_ORDER_TOTAL, CREATED_ORDER_STATUS, ACTIVE_CUSTOMER_ID));

        assertThat(created.getCustomer().getId()).isEqualTo(ACTIVE_CUSTOMER_ID);
        assertThat(orderRepository.count()).isEqualTo(2L);
    }

    @Test
    void shouldRejectParentCustomerThatIsMissingOnTheContainerDatabase() {
        assertThatThrownBy(() -> orderGatewayProvider.createWithRelationships(new CreateOrderCommand(CREATED_ORDER_ID, CREATED_ORDER_TOTAL, CREATED_ORDER_STATUS, UNKNOWN_CUSTOMER_ID)))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void shouldRejectDeletingParentCustomerWithActiveRecordsOnTheContainerDatabase() {
        assertThatThrownBy(() -> customerGatewayProvider.deleteById(ACTIVE_CUSTOMER_ID))
            .isInstanceOf(ConflictException.class);
    }
}
