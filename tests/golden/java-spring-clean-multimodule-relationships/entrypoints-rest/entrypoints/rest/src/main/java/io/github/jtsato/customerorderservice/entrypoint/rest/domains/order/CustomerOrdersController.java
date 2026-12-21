package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.common.paging.SortOrder;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByCustomerUseCase;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterParser;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.OrderPageResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.ResponseStatus;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortParser;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.filter.OrderRestFilterDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.sort.OrderRestSortDefinition;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only sub-resource: the Orders that belong to one Customer.
 *
 * <p>The parent is resolved by the use case, so a missing or deleted Customer answers 404
 * instead of an empty page. The caller's filter, page and sort are applied inside that parent.</p>
 */
@RestController
@RequestMapping("/customers/{id}/orders")
@Tag(name = "Orders", description = "Order operations")
public class CustomerOrdersController {
    private final FindOrdersByCustomerUseCase findOrdersByCustomerUseCase;

    public CustomerOrdersController(FindOrdersByCustomerUseCase findOrdersByCustomerUseCase) {
        this.findOrdersByCustomerUseCase = findOrdersByCustomerUseCase;
    }

    @GetMapping
    @Operation(summary = "Find orders of one customer", description = "Returns the orders that belong to a customer.")
    @Parameter(name = "id", in = ParameterIn.PATH, required = true, schema = @Schema(type = "string", format = "uuid"))
    @Parameter(name = "filter", description = "Filter expression as <field>:<operator>[:<value>]. Repeat to combine with AND.", array = @ArraySchema(schema = @Schema(type = "string")))
    @Parameter(name = "page", description = "Zero-based page index. Defaults to 0.", schema = @Schema(type = "integer", defaultValue = "0", minimum = "0"))
    @Parameter(name = "size", description = "Number of items per page. Defaults to 20.", schema = @Schema(type = "integer", defaultValue = "20", minimum = "1"))
    @Parameter(name = "sort", description = "Sort expression as <field>:<direction>. Repeat to apply multiple orders in order. Fields: id, total, status. Directions: asc, desc.", array = @ArraySchema(schema = @Schema(type = "string")))
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Orders found", content = @Content(schema = @Schema(implementation = OrderPageResponse.class))),
        @ApiResponse(responseCode = "400", description = "Invalid filter or identifier", content = @Content(schema = @Schema(implementation = ResponseStatus.class))),
        @ApiResponse(responseCode = "404", description = "Customer not found", content = @Content(schema = @Schema(implementation = ResponseStatus.class))),
        @ApiResponse(responseCode = "500", description = "Internal server error", content = @Content(schema = @Schema(implementation = ResponseStatus.class)))
    })
    public OrderPageResponse findOrdersByCustomer(
        @PathVariable("id") UUID customerId,
        @RequestParam(name = "filter", required = false) List<String> filter,
        @RequestParam(name = "page", required = false) Integer page,
        @RequestParam(name = "size", required = false) Integer size,
        @RequestParam(name = "sort", required = false) List<String> sort
    ) {
        FilterExpression expression = RestFilterParser.parse(filter, OrderRestFilterDefinition.create());
        List<SortOrder> sortOrders = RestSortParser.parse(sort, OrderRestSortDefinition.create());
        PageRequest pageRequest = PageRequest.of(
            page == null ? PageRequest.DEFAULT_PAGE : page,
            size == null ? PageRequest.DEFAULT_SIZE : size,
            sortOrders
        );
        PageResult<Order> result = findOrdersByCustomerUseCase.execute(customerId, expression, pageRequest);
        List<OrderResponse> items = result.items()
            .stream()
            .map(OrderResponse::from)
            .toList();
        return new OrderPageResponse(items, result.page(), result.size(), result.totalItems(), result.totalPages());
    }
}
