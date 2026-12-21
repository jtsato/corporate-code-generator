package io.github.jtsato.customerorderservice.entrypoint.rest.common;

import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.OrderResponse;
import java.util.List;

public record OrderPageResponse(
    List<OrderResponse> items,
    int page,
    int size,
    long totalItems,
    long totalPages
) {
    public static OrderPageResponse from(PageResult<OrderResponse> pageResult) {
        return new OrderPageResponse(
            pageResult.items(),
            pageResult.page(),
            pageResult.size(),
            pageResult.totalItems(),
            pageResult.totalPages()
        );
    }
}
