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
class CustomerHttpCreateTests {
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
    void shouldCreateAndPersistCustomerEntity() throws Exception {
        HttpResponse<String> response = post("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample\",\"email\":\"sample-2\"}");

        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(response.headers().firstValue("Location")).hasValue("/customers/" + CUSTOMER_ID);
        JsonNode body = OBJECT_MAPPER.readTree(response.body());
        assertThat(body.path("id").asText()).isEqualTo(String.valueOf(CUSTOMER_ID));
        assertThat(body.path("name").asText()).isEqualTo(String.valueOf(CUSTOMER_NAME));
        assertThat(body.path("email").asText()).isEqualTo(String.valueOf(CUSTOMER_EMAIL));
        var persisted = customerRepository.findById(CUSTOMER_ID).orElseThrow();
        assertThat(persisted.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(persisted.getName()).isEqualTo(CUSTOMER_NAME);
        assertThat(persisted.getEmail()).isEqualTo(CUSTOMER_EMAIL);
    }

    @Test
    void shouldRejectDuplicateCustomerEntityWithoutOverwritingOriginal() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        HttpResponse<String> response = post("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample-3\",\"email\":\"sample-3\"}");

        assertThat(response.statusCode()).isEqualTo(409);
        JsonNode body = OBJECT_MAPPER.readTree(response.body());
        assertThat(body.path("code").asInt()).isEqualTo(409);
        assertThat(body.path("message").asText()).isEqualTo("Customer already exists.");
        var persisted = customerRepository.findById(CUSTOMER_ID).orElseThrow();
        assertThat(persisted.getId()).isEqualTo(CUSTOMER_ID);
        assertThat(persisted.getName()).isEqualTo(CUSTOMER_NAME);
        assertThat(persisted.getEmail()).isEqualTo(CUSTOMER_EMAIL);
    }



    @Test
    void shouldRejectNullIdentifier() throws Exception {
        assertThat(post("{\"id\":null,\"name\":\"sample\",\"email\":\"sample-2\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectNullValue() throws Exception {
        assertThat(post("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":null,\"email\":\"sample-2\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectInvalidIdentifier() throws Exception {
        assertThat(post("{\"id\":\"not-a-uuid\",\"name\":\"sample\",\"email\":\"sample-2\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectInvalidJson() throws Exception {
        assertThat(post("{not-json").statusCode()).isEqualTo(400);
    }

    @Test
    void shouldRejectMissingBody() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/customers"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.noBody())
            .build();
        assertThat(HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString()).statusCode()).isEqualTo(400);
    }

    @Test
    void shouldCreateThenFindByIdentifier() throws Exception {
        HttpResponse<String> created = post("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample\",\"email\":\"sample-2\"}");
        assertThat(created.statusCode()).isEqualTo(201);

        HttpResponse<String> found = get("/customers/" + CUSTOMER_ID);
        assertThat(found.statusCode()).isEqualTo(200);
        JsonNode body = OBJECT_MAPPER.readTree(found.body());
        assertThat(body.path("id").asText()).isEqualTo(String.valueOf(CUSTOMER_ID));
        assertThat(body.path("name").asText()).isEqualTo(String.valueOf(CUSTOMER_NAME));
        assertThat(body.path("email").asText()).isEqualTo(String.valueOf(CUSTOMER_EMAIL));
    }

    private HttpResponse<String> post(String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/customers"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> delete(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).DELETE().build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
