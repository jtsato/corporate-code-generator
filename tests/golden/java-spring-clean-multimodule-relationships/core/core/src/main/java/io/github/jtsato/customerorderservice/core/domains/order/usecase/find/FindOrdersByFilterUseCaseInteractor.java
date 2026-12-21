package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.List;

public final class FindOrdersByFilterUseCaseInteractor implements FindOrdersByFilterUseCase {
    private final OrderGateway orderGateway;

    public FindOrdersByFilterUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public List<Order> execute(FilterExpression filterExpression) {
        if (filterExpression == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "filterExpression",
                "common.filter.expression.required",
                "Filter expression is required."
            )));
        }

        return orderGateway.findByFilter(filterExpression);
    }
}
