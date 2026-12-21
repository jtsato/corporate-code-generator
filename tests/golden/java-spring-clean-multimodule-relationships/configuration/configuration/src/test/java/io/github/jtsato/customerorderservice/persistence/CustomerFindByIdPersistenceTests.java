package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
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
class CustomerFindByIdPersistenceTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample-2";
    private static final String CUSTOMER_EMAIL = "sample-3";

    @Autowired
    private FindCustomerByIdUseCase findCustomerByIdUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldFindPersistedCustomerByIdentifier() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        Customer result = findCustomerByIdUseCase.execute(CUSTOMER_ID);

        assertThat(result.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(result.getName()).isEqualTo(CUSTOMER_NAME);
        assertThat(result.getEmail()).isEqualTo(CUSTOMER_EMAIL);
    }

    @Test
    void shouldRejectUnknownIdentifier() {
        assertThatThrownBy(() -> findCustomerByIdUseCase.execute(UUID.fromString("11111111-1111-1111-1111-111111111112")))
            .isInstanceOf(NotFoundException.class);
    }
}
