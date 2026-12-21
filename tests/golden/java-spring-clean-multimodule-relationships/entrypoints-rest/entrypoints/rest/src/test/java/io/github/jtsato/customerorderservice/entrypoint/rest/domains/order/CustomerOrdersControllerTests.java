package io.github.jtsato.customerorderservice.entrypoint.rest.domains.order;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.jtsato.customerorderservice.core.common.filter.FilterExpression;
import io.github.jtsato.customerorderservice.core.common.paging.PageRequest;
import io.github.jtsato.customerorderservice.core.common.paging.PageResult;
import io.github.jtsato.customerorderservice.core.domains.order.usecase.find.FindOrdersByCustomerUseCase;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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
 * Contract test for {@link CustomerOrdersController}: routing, parameter binding and the page
 * contract, with the use case replaced by a mock.
 */
@Import({CustomerOrdersControllerTests.TestConfig.class})
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(controllers = CustomerOrdersController.class)
class CustomerOrdersControllerTests {
    private static final UUID PARENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111112");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private FindOrdersByCustomerUseCase findOrdersByCustomerUseCase;

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        FindOrdersByCustomerUseCase findOrdersByCustomerUseCase() {
            return mock(FindOrdersByCustomerUseCase.class);
        }
    }

    @BeforeEach
    void resetMocks() {
        reset(findOrdersByCustomerUseCase);
    }

    @Test
    void shouldListTheRecordsOfOneParentWithDefaultPaging() throws Exception {
        when(findOrdersByCustomerUseCase.execute(eq(PARENT_ID), any(FilterExpression.class), any(PageRequest.class)))
            .thenReturn(new PageResult<>(List.of(), 0, 20, 0));

        mockMvc.perform(get("/customers/{id}/orders".replace("{id}", String.valueOf(PARENT_ID))).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(0)))
            .andExpect(jsonPath("$.page", is(0)))
            .andExpect(jsonPath("$.size", is(20)));

        ArgumentCaptor<PageRequest> pageRequest = ArgumentCaptor.forClass(PageRequest.class);
        ArgumentCaptor<FilterExpression> filter = ArgumentCaptor.forClass(FilterExpression.class);
        verify(findOrdersByCustomerUseCase).execute(eq(PARENT_ID), filter.capture(), pageRequest.capture());
        assertThat(filter.getValue().hasFilters()).isFalse();
        assertThat(pageRequest.getValue().page()).isEqualTo(PageRequest.DEFAULT_PAGE);
        assertThat(pageRequest.getValue().size()).isEqualTo(PageRequest.DEFAULT_SIZE);
    }

    @Test
    void shouldPassPageAndSizeToTheUseCase() throws Exception {
        when(findOrdersByCustomerUseCase.execute(eq(PARENT_ID), any(FilterExpression.class), any(PageRequest.class)))
            .thenReturn(new PageResult<>(List.of(), 2, 5, 0));

        mockMvc.perform(get("/customers/{id}/orders".replace("{id}", String.valueOf(PARENT_ID))).param("page", "2").param("size", "5").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page", is(2)))
            .andExpect(jsonPath("$.size", is(5)));

        ArgumentCaptor<PageRequest> pageRequest = ArgumentCaptor.forClass(PageRequest.class);
        verify(findOrdersByCustomerUseCase).execute(eq(PARENT_ID), any(FilterExpression.class), pageRequest.capture());
        assertThat(pageRequest.getValue().page()).isEqualTo(2);
        assertThat(pageRequest.getValue().size()).isEqualTo(5);
    }
}
