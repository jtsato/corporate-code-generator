package io.github.jtsato.customerorderservice.infra.database.domains.order;

import com.querydsl.core.types.dsl.BooleanExpression;
import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import io.github.jtsato.customerorderservice.infra.database.common.filter.QuerydslFilterMapper;
import io.github.jtsato.customerorderservice.infra.database.common.paging.SpringDataPageRequestMapper;
import io.github.jtsato.customerorderservice.infra.database.common.paging.SpringDataPageResultMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import io.github.jtsato.customerorderservice.infra.database.domains.order.entity.OrderEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.order.entity.QOrderEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.order.filter.OrderQuerydslFilterDefinition;
import io.github.jtsato.customerorderservice.infra.database.domains.order.mapper.OrderPersistenceMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

public class OrderGatewayProvider implements OrderGateway {
    private static final QOrderEntity ENTITY = QOrderEntity.orderEntity;
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;

    public OrderGatewayProvider(OrderRepository orderRepository, CustomerRepository customerRepository) {
        this.orderRepository = orderRepository;
        this.customerRepository = customerRepository;
    }

    @Override
    public List<Order> findAll() {
        return orderRepository.findAll(activePredicate())
            .stream()
            .map(OrderPersistenceMapper::toDomain)
            .toList();
    }

    @Override
    public Order findById(UUID id) {
        Objects.requireNonNull(id, "id");

        return orderRepository.findById(id)
            .filter(OrderEntity::isActive)
            .map(OrderPersistenceMapper::toDomain)
            .orElseThrow(() -> new NotFoundException(
                "order.not-found",
                "Order was not found."
        ));
    }

    @Override
    public OrderTombstone findDeletedById(UUID id) {
        Objects.requireNonNull(id, "id");

        return orderRepository.findById(id)
            .filter(entity -> !entity.isActive())
            .map(OrderPersistenceMapper::toTombstone)
            .orElseThrow(() -> new NotFoundException(
                "order.not-found",
                "Order was not found."
            ));
    }

    @Override
    @Transactional
    public Order create(Order order) {
        Objects.requireNonNull(order, "order");

        return createWithRelationships(new CreateOrderCommand(order.getId(), order.getTotal(), order.getStatus(), order.getCustomer().getId()));
    }

    @Override
    @Transactional
    public Order update(Order order) {
        Objects.requireNonNull(order, "order");

        return updateWithRelationships(new UpdateOrderCommand(order.getId(), order.getTotal(), order.getStatus(), order.getCustomer().getId()));
    }

    @Override
    @Transactional
    public Order createWithRelationships(CreateOrderCommand command) {
        Objects.requireNonNull(command, "command");

        UUID customerId = command.customerId();
        CustomerEntity customerParent = requireActive(lockCustomer(customerId));
        if (orderRepository.existsById(command.id())) {
            throw new ConflictException(
                "order.already-exists",
                "Order already exists."
            );
        }

        OrderEntity entity = new OrderEntity(command.id(), command.total(), command.status(), customerParent);
        if (hasActiveUniqueConflict(entity, null)) {
            throw new ConflictException(
                "order.already-exists",
                "Order already exists."
            );
        }

        return OrderPersistenceMapper.toDomain(orderRepository.save(entity));
    }

    @Override
    @Transactional
    public Order updateWithRelationships(UpdateOrderCommand command) {
        Objects.requireNonNull(command, "command");

        UUID customerId = command.customerId();
        CustomerEntity customerParent = requireActive(lockCustomer(customerId));
        orderRepository.findForWrite(command.id()).filter(OrderEntity::isActive).orElseThrow(() -> new NotFoundException("order.not-found", "Order was not found."));
        OrderEntity entity = new OrderEntity(command.id(), command.total(), command.status(), customerParent);
        if (hasActiveUniqueConflict(entity, command.id())) {
            throw new ConflictException(
                "order.already-exists",
                "Order already exists."
            );
        }

        return OrderPersistenceMapper.toDomain(orderRepository.save(entity));
    }

    @Override
    @Transactional
    public Order patchWithRelationships(PatchOrderCommand command) {
        Objects.requireNonNull(command, "command");

        OrderEntity current = orderRepository.findForWrite(command.id()).filter(OrderEntity::isActive).orElseThrow(() -> new NotFoundException("order.not-found", "Order was not found."));
        UUID customerId = command.customerIdProvided() ? command.customerId() : current.getCustomer().getId();
        CustomerEntity customerParent = requireActive(lockCustomer(customerId));
        OrderEntity entity = new OrderEntity(command.id(), command.totalProvided() ? command.total() : current.getTotal(), command.statusProvided() ? command.status() : current.getStatus(), customerParent);
        if (hasActiveUniqueConflict(entity, command.id())) {
            throw new ConflictException(
                "order.already-exists",
                "Order already exists."
            );
        }

        return OrderPersistenceMapper.toDomain(orderRepository.save(entity));
    }

    @Override
    public void deleteById(UUID id) {
        Objects.requireNonNull(id, "id");

        OrderEntity entity = orderRepository.findById(id)
            .filter(OrderEntity::isActive)
            .orElseThrow(() -> new NotFoundException(
                "order.not-found",
                "Order was not found."
            ));
        entity.markDeleted(id.toString());
        orderRepository.save(entity);
    }

    @Override
    public List<Order> findByFilter(FilterExpression filterExpression) {
        Objects.requireNonNull(filterExpression, "filterExpression");

        BooleanExpression predicate = activePredicate();
        predicate = QuerydslFilterMapper.toPredicate(
            filterExpression,
            OrderQuerydslFilterDefinition.create()
        ).map(predicate::and).orElse(predicate);

        return orderRepository.findAll(predicate)
            .stream()
            .map(OrderPersistenceMapper::toDomain)
            .toList();
    }

    @Override
    public PageResult<Order> findPage(PageRequest pageRequest) {
        Objects.requireNonNull(pageRequest, "pageRequest");

        Pageable pageable = SpringDataPageRequestMapper.toPageable(
            pageRequest,
            Map.ofEntries(
                Map.entry("id", "id"),
                Map.entry("total", "total"),
                Map.entry("status", "status"),
                Map.entry("customerId", "customer.id")
            ),
            "id"
        );

        Page<OrderEntity> page = orderRepository.findAll(activePredicate(), pageable);

        return SpringDataPageResultMapper.toPageResult(
            page,
            OrderPersistenceMapper::toDomain
        );
    }

    @Override
    public PageResult<Order> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
        Objects.requireNonNull(filterExpression, "filterExpression");
        Objects.requireNonNull(pageRequest, "pageRequest");

        BooleanExpression predicate = activePredicate();
        predicate = QuerydslFilterMapper.toPredicate(
            filterExpression,
            OrderQuerydslFilterDefinition.create()
        ).map(predicate::and).orElse(predicate);
        Pageable pageable = SpringDataPageRequestMapper.toPageable(
            pageRequest,
            Map.ofEntries(
                Map.entry("id", "id"),
                Map.entry("total", "total"),
                Map.entry("status", "status"),
                Map.entry("customerId", "customer.id")
            ),
            "id"
        );
        Page<OrderEntity> page = orderRepository.findAll(predicate, pageable);

        return SpringDataPageResultMapper.toPageResult(
            page,
            OrderPersistenceMapper::toDomain
        );
    }

    @Override
    public PageResult<OrderTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
        Objects.requireNonNull(filterExpression, "filterExpression");
        Objects.requireNonNull(pageRequest, "pageRequest");

        BooleanExpression predicate = deletedPredicate();
        predicate = QuerydslFilterMapper.toPredicate(
            filterExpression,
            OrderQuerydslFilterDefinition.create()
        ).map(predicate::and).orElse(predicate);
        Pageable pageable = SpringDataPageRequestMapper.toPageable(
            pageRequest,
            Map.ofEntries(
                Map.entry("id", "id"),
                Map.entry("total", "total"),
                Map.entry("status", "status"),
                Map.entry("customerId", "customer.id")
            ),
            "id"
        );
        Page<OrderEntity> page = orderRepository.findAll(predicate, pageable);

        return SpringDataPageResultMapper.toPageResult(
            page,
            OrderPersistenceMapper::toTombstone
        );
    }

    @Override
    @Transactional
    public void restoreById(UUID id) {
        Objects.requireNonNull(id, "id");

        OrderEntity entity = orderRepository.findForWrite(id)
            .orElseThrow(() -> new NotFoundException(
                "order.not-found",
                "Order was not found."
            ));
        if (entity.isActive()) {
            throw new ConflictException(
                "order.already-exists",
                "Order already exists."
            );
        }

        UUID customerId = entity.getCustomer().getId();
        CustomerEntity customerParent = lockCustomer(customerId);
        if (!customerParent.isActive()) { throw new ConflictException("order.customer-deleted", "Order cannot be restored because its customer is deleted."); }
        if (hasActiveUniqueConflict(entity, id)) {
            throw new ConflictException(
                "order.already-exists",
                "Order already exists."
            );
        }
        entity.restore();
        orderRepository.save(entity);
    }

    private BooleanExpression activePredicate() {
        return ENTITY.deletedAt.isNull().and(ENTITY.deletionScope.eq(OrderEntity.ACTIVE_SCOPE));
    }

    private BooleanExpression deletedPredicate() {
        return ENTITY.deletedAt.isNotNull().and(ENTITY.deletionScope.ne(OrderEntity.ACTIVE_SCOPE));
    }

    private boolean hasActiveUniqueConflict(OrderEntity order, UUID ignoredIdentifier) {
        return false;
    }

    private CustomerEntity lockCustomer(UUID id) {
        return customerRepository.findByIdForUpdate(id).orElseThrow(() -> new NotFoundException("customer.not-found", "Customer was not found."));
    }

    private static CustomerEntity requireActive(CustomerEntity entity) {
        if (!entity.isActive()) {
            throw new NotFoundException("customer.not-found", "Customer was not found.");
        }
        return entity;
    }
}
