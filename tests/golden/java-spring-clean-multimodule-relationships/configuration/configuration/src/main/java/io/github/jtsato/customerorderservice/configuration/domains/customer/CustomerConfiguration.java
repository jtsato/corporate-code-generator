package io.github.jtsato.customerorderservice.configuration.domains.customer;

import io.github.jtsato.customerorderservice.core.domains.customer.gateway.CustomerGateway;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterPageUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersPageUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomerByIdUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomersByFilterPageUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerUseCaseInteractor;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.CustomerGatewayProvider;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CustomerConfiguration {
    @Bean
    public CustomerGateway customerGateway(CustomerRepository customerRepository, OrderRepository orderRepository) {
        return new CustomerGatewayProvider(customerRepository, orderRepository);
    }

    @Bean
    public FindCustomersUseCase findCustomersUseCase(CustomerGateway customerGateway) {
        return new FindCustomersUseCaseInteractor(customerGateway);
    }

    @Bean
    public FindCustomerByIdUseCase findCustomerByIdUseCase(CustomerGateway customerGateway) {
        return new FindCustomerByIdUseCaseInteractor(customerGateway);
    }

    @Bean
    public FindCustomersByFilterUseCase findCustomersByFilterUseCase(CustomerGateway customerGateway) {
        return new FindCustomersByFilterUseCaseInteractor(customerGateway);
    }

    @Bean
    public FindCustomersPageUseCase findCustomersPageUseCase(CustomerGateway customerGateway) {
        return new FindCustomersPageUseCaseInteractor(customerGateway);
    }

    @Bean
    public FindCustomersByFilterPageUseCase findCustomersByFilterPageUseCase(CustomerGateway customerGateway) {
        return new FindCustomersByFilterPageUseCaseInteractor(customerGateway);
    }

    @Bean
    public CreateCustomerUseCase createCustomerUseCase(CustomerGateway customerGateway) {
        return new CreateCustomerUseCaseInteractor(customerGateway);
    }

    @Bean
    public UpdateCustomerUseCase updateCustomerUseCase(CustomerGateway customerGateway) {
        return new UpdateCustomerUseCaseInteractor(customerGateway);
    }

    @Bean
    public PatchCustomerUseCase patchCustomerUseCase(CustomerGateway customerGateway) {
        return new PatchCustomerUseCaseInteractor(customerGateway);
    }

    @Bean
    public DeleteCustomerUseCase deleteCustomerUseCase(CustomerGateway customerGateway) {
        return new DeleteCustomerUseCaseInteractor(customerGateway);
    }

    @Bean
    public FindDeletedCustomerByIdUseCase findDeletedCustomerByIdUseCase(CustomerGateway customerGateway) {
        return new FindDeletedCustomerByIdUseCaseInteractor(customerGateway);
    }

    @Bean
    public FindDeletedCustomersByFilterPageUseCase findDeletedCustomersByFilterPageUseCase(CustomerGateway customerGateway) {
        return new FindDeletedCustomersByFilterPageUseCaseInteractor(customerGateway);
    }

    @Bean
    public RestoreCustomerUseCase restoreCustomerUseCase(CustomerGateway customerGateway) {
        return new RestoreCustomerUseCaseInteractor(customerGateway);
    }
}
