package io.github.jtsato.customerorderservice.entrypoint.rest.common;

import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.CustomerTombstoneResponse;
import java.util.List;

public record CustomerTombstonePageResponse(
    List<CustomerTombstoneResponse> items,
    int page,
    int size,
    long totalItems,
    long totalPages
) {
    public static CustomerTombstonePageResponse from(PageResult<CustomerTombstoneResponse> pageResult) {
        return new CustomerTombstonePageResponse(
            pageResult.items(),
            pageResult.page(),
            pageResult.size(),
            pageResult.totalItems(),
            pageResult.totalPages()
        );
    }
}
