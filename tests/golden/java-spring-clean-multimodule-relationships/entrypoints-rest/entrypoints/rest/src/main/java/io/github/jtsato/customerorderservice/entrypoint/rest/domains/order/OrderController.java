package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.common.paging.SortOrder;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrderByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrdersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrderByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderUseCase;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterParser;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.OrderPageResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.OrderTombstonePageResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortParser;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.filter.OrderRestFilterDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.OrderTombstoneResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.request.CreateOrderRequest;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.request.PatchOrderRequest;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.request.UpdateOrderRequest;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.order.sort.OrderRestSortDefinition;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;


@RestController
@RequestMapping("/orders")
public class OrderController implements OrderApi {
    private final FindOrdersByFilterPageUseCase findOrdersByFilterPageUseCase;
    private final FindOrderByIdUseCase findOrderByIdUseCase;
    private final CreateOrderUseCase createOrderUseCase;
    private final UpdateOrderUseCase updateOrderUseCase;
    private final PatchOrderUseCase patchOrderUseCase;
    private final DeleteOrderUseCase deleteOrderUseCase;
    private final FindDeletedOrdersByFilterPageUseCase findDeletedOrdersByFilterPageUseCase;
    private final FindDeletedOrderByIdUseCase findDeletedOrderByIdUseCase;
    private final RestoreOrderUseCase restoreOrderUseCase;

    public OrderController(FindOrdersByFilterPageUseCase findOrdersByFilterPageUseCase, FindOrderByIdUseCase findOrderByIdUseCase, CreateOrderUseCase createOrderUseCase, UpdateOrderUseCase updateOrderUseCase, PatchOrderUseCase patchOrderUseCase, DeleteOrderUseCase deleteOrderUseCase, FindDeletedOrdersByFilterPageUseCase findDeletedOrdersByFilterPageUseCase, FindDeletedOrderByIdUseCase findDeletedOrderByIdUseCase, RestoreOrderUseCase restoreOrderUseCase) {
        this.findOrdersByFilterPageUseCase = findOrdersByFilterPageUseCase;
        this.findOrderByIdUseCase = findOrderByIdUseCase;
        this.createOrderUseCase = createOrderUseCase;
        this.updateOrderUseCase = updateOrderUseCase;
        this.patchOrderUseCase = patchOrderUseCase;
        this.deleteOrderUseCase = deleteOrderUseCase;
        this.findDeletedOrdersByFilterPageUseCase = findDeletedOrdersByFilterPageUseCase;
        this.findDeletedOrderByIdUseCase = findDeletedOrderByIdUseCase;
        this.restoreOrderUseCase = restoreOrderUseCase;
    }

    @Override
    @GetMapping
    public OrderPageResponse findAll(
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
        PageResult<Order> result = findOrdersByFilterPageUseCase.execute(expression, pageRequest);
        List<OrderResponse> items = result.items()
            .stream()
            .map(OrderResponse::from)
            .toList();
        return new OrderPageResponse(items, result.page(), result.size(), result.totalItems(), result.totalPages());
    }

    @Override
    @GetMapping("/deleted")
    public OrderTombstonePageResponse findDeleted(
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
        PageResult<OrderTombstone> result = findDeletedOrdersByFilterPageUseCase.execute(expression, pageRequest);
        List<OrderTombstoneResponse> items = result.items()
            .stream()
            .map(OrderTombstoneResponse::from)
            .toList();
        return new OrderTombstonePageResponse(items, result.page(), result.size(), result.totalItems(), result.totalPages());
    }

    @Override
    @GetMapping("/{id}")
    public OrderResponse findById(@PathVariable UUID id) {
        Order result = findOrderByIdUseCase.execute(id);
        return OrderResponse.from(result);
    }

    @Override
    @GetMapping("/deleted/{id}")
    public OrderTombstoneResponse findDeletedById(@PathVariable UUID id) {
        OrderTombstone result = findDeletedOrderByIdUseCase.execute(id);
        return OrderTombstoneResponse.from(result);
    }

    @Override
    @PutMapping("/{id}")
    public OrderResponse update(@PathVariable UUID id, @RequestBody UpdateOrderRequest request) {
        Order updated = updateOrderUseCase.execute(request.toCommand(id));
        return OrderResponse.from(updated);
    }

    @Override
    @PatchMapping("/{id}")
    public OrderResponse patch(@PathVariable UUID id, @RequestBody PatchOrderRequest request) {
        Order patched = patchOrderUseCase.execute(request.toCommand(id));
        return OrderResponse.from(patched);
    }

    @Override
    @PostMapping
    public ResponseEntity<OrderResponse> create(@RequestBody CreateOrderRequest request) {
        Order created = createOrderUseCase.execute(request.toCommand());
        return ResponseEntity
            .created(URI.create("/orders/" + created.getId()))
            .body(OrderResponse.from(created));
    }

    @Override
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        deleteOrderUseCase.execute(new DeleteOrderCommand(id));
        return ResponseEntity.noContent().build();
    }

    @Override
    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restore(@PathVariable UUID id) {
        restoreOrderUseCase.execute(new RestoreOrderCommand(id));
        return ResponseEntity.noContent().build();
    }
}
