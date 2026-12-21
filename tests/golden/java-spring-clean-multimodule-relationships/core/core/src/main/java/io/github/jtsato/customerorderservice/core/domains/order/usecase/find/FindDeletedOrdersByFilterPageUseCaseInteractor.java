package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import java.util.List;

public final class FindDeletedOrdersByFilterPageUseCaseInteractor implements FindDeletedOrdersByFilterPageUseCase {
    private final OrderGateway orderGateway;

    public FindDeletedOrdersByFilterPageUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public PageResult<OrderTombstone> execute(FilterExpression filterExpression, PageRequest pageRequest) {
        if (filterExpression == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "filterExpression",
                "common.filter.expression.required",
                "Filter expression is required."
            )));
        }
        if (pageRequest == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "pageRequest",
                "common.paging.page-request.required",
                "Page request is required."
            )));
        }

        return orderGateway.findDeletedByFilterPage(filterExpression, pageRequest);
    }
}
