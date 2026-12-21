package io.github.jtsato.customerorderservice.infra.database.domains.customer.repository;

import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.querydsl.ListQuerydslPredicateExecutor;
import org.springframework.data.repository.query.Param;

public interface CustomerRepository extends JpaRepository<CustomerEntity, UUID>, ListQuerydslPredicateExecutor<CustomerEntity> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from CustomerEntity e where e.id = :id")
    Optional<CustomerEntity> findByIdForUpdate(@Param("id") UUID id);
}
