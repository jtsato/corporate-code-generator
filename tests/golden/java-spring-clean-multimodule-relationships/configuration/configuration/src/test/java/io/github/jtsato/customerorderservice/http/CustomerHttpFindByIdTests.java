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
class CustomerHttpFindByIdTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample-2";
    private static final String CUSTOMER_EMAIL = "sample-3";

    @LocalServerPort
    private int port;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldReturnPersistedEntityByIdentifier() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));

        HttpResponse<String> response = send("/customers/" + CUSTOMER_ID);

        assertThat(response.statusCode()).isEqualTo(200);
        JsonNode body = new ObjectMapper().readTree(response.body());
        assertThat(body.path("id").asText()).isEqualTo(String.valueOf(CUSTOMER_ID));
        assertThat(body.path("name").asText()).isEqualTo(String.valueOf(CUSTOMER_NAME));
        assertThat(body.path("email").asText()).isEqualTo(String.valueOf(CUSTOMER_EMAIL));
    }

    @Test
    void shouldReturnNotFoundForUnknownIdentifier() throws Exception {
        HttpResponse<String> response = send("/customers/" + UUID.fromString("11111111-1111-1111-1111-111111111112"));

        assertThat(response.statusCode()).isEqualTo(404);
        JsonNode body = new ObjectMapper().readTree(response.body());
        assertThat(body.path("code").asInt()).isEqualTo(404);
    }

    @Test
    void shouldRejectInvalidIdentifier() throws Exception {
        HttpResponse<String> response = send("/customers/not-a-uuid");

        assertThat(response.statusCode()).isEqualTo(400);
    }

    private HttpResponse<String> send(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build();
        return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
    }
}
