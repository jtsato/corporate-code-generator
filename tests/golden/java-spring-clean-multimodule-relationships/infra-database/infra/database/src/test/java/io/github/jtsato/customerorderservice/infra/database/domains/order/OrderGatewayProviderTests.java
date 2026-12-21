package io.github.jtsato.customerorderservice.infra.database.domains.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterCondition;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroup;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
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
import org.springframework.context.annotation.Import;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

/**
 * Persistence slice test for the relationships of {@link OrderGatewayProvider}.
 *
 * <p>Runs against an embedded database seeded through SQL with an active, a spare and a deleted
 * row for every parent, and one Order that points at the active parents. Each test method
 * runs in its own rolled-back transaction.</p>
 */
@DataJpaTest
@Import({ OrderGatewayProvider.class, CustomerGatewayProvider.class })
@Sql("OrderGatewayProviderTests.sql")
class OrderGatewayProviderTests {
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

    @Test
    void shouldFindSeededRecordWithItsParents() {
        Order order = orderGatewayProvider.findById(SEEDED_ORDER_ID);

        assertThat(order.getCustomer().getId()).isEqualTo(ACTIVE_CUSTOMER_ID);
    }

    @Test
    void shouldCreateRecordWithExistingParents() {
        Order created = orderGatewayProvider.createWithRelationships(new CreateOrderCommand(CREATED_ORDER_ID, CREATED_ORDER_TOTAL, CREATED_ORDER_STATUS, ACTIVE_CUSTOMER_ID));

        assertThat(created.getCustomer().getId()).isEqualTo(ACTIVE_CUSTOMER_ID);
        assertThat(orderRepository.count()).isEqualTo(2L);
    }

    @Test
    void shouldRejectCreateWhenParentCustomerIsMissing() {
        assertThatThrownBy(() -> orderGatewayProvider.createWithRelationships(new CreateOrderCommand(CREATED_ORDER_ID, CREATED_ORDER_TOTAL, CREATED_ORDER_STATUS, UNKNOWN_CUSTOMER_ID)))
            .isInstanceOf(NotFoundException.class);
        assertThat(orderRepository.count()).isEqualTo(1L);
    }

    @Test
    void shouldRejectCreateWhenParentCustomerIsDeleted() {
        assertThatThrownBy(() -> orderGatewayProvider.createWithRelationships(new CreateOrderCommand(CREATED_ORDER_ID, CREATED_ORDER_TOTAL, CREATED_ORDER_STATUS, DELETED_CUSTOMER_ID)))
            .isInstanceOf(NotFoundException.class);
        assertThat(orderRepository.count()).isEqualTo(1L);
    }

    @Test
    void shouldChangeParentCustomerWhenPatchProvidesIt() {
        Order patched = orderGatewayProvider.patchWithRelationships(new PatchOrderCommand(SEEDED_ORDER_ID, null, false, null, false, SPARE_CUSTOMER_ID, true));

        assertThat(patched.getCustomer().getId()).isEqualTo(SPARE_CUSTOMER_ID);
    }

    @Test
    void shouldRejectRestoreWhenParentCustomerIsDeleted() {
        orderGatewayProvider.deleteById(SEEDED_ORDER_ID);
        customerGatewayProvider.deleteById(ACTIVE_CUSTOMER_ID);

        assertThatThrownBy(() -> orderGatewayProvider.restoreById(SEEDED_ORDER_ID))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void shouldRejectDeletingParentCustomerWhileItHasActiveRecords() {
        assertThatThrownBy(() -> customerGatewayProvider.deleteById(ACTIVE_CUSTOMER_ID))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void shouldDeleteParentCustomerOnceItsRecordsAreDeleted() {
        orderGatewayProvider.deleteById(SEEDED_ORDER_ID);
        customerGatewayProvider.deleteById(ACTIVE_CUSTOMER_ID);

        assertThatThrownBy(() -> customerGatewayProvider.findById(ACTIVE_CUSTOMER_ID))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void shouldPageRecordsByParentCustomer() {
        PageResult<Order> matching = orderGatewayProvider.findByFilterPage(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("customerId", FilterOperator.EQUALS, String.valueOf(ACTIVE_CUSTOMER_ID))))),
            PageRequest.of(0, 20, List.of())
        );
        PageResult<Order> other = orderGatewayProvider.findByFilterPage(
            FilterExpression.of(FilterGroup.and(List.of(FilterCondition.of("customerId", FilterOperator.EQUALS, String.valueOf(SPARE_CUSTOMER_ID))))),
            PageRequest.of(0, 20, List.of())
        );

        assertThat(matching.items()).hasSize(1);
        assertThat(other.items()).isEmpty();
    }

    @Test
    void shouldUpdateParents() {
        Order updated = orderGatewayProvider.updateWithRelationships(new UpdateOrderCommand(SEEDED_ORDER_ID, UPDATED_ORDER_TOTAL, UPDATED_ORDER_STATUS, SPARE_CUSTOMER_ID));

        assertThat(updated.getCustomer().getId()).isEqualTo(SPARE_CUSTOMER_ID);
    }

    @Test
    void shouldKeepParentsWhenPatchOmitsThem() {
        Order patched = orderGatewayProvider.patchWithRelationships(new PatchOrderCommand(SEEDED_ORDER_ID, UPDATED_ORDER_TOTAL, true, null, false, null, false));

        assertThat(patched.getTotal()).isEqualTo(UPDATED_ORDER_TOTAL);
        assertThat(patched.getCustomer().getId()).isEqualTo(ACTIVE_CUSTOMER_ID);
    }

    @Test
    void shouldFailToFindUnknownIdentifier() {
        assertThatThrownBy(() -> orderGatewayProvider.findById(CREATED_ORDER_ID))
            .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> orderGatewayProvider.findDeletedById(CREATED_ORDER_ID))
            .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> orderGatewayProvider.deleteById(CREATED_ORDER_ID))
            .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> orderGatewayProvider.restoreById(CREATED_ORDER_ID))
            .isInstanceOf(NotFoundException.class);
    }

    @Test
    void shouldRejectCreatingAnExistingIdentifierThroughThePlainGatewayMethod() {
        Order existing = orderGatewayProvider.findById(SEEDED_ORDER_ID);

        assertThatThrownBy(() -> orderGatewayProvider.create(existing))
            .isInstanceOf(ConflictException.class);
    }

    @Test
    void shouldUpdateThroughThePlainGatewayMethod() {
        Order existing = orderGatewayProvider.findById(SEEDED_ORDER_ID);

        assertThat(orderGatewayProvider.update(existing)).isNotNull();
    }

    @Test
    void shouldReturnOnlyActiveRecordsFromTheListQueries() {
        assertThat(orderGatewayProvider.findAll()).hasSize(1);
        assertThat(orderGatewayProvider.findByFilter(FilterExpression.empty())).hasSize(1);
        PageResult<Order> page = orderGatewayProvider.findPage(PageRequest.of(0, 20, List.of()));
        assertThat(page.items()).hasSize(1);
        assertThat(page.totalItems()).isEqualTo(1L);

        orderGatewayProvider.deleteById(SEEDED_ORDER_ID);

        assertThat(orderGatewayProvider.findAll()).isEmpty();
        assertThat(orderGatewayProvider.findByFilter(FilterExpression.empty())).isEmpty();
        assertThat(orderGatewayProvider.findPage(PageRequest.of(0, 20, List.of())).items()).isEmpty();
    }

    @Test
    void shouldExposeSoftDeletedRecordsAsTombstones() {
        orderGatewayProvider.deleteById(SEEDED_ORDER_ID);

        assertThat(orderGatewayProvider.findDeletedById(SEEDED_ORDER_ID)).isNotNull();
        assertThat(orderGatewayProvider.findDeletedByFilterPage(FilterExpression.empty(), PageRequest.of(0, 20, List.of())).items()).hasSize(1);
    }

    @Test
    void shouldRestoreSoftDeletedRecordWhileParentsAreActive() {
        orderGatewayProvider.deleteById(SEEDED_ORDER_ID);
        orderGatewayProvider.restoreById(SEEDED_ORDER_ID);

        assertThat(orderGatewayProvider.findById(SEEDED_ORDER_ID)).isNotNull();
    }
}
