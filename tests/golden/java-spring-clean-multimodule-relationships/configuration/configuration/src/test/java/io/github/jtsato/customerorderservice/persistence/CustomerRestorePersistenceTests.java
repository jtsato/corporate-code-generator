package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.exception.ConflictException;
import io.github.jtsato.customerorderservice.core.common.exception.NotFoundException;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerUseCase;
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
class CustomerRestorePersistenceTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    @Autowired
    private DeleteCustomerUseCase deleteCustomerUseCase;

    @Autowired
    private RestoreCustomerUseCase restoreCustomerUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldRestoreDeletedWallet() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        deleteCustomerUseCase.execute(new DeleteCustomerCommand(CUSTOMER_ID));

        restoreCustomerUseCase.execute(new RestoreCustomerCommand(CUSTOMER_ID));

        assertThat(customerRepository.findById(CUSTOMER_ID)).hasValueSatisfying(entity -> assertThat(entity.isActive()).isTrue());
    }

    @Test
    void shouldRejectRestoreOfAnActiveWallet() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        assertThat(org.junit.jupiter.api.Assertions.assertThrows(ConflictException.class, () ->
            restoreCustomerUseCase.execute(new RestoreCustomerCommand(CUSTOMER_ID))
        ).getMessageKey()).isEqualTo("customer.already-exists");
    }



    @Test
    void shouldRejectRestoreOfAMissingWallet() {
        org.junit.jupiter.api.Assertions.assertThrows(NotFoundException.class, () ->
            restoreCustomerUseCase.execute(new RestoreCustomerCommand(UUID.fromString("11111111-1111-1111-1111-111111111112")))
        );
    }
}
