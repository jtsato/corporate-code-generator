package io.github.jtsato.customerorderservice.smoke;

import static org.assertj.core.api.Assertions.assertThat;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CustomerOpenApiSmokeTests {
    @LocalServerPort private int port;
    @Test void servesOpenApiDocument() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/v3/api-docs")).GET().build();
        HttpResponse<String> response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(value -> assertThat(value).startsWith("application/json"));
        assertThat(response.body()).contains("openapi", "/customers", "CustomerResponse", "ResponseStatus", "customer-order-service API");
    }

    @Test void documentsTheFilterQueryParameter() throws Exception {
        JsonNode document = document();
        JsonNode operation = operation(document);
        JsonNode parameter = findParameter(operation.path("parameters"), "filter");

        assertThat(parameter.path("in").asText()).isEqualTo("query");
        assertThat(parameter.path("required").asBoolean(false)).isFalse();
        assertThat(parameter.path("schema").path("type").asText()).isEqualTo("array");
        assertThat(parameter.path("description").asText()).contains("<field>:<operator>[:<value>]");
    }

    @Test void documentsPagingParametersAndPageResponse() throws Exception {
        JsonNode document = document();
        JsonNode operation = operation(document);
        JsonNode page = findParameter(operation.path("parameters"), "page");
        JsonNode size = findParameter(operation.path("parameters"), "size");

        assertThat(page.path("required").asBoolean(true)).isFalse();
        assertThat(page.path("schema").path("type").asText()).isEqualTo("integer");
        assertThat(page.path("schema").path("default").asInt()).isEqualTo(0);
        assertThat(page.path("schema").path("minimum").asInt()).isEqualTo(0);
        assertThat(size.path("required").asBoolean(true)).isFalse();
        assertThat(size.path("schema").path("type").asText()).isEqualTo("integer");
        assertThat(size.path("schema").path("default").asInt()).isEqualTo(20);
        assertThat(size.path("schema").path("minimum").asInt()).isEqualTo(1);

        JsonNode response = operation.path("responses").path("200");
        JsonNode content = response.path("content");
        JsonNode media = content.has("application/json") ? content.path("application/json") : content.path("*/*");
        JsonNode schema = resolveSchema(document, media.path("schema"));
        JsonNode items = schema.path("properties").path("items");
        assertThat(items.path("type").asText()).isEqualTo("array");
        JsonNode itemSchema = resolveSchema(document, items.path("items"));
        String itemReference = items.path("items").path("$ref").asText("");
        assertThat(itemReference + itemSchema.path("title").asText()).contains("CustomerResponse");
        String responseReference = response.path("content").path("*/*").path("schema").path("$ref").asText("");
        assertThat(responseReference).contains("CustomerPageResponse");
        assertThat(schema.path("properties").has("page")).isTrue();
        assertThat(schema.path("properties").has("size")).isTrue();
        assertThat(schema.path("properties").has("totalItems")).isTrue();
        assertThat(schema.path("properties").has("totalPages")).isTrue();
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    @Test void documentsTheSortQueryParameter() throws Exception {
        JsonNode document = document();
        JsonNode operation = operation(document);
        JsonNode sort = findParameter(operation.path("parameters"), "sort");

        assertThat(sort.path("in").asText()).isEqualTo("query");
        assertThat(sort.path("required").asBoolean(true)).isFalse();
        assertThat(sort.path("schema").path("type").asText()).isEqualTo("array");
        assertThat(sort.path("description").asText()).contains("<field>:<direction>");
    }

    @Test void documentsTheCreateOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = createOperation(document);
        JsonNode requestBody = operation.path("requestBody");
        assertThat(requestBody.isObject()).isTrue();
        String requestReference = requestBody.path("content").path("application/json").path("schema").path("$ref").asText("");
        assertThat(requestReference).contains("CreateCustomerRequest");
        assertThat(document.path("components").path("schemas").has("CreateCustomerRequest")).isTrue();

        JsonNode createdResponse = operation.path("responses").path("201");
        assertThat(createdResponse.isObject()).isTrue();
        JsonNode responseContent = createdResponse.path("content");
        JsonNode responseSchema = responseContent.has("application/json")
            ? responseContent.path("application/json").path("schema")
            : responseContent.path("*/*").path("schema");
        assertThat(responseSchema.path("$ref").asText("")).contains("CustomerResponse");
        assertThat(createdResponse.path("headers").has("Location")).isTrue();
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("409")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    @Test void documentsFindByIdOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = findByIdOperation(document);
        JsonNode parameter = findParameter(operation.path("parameters"), "id");

        assertThat(parameter.path("in").asText()).isEqualTo("path");
        assertThat(parameter.path("required").asBoolean(false)).isTrue();
        assertThat(parameter.path("schema").path("type").asText()).isEqualTo("string");
        assertThat(parameter.path("schema").path("format").asText()).isEqualTo("uuid");
        JsonNode response = operation.path("responses").path("200");
        JsonNode content = response.path("content");
        JsonNode media = content.has("application/json") ? content.path("application/json") : content.path("*/*");
        String responseReference = media.path("schema").path("$ref").asText("");
        assertThat(responseReference).contains("CustomerResponse");
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("404")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    @Test void documentsTheUpdateOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = updateOperation(document);
        JsonNode parameter = findParameter(operation.path("parameters"), "id");

        assertThat(parameter.path("in").asText()).isEqualTo("path");
        assertThat(parameter.path("required").asBoolean(false)).isTrue();
        assertThat(parameter.path("schema").path("type").asText()).isEqualTo("string");
        assertThat(parameter.path("schema").path("format").asText()).isEqualTo("uuid");

        JsonNode requestBody = operation.path("requestBody");
        assertThat(requestBody.isObject()).isTrue();
        String requestReference = requestBody.path("content").path("application/json").path("schema").path("$ref").asText("");
        assertThat(requestReference).contains("UpdateCustomerRequest");
        JsonNode requestSchema = document.path("components").path("schemas").path("UpdateCustomerRequest");
        assertThat(requestSchema.isObject()).isTrue();
        assertThat(requestSchema.path("properties").has("id")).isFalse();
        assertThat(requestSchema.path("properties").has("name")).isTrue();
        assertThat(requestSchema.path("properties").has("email")).isTrue();


        JsonNode response = operation.path("responses").path("200");
        JsonNode content = response.path("content");
        JsonNode media = content.has("application/json") ? content.path("application/json") : content.path("*/*");
        assertThat(media.path("schema").path("$ref").asText("")).contains("CustomerResponse");
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("404")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    @Test void documentsThePatchOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = patchOperation(document);
        JsonNode parameter = findParameter(operation.path("parameters"), "id");

        assertThat(parameter.path("in").asText()).isEqualTo("path");
        assertThat(parameter.path("required").asBoolean(false)).isTrue();
        assertThat(parameter.path("schema").path("type").asText()).isEqualTo("string");
        assertThat(parameter.path("schema").path("format").asText()).isEqualTo("uuid");

        JsonNode requestBody = operation.path("requestBody");
        assertThat(requestBody.isObject()).isTrue();
        String requestReference = requestBody.path("content").path("application/json").path("schema").path("$ref").asText("");
        assertThat(requestReference).contains("PatchCustomerRequest");
        JsonNode requestSchema = document.path("components").path("schemas").path("PatchCustomerRequest");
        assertThat(requestSchema.isObject()).isTrue();
        assertThat(requestSchema.path("properties").has("id")).isFalse();
        assertThat(requestSchema.path("properties").has("name")).isTrue();
        assertThat(requestSchema.path("properties").has("email")).isTrue();


        JsonNode response = operation.path("responses").path("200");
        JsonNode content = response.path("content");
        JsonNode media = content.has("application/json") ? content.path("application/json") : content.path("*/*");
        assertThat(media.path("schema").path("$ref").asText("")).contains("CustomerResponse");
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("404")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    @Test void documentsTheDeleteOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = deleteOperation(document);
        JsonNode parameter = findParameter(operation.path("parameters"), "id");

        assertThat(parameter.path("in").asText()).isEqualTo("path");
        assertThat(parameter.path("required").asBoolean(false)).isTrue();
        assertThat(parameter.path("schema").path("type").asText()).isEqualTo("string");
        assertThat(parameter.path("schema").path("format").asText()).isEqualTo("uuid");

        assertThat(operation.path("responses").has("204")).isTrue();
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("404")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    @Test void documentsDeletedQueryOperations() throws Exception {
        JsonNode document = document();
        JsonNode operation = deletedQueryOperation(document);
        assertThat(findParameter(operation.path("parameters"), "filter").path("in").asText()).isEqualTo("query");
        JsonNode response = operation.path("responses").path("200");
        JsonNode schema = response.path("content").path("*/*").path("schema");
        assertThat(schema.path("$ref").asText("")).contains("CustomerTombstonePageResponse");
    }

    @Test void documentsDeletedByIdOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = deletedByIdOperation(document);
        assertThat(operation.path("responses").path("200").path("content").path("*/*").path("schema").path("$ref").asText(""))
            .contains("CustomerTombstoneResponse");
        assertThat(operation.path("responses").has("404")).isTrue();
    }

    @Test void documentsRestoreOperation() throws Exception {
        JsonNode document = document();
        JsonNode operation = restoreOperation(document);
        assertThat(operation.path("responses").has("204")).isTrue();
        assertThat(operation.path("responses").has("400")).isTrue();
        assertThat(operation.path("responses").has("404")).isTrue();
        assertThat(operation.path("responses").has("409")).isTrue();
        assertThat(operation.path("responses").has("500")).isTrue();
    }

    private JsonNode document() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/v3/api-docs")).GET().build();
        HttpResponse<String> response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        return new ObjectMapper().readTree(response.body());
    }

    private JsonNode operation(JsonNode document) {
        assertThat(document.path("paths").has("/customers")).isTrue();
        assertThat(document.path("paths").path("/customers").has("get")).isTrue();
        return document.path("paths").path("/customers").path("get");
    }

    private JsonNode createOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers")).isTrue();
        assertThat(document.path("paths").path("/customers").has("post")).isTrue();
        return document.path("paths").path("/customers").path("post");
    }

    private JsonNode findByIdOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/{id}")).isTrue();
        assertThat(document.path("paths").path("/customers/{id}").has("get")).isTrue();
        return document.path("paths").path("/customers/{id}").path("get");
    }

    private JsonNode updateOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/{id}")).isTrue();
        assertThat(document.path("paths").path("/customers/{id}").has("put")).isTrue();
        return document.path("paths").path("/customers/{id}").path("put");
    }

    private JsonNode deleteOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/{id}")).isTrue();
        assertThat(document.path("paths").path("/customers/{id}").has("delete")).isTrue();
        return document.path("paths").path("/customers/{id}").path("delete");
    }

    private JsonNode deletedQueryOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/deleted")).isTrue();
        return document.path("paths").path("/customers/deleted").path("get");
    }

    private JsonNode deletedByIdOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/deleted/{id}")).isTrue();
        return document.path("paths").path("/customers/deleted/{id}").path("get");
    }

    private JsonNode restoreOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/{id}/restore")).isTrue();
        return document.path("paths").path("/customers/{id}/restore").path("post");
    }

    private JsonNode patchOperation(JsonNode document) {
        assertThat(document.path("paths").has("/customers/{id}")).isTrue();
        assertThat(document.path("paths").path("/customers/{id}").has("patch")).isTrue();
        return document.path("paths").path("/customers/{id}").path("patch");
    }

    private static JsonNode resolveSchema(JsonNode document, JsonNode schema) {
        String reference = schema.path("$ref").asText("");
        if (reference.isBlank()) return schema;
        String name = reference.substring(reference.lastIndexOf('/') + 1);
        return document.path("components").path("schemas").path(name);
    }

    private static JsonNode findParameter(JsonNode parameters, String name) {
        for (JsonNode parameter : parameters) if (name.equals(parameter.path("name").asText())) return parameter;
        throw new AssertionError("Parameter '" + name + "' was not documented.");
    }
}
