package io.github.jtsato.customerorderservice.smoke;

import static org.assertj.core.api.Assertions.assertThat;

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
class CustomerCorsSmokeTests {
    @LocalServerPort
    private int port;

    @Test
    void preflightAllowsConfiguredOrigin() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(
            URI.create("http://localhost:" + port + "/customers")
        ).header("Origin", "http://localhost:3000")
            .header("Access-Control-Request-Method", "GET")
            .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
            .build();

        HttpResponse<String> response = HttpClient.newHttpClient().send(
            request,
            HttpResponse.BodyHandlers.ofString()
        );

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Access-Control-Allow-Origin"))
            .contains("http://localhost:3000");
        assertThat(response.headers().firstValue("Access-Control-Allow-Methods"))
            .hasValueSatisfying(methods -> assertThat(methods).contains("GET"));
        assertThat(response.headers().firstValue("Access-Control-Allow-Credentials"))
            .isEmpty();
    }
}
