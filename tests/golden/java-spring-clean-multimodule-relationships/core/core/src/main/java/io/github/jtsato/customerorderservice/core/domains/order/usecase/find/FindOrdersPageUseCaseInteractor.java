package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.gateway.OrderGateway;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.List;

public final class FindOrdersPageUseCaseInteractor implements FindOrdersPageUseCase {
    private final OrderGateway orderGateway;

    public FindOrdersPageUseCaseInteractor(OrderGateway orderGateway) {
        this.orderGateway = orderGateway;
    }

    @Override
    public PageResult<Order> execute(PageRequest pageRequest) {
        if (pageRequest == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "pageRequest",
                "common.paging.page-request.required",
                "Page request is required."
            )));
        }

        return orderGateway.findPage(pageRequest);
    }
}
