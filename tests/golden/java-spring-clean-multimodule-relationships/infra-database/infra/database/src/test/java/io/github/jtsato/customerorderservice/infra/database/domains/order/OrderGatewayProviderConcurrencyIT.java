package io.github.jtsato.customerorderservice.infra.database.domains.order;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.CustomerGatewayProvider;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import java.math.BigDecimal;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.jdbc.JdbcTestUtils;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

/**
 * Concurrency integration test for the relationships of {@link OrderGatewayProvider}.
 *
 * <p>Runs against postgres:18-alpine in a container because the guarantees under test come from
 * the database engine: the parent row lock taken first by every write, the child-existence check
 * that follows it, and READ COMMITTED visibility. There is no transactional test wrapper
 * ({@code Propagation.NOT_SUPPORTED}), so every provider call commits on its own and the two
 * competing calls really run in separate transactions.</p>
 *
 * <p>Each iteration empties the tables, re-seeds them from the same script as the slice test, and
 * releases both calls at the same instant. The invariant is that an active Order never
 * points at a deleted parent, and the only legal outcomes are "the write succeeded and the parent
 * delete was refused with a conflict" or "the write was refused and the parent delete succeeded".</p>
 *
 * <p>Named {@code *IT}, so it runs under the {@code integration-test} Maven profile with Failsafe,
 * which requires a running Docker daemon.</p>
 */
@Testcontainers
@DataJpaTest
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({ OrderGatewayProvider.class, CustomerGatewayProvider.class })
class OrderGatewayProviderConcurrencyIT {
    private static final int ITERATIONS = 30;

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
    private CustomerGatewayProvider customerGatewayProvider;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @DynamicPropertySource
    static void registerContainerDataSource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", DATABASE::getJdbcUrl);
        registry.add("spring.datasource.username", DATABASE::getUsername);
        registry.add("spring.datasource.password", DATABASE::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
    }

    @BeforeEach
    void seed() {
        reseed();
    }

    @Test
    void shouldNeverKeepAnActiveRecordUnderADeletedCustomerWhenCreateRacesTheParentDelete() throws Exception {
        for (int iteration = 0; iteration < ITERATIONS; iteration++) {
            reseed();

            Outcome write = new Outcome();
            Outcome parentDelete = new Outcome();
            race(
                () -> write.record(() -> orderGatewayProvider.createWithRelationships(new CreateOrderCommand(CREATED_ORDER_ID, CREATED_ORDER_TOTAL, CREATED_ORDER_STATUS, SPARE_CUSTOMER_ID))),
                () -> parentDelete.record(() -> customerGatewayProvider.deleteById(SPARE_CUSTOMER_ID))
            );

            assertThat(write.succeeded() && parentDelete.conflicted() || write.notFound() && parentDelete.succeeded())
                .as("iteration %s: write=%s, parent delete=%s", iteration, write, parentDelete)
                .isTrue();
            assertNoActiveRecordUnderADeletedParent();
        }
    }

    @Test
    void shouldNeverRestoreARecordUnderADeletedCustomerWhenRestoreRacesTheParentDelete() throws Exception {
        for (int iteration = 0; iteration < ITERATIONS; iteration++) {
            reseed();
            orderGatewayProvider.deleteById(SEEDED_ORDER_ID);

            Outcome restore = new Outcome();
            Outcome parentDelete = new Outcome();
            race(
                () -> restore.record(() -> orderGatewayProvider.restoreById(SEEDED_ORDER_ID)),
                () -> parentDelete.record(() -> customerGatewayProvider.deleteById(ACTIVE_CUSTOMER_ID))
            );

            assertThat(restore.succeeded() && parentDelete.conflicted() || restore.conflicted() && parentDelete.succeeded())
                .as("iteration %s: restore=%s, parent delete=%s", iteration, restore, parentDelete)
                .isTrue();
            assertNoActiveRecordUnderADeletedParent();
        }
    }

    private void reseed() {
        JdbcTestUtils.deleteFromTables(jdbcTemplate, "orders", "customers");
        new ResourceDatabasePopulator(new ClassPathResource("OrderGatewayProviderTests.sql", OrderGatewayProviderTests.class)).execute(dataSource);
    }

    private void assertNoActiveRecordUnderADeletedParent() {
        assertThat(jdbcTemplate.queryForObject(
            "select count(*) from orders child join customers parent on child.customer_id = parent.id "
                + "where child.deletion_scope = 'ACTIVE' and parent.deletion_scope <> 'ACTIVE'",
            Long.class)).as("active orders rows under a deleted customers row").isZero();
    }

    /** Releases both actions together and waits for both to finish. */
    private static void race(Runnable first, Runnable second) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CyclicBarrier barrier = new CyclicBarrier(2);
        try {
            List<Future<?>> futures = List.of(
                executor.submit(() -> { await(barrier); first.run(); }),
                executor.submit(() -> { await(barrier); second.run(); })
            );
            for (Future<?> future : futures) {
                future.get(60, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private static void await(CyclicBarrier barrier) {
        try {
            barrier.await(30, TimeUnit.SECONDS);
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }

    /** What one competing call did: it returned, or it raised the named domain exception. */
    private static final class Outcome {
        private volatile Throwable failure;
        private volatile boolean returned;

        void record(Runnable action) {
            try {
                action.run();
                returned = true;
            } catch (RuntimeException exception) {
                failure = exception;
            }
        }

        boolean succeeded() {
            return returned;
        }

        boolean conflicted() {
            return failure instanceof ConflictException;
        }

        boolean notFound() {
            return failure instanceof NotFoundException;
        }

        @Override
        public String toString() {
            return returned ? "returned" : String.valueOf(failure);
        }
    }
}
