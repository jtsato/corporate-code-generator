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
class CustomerHttpUpdateTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    private static final String CUSTOMER_UPDATED_NAME = "sample-3";
    private static final String CUSTOMER_UPDATED_EMAIL = "sample-3";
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
    void shouldUpdateAndPersistCustomer() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        HttpResponse<String> response = put("/customers/" + CUSTOMER_ID, "{\"name\":\"sample-3\",\"email\":\"sample-3\"}");

        assertThat(response.statusCode()).isEqualTo(200);
        JsonNode body = OBJECT_MAPPER.readTree(response.body());
        assertThat(body.path("id").asText()).isEqualTo(String.valueOf(CUSTOMER_ID));
        assertThat(body.path("name").asText()).isEqualTo(String.valueOf(CUSTOMER_UPDATED_NAME));
        assertThat(body.path("email").asText()).isEqualTo(String.valueOf(CUSTOMER_UPDATED_EMAIL));
        var persisted = customerRepository.findById(CUSTOMER_ID).orElseThrow();
        assertThat(persisted.getName()).isEqualTo(CUSTOMER_UPDATED_NAME);
        assertThat(persisted.getEmail()).isEqualTo(CUSTOMER_UPDATED_EMAIL);
    }

    @Test
    void shouldReturnUpdatedCustomerWhenFetchedAfterUpdate() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        assertThat(put("/customers/" + CUSTOMER_ID, "{\"name\":\"sample-3\",\"email\":\"sample-3\"}").statusCode()).isEqualTo(200);

        HttpResponse<String> response = get("/customers/" + CUSTOMER_ID);
        assertThat(response.statusCode()).isEqualTo(200);
        JsonNode body = OBJECT_MAPPER.readTree(response.body());
        assertThat(body.path("name").asText()).isEqualTo(String.valueOf(CUSTOMER_UPDATED_NAME));
        assertThat(body.path("email").asText()).isEqualTo(String.valueOf(CUSTOMER_UPDATED_EMAIL));
    }

    @Test
    void shouldReturnNotFoundForMissingCustomer() throws Exception {
        assertThat(put("/customers/" + UUID.fromString("11111111-1111-1111-1111-111111111112"), "{\"name\":\"sample-3\",\"email\":\"sample-3\"}").statusCode()).isEqualTo(404);
    }

    @Test
    void shouldRejectNullBody() throws Exception {
        assertThat(put("/customers/" + CUSTOMER_ID, null).statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectMissingValue() throws Exception {
        assertThat(put("/customers/" + CUSTOMER_ID, "{\"email\":\"sample-3\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectInvalidJson() throws Exception {
        assertThat(put("/customers/" + CUSTOMER_ID, "{not-json").statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectInvalidPathIdentifier() throws Exception {
        assertThat(put("/customers/not-a-uuid", "{\"name\":\"sample-3\",\"email\":\"sample-3\"}").statusCode()).isEqualTo(400);
    }

    private HttpResponse<String> put(String path, String body) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json");
        HttpRequest request = body == null
            ? builder.PUT(HttpRequest.BodyPublishers.noBody()).build()
            : builder.PUT(HttpRequest.BodyPublishers.ofString(body)).build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
