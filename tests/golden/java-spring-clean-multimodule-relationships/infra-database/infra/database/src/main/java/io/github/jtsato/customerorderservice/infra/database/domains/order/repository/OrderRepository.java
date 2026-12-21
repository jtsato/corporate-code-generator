package io.github.jtsato.customerorderservice.infra.database.domains.order.repository;

import com.querydsl.core.types.Predicate;
import io.github.jtsato.customerorderservice.infra.database.domains.order.entity.OrderEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.querydsl.ListQuerydslPredicateExecutor;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<OrderEntity, UUID>, ListQuerydslPredicateExecutor<OrderEntity> {

    @Override
    @EntityGraph(attributePaths = { "customer" })
    Optional<OrderEntity> findById(UUID id);

    @Override
    @EntityGraph(attributePaths = { "customer" })
    List<OrderEntity> findAll(Predicate predicate);

    @Override
    @EntityGraph(attributePaths = { "customer" })
    Page<OrderEntity> findAll(Predicate predicate, Pageable pageable);

    @Query("select e from OrderEntity e where e.id = :id")
    Optional<OrderEntity> findForWrite(@Param("id") UUID id);

    @Query("select count(child) > 0 from OrderEntity child where child.customer.id = :parentId and child.deletedAt is null and child.deletionScope = 'ACTIVE'")
    boolean existsActiveByCustomerId(@Param("parentId") UUID parentId);
}
