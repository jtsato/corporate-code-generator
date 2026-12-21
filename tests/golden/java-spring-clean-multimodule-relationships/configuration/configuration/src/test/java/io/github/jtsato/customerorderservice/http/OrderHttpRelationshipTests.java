package io.github.jtsato.customerorderservice.http;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.repository.CustomerRepository;
import io.github.jtsato.customerorderservice.infra.database.domains.order.repository.OrderRepository;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.URI;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

/**
 * End-to-end scenarios for the relationships of Order: every parent is created through
 * its own endpoint, then the Order is created, listed under its parent, and the
 * delete and restore rules are exercised over HTTP against the embedded database.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class OrderHttpRelationshipTests {
    private static final HttpClient HTTP_CLIENT = HttpClient.newHttpClient();
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private static final String CHILD_ID = "11111111-1111-1111-1111-111111111111";

    @LocalServerPort
    private int port;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @AfterEach
    void cleanUp() {
        orderRepository.deleteAll();
        customerRepository.deleteAll();
    }

    @Test
    void shouldCreateWithItsParentsAndReturnTheirIdentifiers() throws Exception {
        createParents();

        HttpResponse<String> response = post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}");

        assertThat(response.statusCode()).isEqualTo(201);
        JsonNode body = OBJECT_MAPPER.readTree(response.body());
        assertThat(body.path("customerId").asText()).isEqualTo("11111111-1111-1111-1111-111111111112");
        JsonNode found = OBJECT_MAPPER.readTree(get("/orders/" + CHILD_ID).body());
        assertThat(found.path("customerId").asText()).isEqualTo("11111111-1111-1111-1111-111111111112");
    }

    @Test
    void shouldReportAMissingParentAsNotFound() throws Exception {
        HttpResponse<String> response = post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}");

        assertThat(response.statusCode()).isEqualTo(404);
        assertThat(orderRepository.count()).isZero();
    }

    @Test
    void shouldTreatADeletedParentAsMissing() throws Exception {
        createParents();
        assertThat(delete("/customers/11111111-1111-1111-1111-111111111112").statusCode()).isEqualTo(204);

        HttpResponse<String> response = post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}");

        assertThat(response.statusCode()).isEqualTo(404);
    }

    @Test
    void shouldListTheRecordsOfOneParent() throws Exception {
        createParents();
        assertThat(post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}").statusCode()).isEqualTo(201);

        HttpResponse<String> response = get("/customers/11111111-1111-1111-1111-111111111112/orders");

        assertThat(response.statusCode()).isEqualTo(200);
        JsonNode items = OBJECT_MAPPER.readTree(response.body()).path("items");
        assertThat(items).hasSize(1);
        assertThat(items.get(0).path("id").asText()).isEqualTo(CHILD_ID);
        assertThat(OBJECT_MAPPER.readTree(response.body()).path("totalItems").asLong()).isEqualTo(1L);

        JsonNode secondPage = OBJECT_MAPPER.readTree(get("/customers/11111111-1111-1111-1111-111111111112/orders?page=1&size=1").body());
        assertThat(secondPage.path("items")).isEmpty();
        assertThat(secondPage.path("page").asInt()).isEqualTo(1);
        assertThat(secondPage.path("totalItems").asLong()).isEqualTo(1L);
    }

    @Test
    void shouldAnswerNotFoundWhenListingTheRecordsOfAMissingParent() throws Exception {
        assertThat(get("/customers/11111111-1111-1111-1111-111111111118/orders").statusCode()).isEqualTo(404);
    }

    @Test
    void shouldRefuseToDeleteAParentThatStillHasActiveRecords() throws Exception {
        createParents();
        assertThat(post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}").statusCode()).isEqualTo(201);

        HttpResponse<String> blocked = delete("/customers/11111111-1111-1111-1111-111111111112");

        assertThat(blocked.statusCode()).isEqualTo(409);
        assertThat(delete("/orders/" + CHILD_ID).statusCode()).isEqualTo(204);
        assertThat(delete("/customers/11111111-1111-1111-1111-111111111112").statusCode()).isEqualTo(204);
    }

    @Test
    void shouldRefuseToRestoreARecordWhoseParentIsDeleted() throws Exception {
        createParents();
        assertThat(post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}").statusCode()).isEqualTo(201);
        assertThat(delete("/orders/" + CHILD_ID).statusCode()).isEqualTo(204);
        assertThat(delete("/customers/11111111-1111-1111-1111-111111111112").statusCode()).isEqualTo(204);

        assertThat(post("/orders/" + CHILD_ID + "/restore", "").statusCode()).isEqualTo(409);

        assertThat(post("/customers/11111111-1111-1111-1111-111111111112/restore", "").statusCode()).isEqualTo(204);
        assertThat(post("/orders/" + CHILD_ID + "/restore", "").statusCode()).isEqualTo(204);
        assertThat(get("/orders/" + CHILD_ID).statusCode()).isEqualTo(200);
    }


    @Test
    void shouldKeepTheParentsWhenPatchOmitsThem() throws Exception {
        createParents();
        assertThat(post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}").statusCode()).isEqualTo(201);

        HttpResponse<String> patched = patch("/orders/" + CHILD_ID, "{\"total\":143.45}");

        assertThat(patched.statusCode()).isEqualTo(200);
        JsonNode body = OBJECT_MAPPER.readTree(patched.body());
        assertThat(body.path("total").asText()).isEqualTo("143.45");
        assertThat(body.path("customerId").asText()).isEqualTo("11111111-1111-1111-1111-111111111112");
    }

    @Test
    void shouldRejectPatchingARequiredParentToNull() throws Exception {
        createParents();
        assertThat(post("/orders", "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"total\":124.45,\"status\":\"sample-3\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}").statusCode()).isEqualTo(201);

        HttpResponse<String> response = patch("/orders/" + CHILD_ID, "{\"customerId\":null}");

        assertThat(response.statusCode()).isEqualTo(400);
        JsonNode found = OBJECT_MAPPER.readTree(get("/orders/" + CHILD_ID).body());
        assertThat(found.path("customerId").isNull()).isFalse();
    }

    private void createParents() throws Exception {
        assertThat(post("/customers", "{\"id\":\"11111111-1111-1111-1111-111111111112\",\"name\":\"sample-2\",\"email\":\"sample-3\"}").statusCode()).isEqualTo(201);
    }

    private HttpResponse<String> post(String path, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build();
        return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> patch(String path, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .method("PATCH", HttpRequest.BodyPublishers.ofString(body))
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
