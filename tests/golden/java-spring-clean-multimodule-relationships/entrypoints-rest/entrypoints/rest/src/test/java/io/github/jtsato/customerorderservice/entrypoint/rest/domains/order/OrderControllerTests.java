package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.customer.model.Customer;
import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.create.CreateOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.delete.DeleteOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrderByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindDeletedOrdersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrderByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.patch.PatchOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.restore.RestoreOrderUseCase;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderCommand;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.update.UpdateOrderUseCase;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;

/**
 * Contract test for {@link OrderController}.
 *
 * <p>Loads the web layer only. Every use case is replaced by a mock, so the assertions cover
 * routing, request binding, status codes, the response JSON contract, and the command each
 * request is translated into. End-to-end behavior across all four modules is covered separately
 * by the configuration module's HTTP tests.</p>
 */
@Import({OrderControllerTests.TestConfig.class})
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(controllers = OrderController.class)
class OrderControllerTests {
    private static final UUID ORDER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final BigDecimal ORDER_TOTAL = new BigDecimal("123.45");
    private static final String ORDER_STATUS = "sample";
    private static final UUID ORDER_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111112");
    private static final Instant DELETED_AT = Instant.parse("2026-01-20T08:00:00Z");
    private static final String EXPECTED_BODY = "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":123.45,\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}";
    private static final String TOMBSTONE_EXPECTED_BODY = "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":123.45,\"status\":\"sample\",\"deletedAt\":\"2026-01-20T08:00:00Z\"}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CreateOrderUseCase createOrderUseCase;

    @Autowired
    private UpdateOrderUseCase updateOrderUseCase;

    @Autowired
    private PatchOrderUseCase patchOrderUseCase;

    @Autowired
    private DeleteOrderUseCase deleteOrderUseCase;

    @Autowired
    private RestoreOrderUseCase restoreOrderUseCase;

    @Autowired
    private FindOrderByIdUseCase findOrderByIdUseCase;

    @Autowired
    private FindDeletedOrderByIdUseCase findDeletedOrderByIdUseCase;

    @Autowired
    private FindOrdersByFilterPageUseCase findOrdersByFilterPageUseCase;

    @Autowired
    private FindDeletedOrdersByFilterPageUseCase findDeletedOrdersByFilterPageUseCase;

    @TestConfiguration
    static class TestConfig {

        @Bean
        @Primary
        CreateOrderUseCase createOrderUseCase() {
            return mock(CreateOrderUseCase.class);
        }

        @Bean
        @Primary
        UpdateOrderUseCase updateOrderUseCase() {
            return mock(UpdateOrderUseCase.class);
        }

        @Bean
        @Primary
        PatchOrderUseCase patchOrderUseCase() {
            return mock(PatchOrderUseCase.class);
        }

        @Bean
        @Primary
        DeleteOrderUseCase deleteOrderUseCase() {
            return mock(DeleteOrderUseCase.class);
        }

        @Bean
        @Primary
        RestoreOrderUseCase restoreOrderUseCase() {
            return mock(RestoreOrderUseCase.class);
        }

        @Bean
        @Primary
        FindOrderByIdUseCase findOrderByIdUseCase() {
            return mock(FindOrderByIdUseCase.class);
        }

        @Bean
        @Primary
        FindDeletedOrderByIdUseCase findDeletedOrderByIdUseCase() {
            return mock(FindDeletedOrderByIdUseCase.class);
        }

        @Bean
        @Primary
        FindOrdersByFilterPageUseCase findOrdersByFilterPageUseCase() {
            return mock(FindOrdersByFilterPageUseCase.class);
        }

        @Bean
        @Primary
        FindDeletedOrdersByFilterPageUseCase findDeletedOrdersByFilterPageUseCase() {
            return mock(FindDeletedOrdersByFilterPageUseCase.class);
        }
    }

    private static Order order() {
        return new Order(ORDER_ID, ORDER_TOTAL, ORDER_STATUS, new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3"));
    }

    private static OrderTombstone orderTombstone() {
        return new OrderTombstone(ORDER_ID, ORDER_TOTAL, ORDER_STATUS, DELETED_AT);
    }

    @Test
    void shouldCreateAndReturnCreatedWithLocation() throws Exception {
        CreateOrderCommand command = new CreateOrderCommand(ORDER_ID, ORDER_TOTAL, ORDER_STATUS, ORDER_CUSTOMER_ID);
        when(createOrderUseCase.execute(command)).thenReturn(order());

        mockMvc.perform(post("/orders")
                .content(EXPECTED_BODY)
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isCreated())
            .andExpect(header().string("Location", "/orders/" + ORDER_ID))
            .andExpect(content().json(EXPECTED_BODY));

        verify(createOrderUseCase, times(1)).execute(command);
        verifyNoMoreInteractions(createOrderUseCase);
    }

    @Test
    void shouldFindByIdentifier() throws Exception {
        when(findOrderByIdUseCase.execute(ORDER_ID)).thenReturn(order());

        mockMvc.perform(get("/orders/" + ORDER_ID).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY));

        verify(findOrderByIdUseCase, times(1)).execute(ORDER_ID);
        verifyNoMoreInteractions(findOrderByIdUseCase);
    }

    @Test
    void shouldUpdateAndReturnOk() throws Exception {
        UpdateOrderCommand command = new UpdateOrderCommand(ORDER_ID, ORDER_TOTAL, ORDER_STATUS, ORDER_CUSTOMER_ID);
        when(updateOrderUseCase.execute(command)).thenReturn(order());

        mockMvc.perform(put("/orders/" + ORDER_ID)
                .content("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":123.45,\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY));

        verify(updateOrderUseCase, times(1)).execute(command);
        verifyNoMoreInteractions(updateOrderUseCase);
    }

    @Test
    void shouldPatchAndReturnOk() throws Exception {
        PatchOrderCommand command = new PatchOrderCommand(ORDER_ID, ORDER_TOTAL, true, ORDER_STATUS, true, ORDER_CUSTOMER_ID, true);
        when(patchOrderUseCase.execute(command)).thenReturn(order());

        mockMvc.perform(patch("/orders/" + ORDER_ID)
                .content("{\"total\":123.45,\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY));

        verify(patchOrderUseCase, times(1)).execute(command);
        verifyNoMoreInteractions(patchOrderUseCase);
    }

    @Test
    void shouldDeleteAndReturnNoContent() throws Exception {
        mockMvc.perform(delete("/orders/" + ORDER_ID))
            .andExpect(status().isNoContent());

        verify(deleteOrderUseCase, times(1)).execute(new DeleteOrderCommand(ORDER_ID));
        verifyNoMoreInteractions(deleteOrderUseCase);
    }

    @Test
    void shouldRestoreAndReturnNoContent() throws Exception {
        mockMvc.perform(post("/orders/" + ORDER_ID + "/restore"))
            .andExpect(status().isNoContent());

        verify(restoreOrderUseCase, times(1)).execute(new RestoreOrderCommand(ORDER_ID));
        verifyNoMoreInteractions(restoreOrderUseCase);
    }

    @Test
    void shouldFindDeletedByIdentifier() throws Exception {
        when(findDeletedOrderByIdUseCase.execute(ORDER_ID)).thenReturn(orderTombstone());

        mockMvc.perform(get("/orders/deleted/" + ORDER_ID).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(TOMBSTONE_EXPECTED_BODY))
            .andExpect(jsonPath("$.deletedAt", is(DELETED_AT.toString())));

        verify(findDeletedOrderByIdUseCase, times(1)).execute(ORDER_ID);
        verifyNoMoreInteractions(findDeletedOrderByIdUseCase);
    }

    @Test
    void shouldReturnPagedResultsWithMetadata() throws Exception {
        when(findOrdersByFilterPageUseCase.execute(any(), any()))
            .thenReturn(new PageResult<>(List.of(order()), 0, 20, 1L));

        mockMvc.perform(get("/orders").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(1)))
            .andExpect(jsonPath("$.page", is(0)))
            .andExpect(jsonPath("$.size", is(20)))
            .andExpect(jsonPath("$.totalItems", is(1)))
            .andExpect(jsonPath("$.totalPages", is(1)));
    }

    @Test
    void shouldReturnPagedDeletedResults() throws Exception {
        when(findDeletedOrdersByFilterPageUseCase.execute(any(), any()))
            .thenReturn(new PageResult<>(List.of(orderTombstone()), 0, 20, 1L));

        mockMvc.perform(get("/orders/deleted").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(1)))
            .andExpect(jsonPath("$.items[0].deletedAt", is(DELETED_AT.toString())));
    }

    @Test
    void shouldRejectUnparseableIdentifier() throws Exception {
        mockMvc.perform(get("/orders/not-a-uuid").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().is4xxClientError());
    }
}
