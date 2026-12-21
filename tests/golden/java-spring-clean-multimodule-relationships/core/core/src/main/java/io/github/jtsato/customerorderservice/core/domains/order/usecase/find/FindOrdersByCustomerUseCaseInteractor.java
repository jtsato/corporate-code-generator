package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.core.common.filter.FilterCondition;
import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroup;
import io.github.jtsato.customerorderservice.core.common.filter.FilterGroupOperator;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterPageUseCase;
import java.util.List;
import java.util.UUID;

/**
 * Lists the Order records of one Customer. The parent is resolved first, so a
 * missing or deleted Customer is reported as not found instead of as an empty page. The
 * parent condition is combined with the caller's filter, so it cannot be widened by it.
 */
public final class FindOrdersByCustomerUseCaseInteractor implements FindOrdersByCustomerUseCase {
    private final FindCustomerByIdUseCase findParent;
    private final FindOrdersByFilterPageUseCase findChildren;

    public FindOrdersByCustomerUseCaseInteractor(FindCustomerByIdUseCase findParent, FindOrdersByFilterPageUseCase findChildren) {
        this.findParent = findParent;
        this.findChildren = findChildren;
    }

    @Override
    public PageResult<Order> execute(UUID customerId, FilterExpression filterExpression, PageRequest pageRequest) {
        if (customerId == null) {
            throw new ValidationException(List.of(new FieldViolation(
                "customerId",
                "common.identifier.required",
                "Identifier is required."
            )));
        }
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

        findParent.execute(customerId);

        FilterCondition ofParent = FilterCondition.of("customerId", FilterOperator.EQUALS, String.valueOf(customerId));
        List<FilterGroup> callerGroups = filterExpression.root().map(List::of).orElse(List.of());
        FilterGroup combined = FilterGroup.of(FilterGroupOperator.AND, List.of(ofParent), callerGroups);
        return findChildren.execute(FilterExpression.of(combined), pageRequest);
    }
}
