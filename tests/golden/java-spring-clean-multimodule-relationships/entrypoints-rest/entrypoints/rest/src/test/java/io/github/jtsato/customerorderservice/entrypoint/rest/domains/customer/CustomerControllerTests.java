package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer;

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
import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.create.CreateCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.delete.DeleteCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomerByIdUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.find.FindDeletedCustomersByFilterPageUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.patch.PatchCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.restore.RestoreCustomerUseCase;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerCommand;
import io.github.jtsato.customerorderservice.core.domains.customer.usecase.update.UpdateCustomerUseCase;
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
 * Contract test for {@link CustomerController}.
 *
 * <p>Loads the web layer only. Every use case is replaced by a mock, so the assertions cover
 * routing, request binding, status codes, the response JSON contract, and the command each
 * request is translated into. End-to-end behavior across all four modules is covered separately
 * by the configuration module's HTTP tests.</p>
 */
@Import({CustomerControllerTests.TestConfig.class})
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(controllers = CustomerController.class)
class CustomerControllerTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    private static final Instant DELETED_AT = Instant.parse("2026-01-20T08:00:00Z");
    private static final String EXPECTED_BODY = "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample\",\"email\":\"sample-2\"}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CreateCustomerUseCase createCustomerUseCase;

    @Autowired
    private UpdateCustomerUseCase updateCustomerUseCase;

    @Autowired
    private PatchCustomerUseCase patchCustomerUseCase;

    @Autowired
    private DeleteCustomerUseCase deleteCustomerUseCase;

    @Autowired
    private RestoreCustomerUseCase restoreCustomerUseCase;

    @Autowired
    private FindCustomerByIdUseCase findCustomerByIdUseCase;

    @Autowired
    private FindDeletedCustomerByIdUseCase findDeletedCustomerByIdUseCase;

    @Autowired
    private FindCustomersByFilterPageUseCase findCustomersByFilterPageUseCase;

    @Autowired
    private FindDeletedCustomersByFilterPageUseCase findDeletedCustomersByFilterPageUseCase;

    @TestConfiguration
    static class TestConfig {

        @Bean
        @Primary
        CreateCustomerUseCase createCustomerUseCase() {
            return mock(CreateCustomerUseCase.class);
        }

        @Bean
        @Primary
        UpdateCustomerUseCase updateCustomerUseCase() {
            return mock(UpdateCustomerUseCase.class);
        }

        @Bean
        @Primary
        PatchCustomerUseCase patchCustomerUseCase() {
            return mock(PatchCustomerUseCase.class);
        }

        @Bean
        @Primary
        DeleteCustomerUseCase deleteCustomerUseCase() {
            return mock(DeleteCustomerUseCase.class);
        }

        @Bean
        @Primary
        RestoreCustomerUseCase restoreCustomerUseCase() {
            return mock(RestoreCustomerUseCase.class);
        }

        @Bean
        @Primary
        FindCustomerByIdUseCase findCustomerByIdUseCase() {
            return mock(FindCustomerByIdUseCase.class);
        }

        @Bean
        @Primary
        FindDeletedCustomerByIdUseCase findDeletedCustomerByIdUseCase() {
            return mock(FindDeletedCustomerByIdUseCase.class);
        }

        @Bean
        @Primary
        FindCustomersByFilterPageUseCase findCustomersByFilterPageUseCase() {
            return mock(FindCustomersByFilterPageUseCase.class);
        }

        @Bean
        @Primary
        FindDeletedCustomersByFilterPageUseCase findDeletedCustomersByFilterPageUseCase() {
            return mock(FindDeletedCustomersByFilterPageUseCase.class);
        }
    }

    private static Customer customer() {
        return new Customer(CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_EMAIL);
    }

    private static CustomerTombstone customerTombstone() {
        return new CustomerTombstone(CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_EMAIL, DELETED_AT);
    }

    @Test
    void shouldCreateAndReturnCreatedWithLocation() throws Exception {
        CreateCustomerCommand command = new CreateCustomerCommand(CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_EMAIL);
        when(createCustomerUseCase.execute(command)).thenReturn(customer());

        mockMvc.perform(post("/customers")
                .content(EXPECTED_BODY)
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isCreated())
            .andExpect(header().string("Location", "/customers/" + CUSTOMER_ID))
            .andExpect(content().json(EXPECTED_BODY));

        verify(createCustomerUseCase, times(1)).execute(command);
        verifyNoMoreInteractions(createCustomerUseCase);
    }

    @Test
    void shouldFindByIdentifier() throws Exception {
        when(findCustomerByIdUseCase.execute(CUSTOMER_ID)).thenReturn(customer());

        mockMvc.perform(get("/customers/" + CUSTOMER_ID).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY));

        verify(findCustomerByIdUseCase, times(1)).execute(CUSTOMER_ID);
        verifyNoMoreInteractions(findCustomerByIdUseCase);
    }

    @Test
    void shouldUpdateAndReturnOk() throws Exception {
        UpdateCustomerCommand command = new UpdateCustomerCommand(CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_EMAIL);
        when(updateCustomerUseCase.execute(command)).thenReturn(customer());

        mockMvc.perform(put("/customers/" + CUSTOMER_ID)
                .content("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample\",\"email\":\"sample-2\"}")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY));

        verify(updateCustomerUseCase, times(1)).execute(command);
        verifyNoMoreInteractions(updateCustomerUseCase);
    }

    @Test
    void shouldPatchAndReturnOk() throws Exception {
        PatchCustomerCommand command = new PatchCustomerCommand(CUSTOMER_ID, CUSTOMER_NAME, true, CUSTOMER_EMAIL, true);
        when(patchCustomerUseCase.execute(command)).thenReturn(customer());

        mockMvc.perform(patch("/customers/" + CUSTOMER_ID)
                .content("{\"name\":\"sample\",\"email\":\"sample-2\"}")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY));

        verify(patchCustomerUseCase, times(1)).execute(command);
        verifyNoMoreInteractions(patchCustomerUseCase);
    }

    @Test
    void shouldDeleteAndReturnNoContent() throws Exception {
        mockMvc.perform(delete("/customers/" + CUSTOMER_ID))
            .andExpect(status().isNoContent());

        verify(deleteCustomerUseCase, times(1)).execute(new DeleteCustomerCommand(CUSTOMER_ID));
        verifyNoMoreInteractions(deleteCustomerUseCase);
    }

    @Test
    void shouldRestoreAndReturnNoContent() throws Exception {
        mockMvc.perform(post("/customers/" + CUSTOMER_ID + "/restore"))
            .andExpect(status().isNoContent());

        verify(restoreCustomerUseCase, times(1)).execute(new RestoreCustomerCommand(CUSTOMER_ID));
        verifyNoMoreInteractions(restoreCustomerUseCase);
    }

    @Test
    void shouldFindDeletedByIdentifier() throws Exception {
        when(findDeletedCustomerByIdUseCase.execute(CUSTOMER_ID)).thenReturn(customerTombstone());

        mockMvc.perform(get("/customers/deleted/" + CUSTOMER_ID).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(content().json(EXPECTED_BODY))
            .andExpect(jsonPath("$.deletedAt", is(DELETED_AT.toString())));

        verify(findDeletedCustomerByIdUseCase, times(1)).execute(CUSTOMER_ID);
        verifyNoMoreInteractions(findDeletedCustomerByIdUseCase);
    }

    @Test
    void shouldReturnPagedResultsWithMetadata() throws Exception {
        when(findCustomersByFilterPageUseCase.execute(any(), any()))
            .thenReturn(new PageResult<>(List.of(customer()), 0, 20, 1L));

        mockMvc.perform(get("/customers").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(1)))
            .andExpect(jsonPath("$.page", is(0)))
            .andExpect(jsonPath("$.size", is(20)))
            .andExpect(jsonPath("$.totalItems", is(1)))
            .andExpect(jsonPath("$.totalPages", is(1)));
    }

    @Test
    void shouldReturnPagedDeletedResults() throws Exception {
        when(findDeletedCustomersByFilterPageUseCase.execute(any(), any()))
            .thenReturn(new PageResult<>(List.of(customerTombstone()), 0, 20, 1L));

        mockMvc.perform(get("/customers/deleted").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(1)))
            .andExpect(jsonPath("$.items[0].deletedAt", is(DELETED_AT.toString())));
    }

    @Test
    void shouldRejectUnparseableIdentifier() throws Exception {
        mockMvc.perform(get("/customers/not-a-uuid").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().is4xxClientError());
    }
}
