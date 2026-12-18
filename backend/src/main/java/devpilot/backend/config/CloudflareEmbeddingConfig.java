package devpilot.backend.config;

import devpilot.backend.services.ai.CloudflareEmbeddingModel;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;

@Configuration(proxyBeanMethods = false)
public class CloudflareEmbeddingConfig {

    @Bean
    public EmbeddingModel embeddingModel(
            @Value("${app.cloudflare.account-id}") String accountId,
            @Value("${app.cloudflare.api-token}") String apiToken,
            @Value("${app.cloudflare.batch-size:16}") int batchSize) {

        if (!accountId.matches("[0-9a-fA-F]{32}")) {
            throw new IllegalArgumentException("CLOUDFLARE_ACCOUNT_ID must be 32 hex characters");
        }
        if (apiToken.isBlank() || apiToken.contains("${")) {
            throw new IllegalArgumentException("CLOUDFLARE_API_TOKEN is not configured");
        }

        URI endpoint = URI.create(
                "https://api.cloudflare.com/client/v4/accounts/"
                + accountId + "/ai/run/" + CloudflareEmbeddingModel.MODEL_ID);

        var httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();

        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(90));

        // Dedicated client: do not share these credentials with the GitHub client.
        RestClient restClient = RestClient.builder()
                .requestFactory(factory)
                .defaultHeaders(headers -> headers.setBearerAuth(apiToken))
                .build();

        return new CloudflareEmbeddingModel(restClient, endpoint, batchSize);
    }
}
