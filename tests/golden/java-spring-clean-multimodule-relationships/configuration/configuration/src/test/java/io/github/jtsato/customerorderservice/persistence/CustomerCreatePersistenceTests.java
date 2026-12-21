package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerUseCase;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class CustomerCreatePersistenceTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample-2";
    private static final String CUSTOMER_EMAIL = "sample-3";
    @Autowired
    private CreateCustomerUseCase createCustomerUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldCreateAndPersistCustomer() {
        var result = createCustomerUseCase.execute(new CreateCustomerCommand(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        assertThat(result.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(result.getName()).isEqualTo(CUSTOMER_NAME);
        assertThat(result.getEmail()).isEqualTo(CUSTOMER_EMAIL);

        var persisted = customerRepository.findById(CUSTOMER_ID).orElseThrow();
        assertThat(persisted.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(persisted.getName()).isEqualTo(CUSTOMER_NAME);
        assertThat(persisted.getEmail()).isEqualTo(CUSTOMER_EMAIL);
    }

    @Test
    void shouldRejectDuplicateCustomerWithoutOverwritingOriginal() {
        createCustomerUseCase.execute(new CreateCustomerCommand(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        var exception = org.junit.jupiter.api.Assertions.assertThrows(ConflictException.class, () -> createCustomerUseCase.execute(new CreateCustomerCommand(
            CUSTOMER_ID,
            "sample-3",
            "sample-4"
        )));

        assertThat(exception.getMessageKey()).isEqualTo("customer.already-exists");
        assertThat(exception.getDefaultMessage()).isEqualTo("Customer already exists.");

        var persisted = customerRepository.findById(CUSTOMER_ID).orElseThrow();
        assertThat(persisted.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(persisted.getName()).isEqualTo(CUSTOMER_NAME);
        assertThat(persisted.getEmail()).isEqualTo(CUSTOMER_EMAIL);
        assertThat(customerRepository.count()).isEqualTo(1);
    }
}
