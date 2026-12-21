package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCase;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class CustomerDeletePersistenceTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    @Autowired
    private DeleteCustomerUseCase deleteCustomerUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldDeleteExistingCustomer() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        deleteCustomerUseCase.execute(new DeleteCustomerCommand(CUSTOMER_ID));

        assertThat(customerRepository.findById(CUSTOMER_ID))
            .hasValueSatisfying(entity -> assertThat(entity.isActive()).isFalse());
    }

    @Test
    void shouldRejectMissingCustomer() {
        var exception = org.junit.jupiter.api.Assertions.assertThrows(NotFoundException.class, () ->
            deleteCustomerUseCase.execute(new DeleteCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111112")))
        );

        assertThat(exception.getMessageKey()).isEqualTo("customer.not-found");
        assertThat(exception.getDefaultMessage()).isEqualTo("Customer was not found.");
        assertThat(customerRepository.findById(UUID.fromString("11111111-1111-1111-1111-111111111112"))).isEmpty();
    }

    @Test
    void shouldRejectRepeatedCustomerDeletion() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        deleteCustomerUseCase.execute(new DeleteCustomerCommand(CUSTOMER_ID));

        var exception = org.junit.jupiter.api.Assertions.assertThrows(NotFoundException.class, () ->
            deleteCustomerUseCase.execute(new DeleteCustomerCommand(CUSTOMER_ID))
        );

        assertThat(exception.getMessageKey()).isEqualTo("customer.not-found");
        assertThat(exception.getDefaultMessage()).isEqualTo("Customer was not found.");
        assertThat(customerRepository.findById(CUSTOMER_ID))
            .hasValueSatisfying(entity -> assertThat(entity.isActive()).isFalse());
    }
}
