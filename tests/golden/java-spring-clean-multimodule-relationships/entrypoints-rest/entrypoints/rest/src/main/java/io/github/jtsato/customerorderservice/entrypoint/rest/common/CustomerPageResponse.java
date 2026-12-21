package io.github.jtsato.customerorderservice.entrypoint.rest.common;

import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.CustomerResponse;
import java.util.List;

public record CustomerPageResponse(
    List<CustomerResponse> items,
    int page,
    int size,
    long totalItems,
    long totalPages
) {
    public static CustomerPageResponse from(PageResult<CustomerResponse> pageResult) {
        return new CustomerPageResponse(
            pageResult.items(),
            pageResult.page(),
            pageResult.size(),
            pageResult.totalItems(),
            pageResult.totalPages()
        );
    }
}
