package io.github.jtsato.customerorderservice.http;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.CustomerEntity;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CustomerHttpPersistenceReadTests {
    private static final UUID CUSTOMER_ID =
        UUID.fromString("11111111-1111-1111-1111-111111111111");

    private static final String CUSTOMER_NAME =
        "sample";

    private static final String CUSTOMER_EMAIL =
        "sample-2";

    @LocalServerPort
    private int port;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void findAllReturnsPersistedCustomer() throws Exception {
        customerRepository.deleteAll();
        customerRepository.saveAndFlush(
            new CustomerEntity(
                CUSTOMER_ID,
                CUSTOMER_NAME,
                CUSTOMER_EMAIL
            )
        );

        HttpRequest request = HttpRequest.newBuilder(
            URI.create("http://localhost:" + port + "/customers")
        ).GET().build();

        HttpResponse<String> response = HttpClient.newHttpClient().send(
            request,
            HttpResponse.BodyHandlers.ofString()
        );

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type"))
            .hasValueSatisfying(contentType ->
                assertThat(contentType).startsWith("application/json")
            );
        JsonNode root = new ObjectMapper().readTree(response.body());
        assertThat(root.path("items").toString()).isEqualTo(
            "[{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample\",\"email\":\"sample-2\"}]"
        );
    }
}
