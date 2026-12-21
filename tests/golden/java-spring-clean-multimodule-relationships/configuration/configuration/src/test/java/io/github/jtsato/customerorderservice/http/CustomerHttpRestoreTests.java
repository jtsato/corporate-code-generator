package io.github.jtsato.customerorderservice.http;

import static org.assertj.core.api.Assertions.assertThat;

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
class CustomerHttpRestoreTests {
    private static final UUID CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String CUSTOMER_NAME = "sample";
    private static final String CUSTOMER_EMAIL = "sample-2";
    private static final HttpClient HTTP_CLIENT = HttpClient.newHttpClient();

    @LocalServerPort
    private int port;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        customerRepository.deleteAll();
    }

    @Test
    void shouldRestoreDeletedWalletWithNoContent() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        assertThat(delete("/customers/" + CUSTOMER_ID).statusCode()).isEqualTo(204);

        HttpResponse<String> restore = post("/customers/" + CUSTOMER_ID + "/restore");

        assertThat(restore.statusCode()).isEqualTo(204);
        assertThat(restore.body()).isEmpty();
        assertThat(get("/customers/" + CUSTOMER_ID).statusCode()).isEqualTo(200);
    }

    @Test
    void shouldRejectRepeatedRestoreAndUniqueConflict() throws Exception {
        customerRepository.saveAndFlush(new CustomerEntity(
            CUSTOMER_ID,
            CUSTOMER_NAME,
            CUSTOMER_EMAIL
        ));
        assertThat(delete("/customers/" + CUSTOMER_ID).statusCode()).isEqualTo(204);
        assertThat(post("/customers/" + CUSTOMER_ID + "/restore").statusCode()).isEqualTo(204);
        assertThat(post("/customers/" + CUSTOMER_ID + "/restore").statusCode()).isEqualTo(409);
    }

    private HttpResponse<String> delete(String path) throws Exception {
        return HTTP_CLIENT.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).DELETE().build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        return HTTP_CLIENT.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path) throws Exception {
        return HTTP_CLIENT.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).POST(HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString());
    }
}
