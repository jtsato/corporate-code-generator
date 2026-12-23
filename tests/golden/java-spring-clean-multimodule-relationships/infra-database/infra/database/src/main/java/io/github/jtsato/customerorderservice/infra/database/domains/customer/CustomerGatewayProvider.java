package io.github.jtsato.customerorderservice.infra.database.domains.customer;

import com.querydsl.core.types.dsl.BooleanExpression;
import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.infra.database.common.filter.QuerydslFilterMapper;
import io.github.jtsato.customerorderservice.infra.database.common.paging.SpringDataPageRequestMapper;
import io.github.jtsato.customerorderservice.infra.database.common.paging.SpringDataPageResultMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.QCustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.filter.CustomerQuerydslFilterDefinition;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.mapper.CustomerPersistenceMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

public class CustomerGatewayProvider implements CustomerGateway {
    private static final QCustomerEntity ENTITY = QCustomerEntity.customerEntity;
    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;

    public CustomerGatewayProvider(CustomerRepository customerRepository, OrderRepository orderRepository) {
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
    }

    @Override
    public List<Customer> findAll() {
        return customerRepository.findAll(activePredicate())
            .stream()
            .map(CustomerPersistenceMapper::toDomain)
            .toList();
    }

    @Override
    public Customer findById(UUID id) {
        Objects.requireNonNull(id, "id");

        return customerRepository.findById(id)
            .filter(CustomerEntity::isActive)
            .map(CustomerPersistenceMapper::toDomain)
            .orElseThrow(() -> new NotFoundException(
                "customer.not-found",
                "Customer was not found."
        ));
    }

    @Override
    public CustomerTombstone findDeletedById(UUID id) {
        Objects.requireNonNull(id, "id");

        return customerRepository.findById(id)
            .filter(entity -> !entity.isActive())
            .map(CustomerPersistenceMapper::toTombstone)
            .orElseThrow(() -> new NotFoundException(
                "customer.not-found",
                "Customer was not found."
            ));
    }

    @Override
    public Customer create(Customer customer) {
        Objects.requireNonNull(customer, "customer");

        if (customerRepository.existsById(customer.getId()) || hasActiveUniqueConflict(customer, null)) {
            throw new ConflictException(
                "customer.already-exists",
                "Customer already exists."
            );
        }

        CustomerEntity entity = CustomerPersistenceMapper.toEntity(customer);
        CustomerEntity saved = customerRepository.save(entity);

        return CustomerPersistenceMapper.toDomain(saved);
    }

    @Override
    public Customer update(Customer customer) {
        Objects.requireNonNull(customer, "customer");

        customerRepository.findById(customer.getId())
            .filter(CustomerEntity::isActive)
            .orElseThrow(() -> new NotFoundException(
                "customer.not-found",
                "Customer was not found."
            ));

        if (hasActiveUniqueConflict(customer, customer.getId())) {
            throw new ConflictException(
                "customer.already-exists",
                "Customer already exists."
            );
        }

        CustomerEntity entity = CustomerPersistenceMapper.toEntity(customer);
        CustomerEntity saved = customerRepository.save(entity);

        return CustomerPersistenceMapper.toDomain(saved);
    }

    @Override
    @Transactional
    public void deleteById(UUID id) {
        Objects.requireNonNull(id, "id");

        CustomerEntity entity = customerRepository.findByIdForUpdate(id)
            .filter(CustomerEntity::isActive)
            .orElseThrow(() -> new NotFoundException(
                "customer.not-found",
                "Customer was not found."
            ));
        if (orderRepository.existsActiveByCustomerId(id)) {
            throw new ConflictException(
                "customer.has-orders",
                "Customer has active orders."
            );
        }
        entity.markDeleted(id.toString());
        customerRepository.save(entity);
    }

    @Override
    public List<Customer> findByFilter(FilterExpression filterExpression) {
        Objects.requireNonNull(filterExpression, "filterExpression");

        BooleanExpression predicate = activePredicate();
        predicate = QuerydslFilterMapper.toPredicate(
            filterExpression,
            CustomerQuerydslFilterDefinition.create()
        ).map(predicate::and).orElse(predicate);

        return customerRepository.findAll(predicate)
            .stream()
            .map(CustomerPersistenceMapper::toDomain)
            .toList();
    }

    @Override
    public PageResult<Customer> findPage(PageRequest pageRequest) {
        Objects.requireNonNull(pageRequest, "pageRequest");

        Pageable pageable = SpringDataPageRequestMapper.toPageable(
            pageRequest,
            Map.ofEntries(
                Map.entry("id", "id"),
                Map.entry("name", "name"),
                Map.entry("email", "email")
            ),
            "id"
        );

        Page<CustomerEntity> page = customerRepository.findAll(activePredicate(), pageable);

        return SpringDataPageResultMapper.toPageResult(
            page,
            CustomerPersistenceMapper::toDomain
        );
    }

    @Override
    public PageResult<Customer> findByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
        Objects.requireNonNull(filterExpression, "filterExpression");
        Objects.requireNonNull(pageRequest, "pageRequest");

        BooleanExpression predicate = activePredicate();
        predicate = QuerydslFilterMapper.toPredicate(
            filterExpression,
            CustomerQuerydslFilterDefinition.create()
        ).map(predicate::and).orElse(predicate);
        Pageable pageable = SpringDataPageRequestMapper.toPageable(
            pageRequest,
            Map.ofEntries(
                Map.entry("id", "id"),
                Map.entry("name", "name"),
                Map.entry("email", "email")
            ),
            "id"
        );
        Page<CustomerEntity> page = customerRepository.findAll(predicate, pageable);

        return SpringDataPageResultMapper.toPageResult(
            page,
            CustomerPersistenceMapper::toDomain
        );
    }

    @Override
    public PageResult<CustomerTombstone> findDeletedByFilterPage(FilterExpression filterExpression, PageRequest pageRequest) {
        Objects.requireNonNull(filterExpression, "filterExpression");
        Objects.requireNonNull(pageRequest, "pageRequest");

        BooleanExpression predicate = deletedPredicate();
        predicate = QuerydslFilterMapper.toPredicate(
            filterExpression,
            CustomerQuerydslFilterDefinition.create()
        ).map(predicate::and).orElse(predicate);
        Pageable pageable = SpringDataPageRequestMapper.toPageable(
            pageRequest,
            Map.ofEntries(
                Map.entry("id", "id"),
                Map.entry("name", "name"),
                Map.entry("email", "email")
            ),
            "id"
        );
        Page<CustomerEntity> page = customerRepository.findAll(predicate, pageable);

        return SpringDataPageResultMapper.toPageResult(
            page,
            CustomerPersistenceMapper::toTombstone
        );
    }

    @Override
    @Transactional
    public void restoreById(UUID id) {
        Objects.requireNonNull(id, "id");

        CustomerEntity entity = customerRepository.findById(id)
            .orElseThrow(() -> new NotFoundException(
                "customer.not-found",
                "Customer was not found."
            ));
        if (entity.isActive()) {
            throw new ConflictException(
                "customer.already-exists",
                "Customer already exists."
            );
        }

        Customer domain = CustomerPersistenceMapper.toDomain(entity);
        if (hasActiveUniqueConflict(domain, id)) {
            throw new ConflictException(
                "customer.already-exists",
                "Customer already exists."
            );
        }
        entity.restore();
        customerRepository.save(entity);
    }

    private BooleanExpression activePredicate() {
        return ENTITY.deletedAt.isNull().and(ENTITY.deletionScope.eq(CustomerEntity.ACTIVE_SCOPE));
    }

    private BooleanExpression deletedPredicate() {
        return ENTITY.deletedAt.isNotNull().and(ENTITY.deletionScope.ne(CustomerEntity.ACTIVE_SCOPE));
    }

    private boolean hasActiveUniqueConflict(Customer customer, UUID ignoredIdentifier) {
        return false;
    }
}
