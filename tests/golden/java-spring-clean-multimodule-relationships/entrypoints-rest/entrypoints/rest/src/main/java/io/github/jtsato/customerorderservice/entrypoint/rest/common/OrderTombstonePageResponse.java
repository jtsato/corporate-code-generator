package io.github.jtsato.customerorderservice.entrypoint.rest.common;

import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.OrderTombstoneResponse;
import java.util.List;

public record OrderTombstonePageResponse(
    List<OrderTombstoneResponse> items,
    int page,
    int size,
    long totalItems,
    long totalPages
) {
    public static OrderTombstonePageResponse from(PageResult<OrderTombstoneResponse> pageResult) {
        return new OrderTombstonePageResponse(
            pageResult.items(),
            pageResult.page(),
            pageResult.size(),
            pageResult.totalItems(),
            pageResult.totalPages()
        );
    }
}
