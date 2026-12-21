package io.github.jtsato.customerorderservice.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class CustomerDeletedQueryPersistenceTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    @Autowired
    private DeleteCustomerUseCase deleteCustomerUseCase;

    @Autowired
    private FindDeletedCustomerByIdUseCase findDeletedCustomerByIdUseCase;

    @Autowired
    private FindDeletedCustomersByFilterPageUseCase findDeletedCustomersByFilterPageUseCase;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldQueryDeletedWalletsOnly() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        deleteCustomerUseCase.execute(new DeleteCustomerCommand(CUSTOMER_ID));

        var tombstone = findDeletedCustomerByIdUseCase.execute(CUSTOMER_ID);
        assertThat(tombstone.getDeletedAt()).isNotNull();
        assertThat(findDeletedCustomersByFilterPageUseCase.execute(FilterExpression.empty(), PageRequest.of(0, 20, List.of())).items())
            .extracting(CustomerTombstone::getId)
            .containsExactly(CUSTOMER_ID);
    }

    @Test
    void shouldHideDeletedWalletFromTheNormalPhysicalLookupContract() {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        deleteCustomerUseCase.execute(new DeleteCustomerCommand(CUSTOMER_ID));

        assertThat(customerRepository.findById(CUSTOMER_ID)).hasValueSatisfying(entity -> assertThat(entity.isActive()).isFalse());
    }
}
