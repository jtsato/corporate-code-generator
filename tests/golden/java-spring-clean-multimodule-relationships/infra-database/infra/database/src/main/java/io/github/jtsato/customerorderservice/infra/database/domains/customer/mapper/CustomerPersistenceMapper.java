package io.github.jtsato.customerorderservice.infra.database.domains.customer.mapper;

import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;

public final class CustomerPersistenceMapper {
    private CustomerPersistenceMapper() {
    }

    public static CustomerEntity toEntity(Customer customer) {
        return new CustomerEntity(
            customer.getId(),
            customer.getName(),
            customer.getEmail()
        );
    }

    public static Customer toDomain(CustomerEntity customerEntity) {
        return new Customer(
            customerEntity.getId(),
            customerEntity.getName(),
            customerEntity.getEmail()
        );
    }

    public static CustomerTombstone toTombstone(CustomerEntity customerEntity) {
        return new CustomerTombstone(
            customerEntity.getId(),
            customerEntity.getName(),
            customerEntity.getEmail(),
            customerEntity.getDeletedAt()
        );
    }
}
