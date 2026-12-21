package io.github.jtsato.customerorderservice.http;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.URI;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CustomerHttpDeleteTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    private static final HttpClient HTTP_CLIENT = HttpClient.newHttpClient();
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    @LocalServerPort
    private int port;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldDeleteExistingCustomer() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        HttpResponse<String> response = delete("/customers/" + CUSTOMER_ID);

        assertThat(response.statusCode()).isEqualTo(204);
        assertThat(response.body()).isEmpty();
        assertThat(customerRepository.findById(CUSTOMER_ID))
            .hasValueSatisfying(entity -> assertThat(entity.isActive()).isFalse());
    }

    @Test
    void shouldReturnNotFoundAfterDeleteOnSubsequentGet() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        assertThat(delete("/customers/" + CUSTOMER_ID).statusCode()).isEqualTo(204);

        HttpResponse<String> response = get("/customers/" + CUSTOMER_ID);

        assertThat(response.statusCode()).isEqualTo(404);
    }

    @Test
    void shouldReturnNotFoundForMissingCustomer() throws Exception {
        HttpResponse<String> response = delete("/customers/" + UUID.fromString("11111111-1111-1111-1111-111111111112"));

        assertThat(response.statusCode()).isEqualTo(404);
        JsonNode body = OBJECT_MAPPER.readTree(response.body());
        assertThat(body.path("code").asInt()).isEqualTo(404);
    }

    @Test
    void shouldReturnNotFoundOnRepeatedDelete() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        assertThat(delete("/customers/" + CUSTOMER_ID).statusCode()).isEqualTo(204);

        HttpResponse<String> response = delete("/customers/" + CUSTOMER_ID);

        assertThat(response.statusCode()).isEqualTo(404);
    }

    @Test
    void shouldRejectInvalidPathIdentifier() throws Exception {
        assertThat(delete("/customers/not-a-uuid").statusCode()).isEqualTo(400);
    }

    private HttpResponse<String> delete(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).DELETE().build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
