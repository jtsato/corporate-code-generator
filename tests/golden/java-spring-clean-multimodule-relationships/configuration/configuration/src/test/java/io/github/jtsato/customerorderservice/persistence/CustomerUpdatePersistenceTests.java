package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerUseCase;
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
class CustomerUpdatePersistenceTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample-2";
    private static final String CUSTOMER_EMAIL = "sample-3";
    private static final String CUSTOMER_UPDATED_NAME = "sample-3";
    private static final String CUSTOMER_UPDATED_EMAIL = "sample-4";
    private static final UUID CUSTOMER_MISSING_ID = UUID.fromString("11111111-1111-1111-1111-111111111112");
    @Autowired
    private UpdateCustomerUseCase updateCustomerUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldUpdateAndPersistCustomer() {
        customerRepository.save(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        var result = updateCustomerUseCase.execute(new UpdateCustomerCommand(
            CUSTOMER_ID,
            CUSTOMER_UPDATED_NAME,
            CUSTOMER_UPDATED_EMAIL
        ));

        assertThat(result.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(result.getName()).isEqualTo(CUSTOMER_UPDATED_NAME);
        assertThat(result.getEmail()).isEqualTo(CUSTOMER_UPDATED_EMAIL);

        var persisted = customerRepository.findById(CUSTOMER_ID).orElseThrow();
        assertThat(persisted.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(persisted.getName()).isEqualTo(CUSTOMER_UPDATED_NAME);
        assertThat(persisted.getEmail()).isEqualTo(CUSTOMER_UPDATED_EMAIL);
    }

    @Test
    void shouldRejectMissingCustomerWithoutCreatingNewRecord() {
        var exception = org.junit.jupiter.api.Assertions.assertThrows(NotFoundException.class, () -> updateCustomerUseCase.execute(new UpdateCustomerCommand(
            CUSTOMER_MISSING_ID,
            CUSTOMER_UPDATED_NAME,
            CUSTOMER_UPDATED_EMAIL
        )));

        assertThat(exception.getMessageKey()).isEqualTo("customer.not-found");
        assertThat(exception.getDefaultMessage()).isEqualTo("Customer was not found.");

        assertThat(customerRepository.findById(CUSTOMER_MISSING_ID)).isEmpty();
    }
}
