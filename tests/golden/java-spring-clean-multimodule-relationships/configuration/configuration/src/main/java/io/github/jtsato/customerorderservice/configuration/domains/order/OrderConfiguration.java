package io.github.jtsato.customerorderservice.configuration.domains.order;

import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrderByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrderByIdUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrdersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrdersByFilterPageUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrderByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrderByIdUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByCustomerUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterPageUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersPageUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderUseCaseInteractor;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderUseCaseInteractor;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import io.github.jtsato.customerorderservice.infra.database.domains.order.OrderGatewayProvider;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OrderConfiguration {
    @Bean
    public OrderGateway orderGateway(OrderRepository orderRepository, CustomerRepository customerRepository) {
        return new OrderGatewayProvider(orderRepository, customerRepository);
    }

    @Bean
    public FindOrdersUseCase findOrdersUseCase(OrderGateway orderGateway) {
        return new FindOrdersUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindOrderByIdUseCase findOrderByIdUseCase(OrderGateway orderGateway) {
        return new FindOrderByIdUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindOrdersByFilterUseCase findOrdersByFilterUseCase(OrderGateway orderGateway) {
        return new FindOrdersByFilterUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindOrdersPageUseCase findOrdersPageUseCase(OrderGateway orderGateway) {
        return new FindOrdersPageUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindOrdersByFilterPageUseCase findOrdersByFilterPageUseCase(OrderGateway orderGateway) {
        return new FindOrdersByFilterPageUseCaseInteractor(orderGateway);
    }

    @Bean
    public CreateOrderUseCase createOrderUseCase(OrderGateway orderGateway) {
        return new CreateOrderUseCaseInteractor(orderGateway);
    }

    @Bean
    public UpdateOrderUseCase updateOrderUseCase(OrderGateway orderGateway) {
        return new UpdateOrderUseCaseInteractor(orderGateway);
    }

    @Bean
    public PatchOrderUseCase patchOrderUseCase(OrderGateway orderGateway) {
        return new PatchOrderUseCaseInteractor(orderGateway);
    }

    @Bean
    public DeleteOrderUseCase deleteOrderUseCase(OrderGateway orderGateway) {
        return new DeleteOrderUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindDeletedOrderByIdUseCase findDeletedOrderByIdUseCase(OrderGateway orderGateway) {
        return new FindDeletedOrderByIdUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindDeletedOrdersByFilterPageUseCase findDeletedOrdersByFilterPageUseCase(OrderGateway orderGateway) {
        return new FindDeletedOrdersByFilterPageUseCaseInteractor(orderGateway);
    }

    @Bean
    public RestoreOrderUseCase restoreOrderUseCase(OrderGateway orderGateway) {
        return new RestoreOrderUseCaseInteractor(orderGateway);
    }

    @Bean
    public FindOrdersByCustomerUseCase findOrdersByCustomerUseCase(FindCustomerByIdUseCase findCustomerByIdUseCase, FindOrdersByFilterPageUseCase findOrdersByFilterPageUseCase) {
        return new FindOrdersByCustomerUseCaseInteractor(findCustomerByIdUseCase, findOrdersByFilterPageUseCase);
    }
}
