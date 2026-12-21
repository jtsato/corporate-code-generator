package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.common.paging.SortOrder;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerUseCase;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.CustomerPageResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.CustomerTombstonePageResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.filter.RestFilterParser;
import io.github.jtsato.customerorderservice.entrypoint.rest.common.sort.RestSortParser;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.CustomerTombstoneResponse;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.filter.CustomerRestFilterDefinition;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.request.CreateCustomerRequest;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.request.PatchCustomerRequest;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.request.UpdateCustomerRequest;
import io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer.sort.CustomerRestSortDefinition;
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
@RequestMapping("/customers")
public class CustomerController implements CustomerApi {
    private final FindCustomersByFilterPageUseCase findCustomersByFilterPageUseCase;
    private final FindCustomerByIdUseCase findCustomerByIdUseCase;
    private final CreateCustomerUseCase createCustomerUseCase;
    private final UpdateCustomerUseCase updateCustomerUseCase;
    private final PatchCustomerUseCase patchCustomerUseCase;
    private final DeleteCustomerUseCase deleteCustomerUseCase;
    private final FindDeletedCustomersByFilterPageUseCase findDeletedCustomersByFilterPageUseCase;
    private final FindDeletedCustomerByIdUseCase findDeletedCustomerByIdUseCase;
    private final RestoreCustomerUseCase restoreCustomerUseCase;

    public CustomerController(FindCustomersByFilterPageUseCase findCustomersByFilterPageUseCase, FindCustomerByIdUseCase findCustomerByIdUseCase, CreateCustomerUseCase createCustomerUseCase, UpdateCustomerUseCase updateCustomerUseCase, PatchCustomerUseCase patchCustomerUseCase, DeleteCustomerUseCase deleteCustomerUseCase, FindDeletedCustomersByFilterPageUseCase findDeletedCustomersByFilterPageUseCase, FindDeletedCustomerByIdUseCase findDeletedCustomerByIdUseCase, RestoreCustomerUseCase restoreCustomerUseCase) {
        this.findCustomersByFilterPageUseCase = findCustomersByFilterPageUseCase;
        this.findCustomerByIdUseCase = findCustomerByIdUseCase;
        this.createCustomerUseCase = createCustomerUseCase;
        this.updateCustomerUseCase = updateCustomerUseCase;
        this.patchCustomerUseCase = patchCustomerUseCase;
        this.deleteCustomerUseCase = deleteCustomerUseCase;
        this.findDeletedCustomersByFilterPageUseCase = findDeletedCustomersByFilterPageUseCase;
        this.findDeletedCustomerByIdUseCase = findDeletedCustomerByIdUseCase;
        this.restoreCustomerUseCase = restoreCustomerUseCase;
    }

    @Override
    @GetMapping
    public CustomerPageResponse findAll(
        @RequestParam(name = "filter", required = false) List<String> filter,
        @RequestParam(name = "page", required = false) Integer page,
        @RequestParam(name = "size", required = false) Integer size,
        @RequestParam(name = "sort", required = false) List<String> sort
    ) {
        FilterExpression expression = RestFilterParser.parse(filter, CustomerRestFilterDefinition.create());
        List<SortOrder> sortOrders = RestSortParser.parse(sort, CustomerRestSortDefinition.create());
        PageRequest pageRequest = PageRequest.of(
            page == null ? PageRequest.DEFAULT_PAGE : page,
            size == null ? PageRequest.DEFAULT_SIZE : size,
            sortOrders
        );
        PageResult<Customer> result = findCustomersByFilterPageUseCase.execute(expression, pageRequest);
        List<CustomerResponse> items = result.items()
            .stream()
            .map(CustomerResponse::from)
            .toList();
        return new CustomerPageResponse(items, result.page(), result.size(), result.totalItems(), result.totalPages());
    }

    @Override
    @GetMapping("/deleted")
    public CustomerTombstonePageResponse findDeleted(
        @RequestParam(name = "filter", required = false) List<String> filter,
        @RequestParam(name = "page", required = false) Integer page,
        @RequestParam(name = "size", required = false) Integer size,
        @RequestParam(name = "sort", required = false) List<String> sort
    ) {
        FilterExpression expression = RestFilterParser.parse(filter, CustomerRestFilterDefinition.create());
        List<SortOrder> sortOrders = RestSortParser.parse(sort, CustomerRestSortDefinition.create());
        PageRequest pageRequest = PageRequest.of(
            page == null ? PageRequest.DEFAULT_PAGE : page,
            size == null ? PageRequest.DEFAULT_SIZE : size,
            sortOrders
        );
        PageResult<CustomerTombstone> result = findDeletedCustomersByFilterPageUseCase.execute(expression, pageRequest);
        List<CustomerTombstoneResponse> items = result.items()
            .stream()
            .map(CustomerTombstoneResponse::from)
            .toList();
        return new CustomerTombstonePageResponse(items, result.page(), result.size(), result.totalItems(), result.totalPages());
    }

    @Override
    @GetMapping("/{id}")
    public CustomerResponse findById(@PathVariable UUID id) {
        Customer result = findCustomerByIdUseCase.execute(id);
        return CustomerResponse.from(result);
    }

    @Override
    @GetMapping("/deleted/{id}")
    public CustomerTombstoneResponse findDeletedById(@PathVariable UUID id) {
        CustomerTombstone result = findDeletedCustomerByIdUseCase.execute(id);
        return CustomerTombstoneResponse.from(result);
    }

    @Override
    @PutMapping("/{id}")
    public CustomerResponse update(@PathVariable UUID id, @RequestBody UpdateCustomerRequest request) {
        Customer updated = updateCustomerUseCase.execute(request.toCommand(id));
        return CustomerResponse.from(updated);
    }

    @Override
    @PatchMapping("/{id}")
    public CustomerResponse patch(@PathVariable UUID id, @RequestBody PatchCustomerRequest request) {
        Customer patched = patchCustomerUseCase.execute(request.toCommand(id));
        return CustomerResponse.from(patched);
    }

    @Override
    @PostMapping
    public ResponseEntity<CustomerResponse> create(@RequestBody CreateCustomerRequest request) {
        Customer created = createCustomerUseCase.execute(request.toCommand());
        return ResponseEntity
            .created(URI.create("/customers/" + created.getId()))
            .body(CustomerResponse.from(created));
    }

    @Override
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        deleteCustomerUseCase.execute(new DeleteCustomerCommand(id));
        return ResponseEntity.noContent().build();
    }

    @Override
    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restore(@PathVariable UUID id) {
        restoreCustomerUseCase.execute(new RestoreCustomerCommand(id));
        return ResponseEntity.noContent().build();
    }
}
