package devpilot.backend.services.ai;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Adapts Cloudflare's native text embedding API to Spring AI.
 * No OpenAI SDK or token-usage field is needed.
 */
public final class CloudflareEmbeddingModel implements EmbeddingModel {

    public static final String MODEL_ID = "@cf/qwen/qwen3-embedding-0.6b";
    public static final int DIMENSIONS = 1024;

    private final RestClient restClient;
    private final URI endpoint;
    private final int batchSize;

    public CloudflareEmbeddingModel(RestClient restClient, URI endpoint, int batchSize) {
        this.restClient = Objects.requireNonNull(restClient, "restClient");
        this.endpoint = Objects.requireNonNull(endpoint, "endpoint");
        if (batchSize < 1) {
            throw new IllegalArgumentException("Cloudflare batch size must be positive");
        }
        this.batchSize = batchSize;
    }

    @Override
    public float[] embed(Document document) {
        // Store file metadata in pgvector, but embed only the source code itself.
        return embed(Objects.requireNonNull(document, "document").getText());
    }

    @Override
    public int dimensions() {
        // Avoid a network request solely to look up the dimension.
        return DIMENSIONS;
    }

    @Override
    public EmbeddingResponse call(EmbeddingRequest request) {
        Objects.requireNonNull(request, "request");

        // This adapter deliberately supports one fixed model and dimension.
        var options = request.getOptions();
        if (options != null) {
            if (options.getModel() != null && !options.getModel().isBlank()
                    && !MODEL_ID.equals(options.getModel())) {
                throw new IllegalArgumentException("Unsupported embedding model");
            }
            if (options.getDimensions() != null && options.getDimensions() != DIMENSIONS) {
                throw new IllegalArgumentException("Expected 1024 embedding dimensions");
            }
        }

        List<String> texts = List.copyOf(request.getInstructions());
        if (texts.isEmpty()) {
            return new EmbeddingResponse(List.of());
        }

        List<Embedding> embeddings = new ArrayList<>(texts.size());

        // Enforce the batch limit even when an IndexingService batch exceeds it.
        for (int start = 0; start < texts.size(); start += batchSize) {
            int end = Math.min(start + batchSize, texts.size());
            List<String> batch = texts.subList(start, end);
            CloudflareResponse response = requestBatch(batch);

            List<float[]> vectors = validateAndConvert(response, batch.size());
            for (int i = 0; i < vectors.size(); i++) {
                // Index relative to the ORIGINAL request, not the HTTP sub-batch.
                embeddings.add(new Embedding(vectors.get(i), start + i));
            }
        }

        // Do not invent usage metadata: Cloudflare's native API need not return it.
        return new EmbeddingResponse(embeddings);
    }

    private CloudflareResponse requestBatch(List<String> texts) {
        try {
            return restClient.post()
                    .uri(endpoint)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(Map.of("text", texts))
                    .retrieve()
                    .body(CloudflareResponse.class);
        } catch (RestClientResponseException ex) {
            // Do not log headers, raw request/response bodies or private source code.
            int status = ex.getStatusCode().value();
            String hint = switch (status) {
                case 401, 403 -> "Check the Workers AI API token and account permissions.";
                case 404 -> "Check the Cloudflare account ID and model endpoint.";
                case 429 -> "Check the Workers AI rate limit or quota.";
                default -> "Check the Workers AI service and request size.";
            };
            throw new IllegalStateException("Cloudflare embedding HTTP " + status + ". " + hint);
        } catch (RestClientException ex) {
            throw new IllegalStateException(
                    "Cloudflare embedding request or JSON decoding failed: "
                            + ex.getClass().getSimpleName());
        }
    }

    private static List<float[]> validateAndConvert(CloudflareResponse response, int expectedCount) {
        if (response == null || !Boolean.TRUE.equals(response.success())) {
            List<Integer> codes = response == null || response.errors() == null
                    ? List.of()
                    : response.errors().stream().filter(Objects::nonNull)
                        .map(CloudflareError::code).filter(Objects::nonNull).toList();
            throw new IllegalStateException("Cloudflare embedding failed; error codes: " + codes);
        }

        if (response.result() == null || response.result().data() == null) {
            throw new IllegalStateException("Cloudflare response is missing result.data");
        }

        List<List<Float>> data = response.result().data();
        if (data.size() != expectedCount) {
            throw new IllegalStateException("Cloudflare returned " + data.size()
                    + " vectors for " + expectedCount + " input texts");
        }

        List<Integer> shape = response.result().shape();
        if (shape != null && !shape.equals(List.of(expectedCount, DIMENSIONS))) {
            throw new IllegalStateException("Unexpected Cloudflare embedding shape: " + shape);
        }

        List<float[]> vectors = new ArrayList<>(expectedCount);
        for (List<Float> row : data) {
            if (row == null || row.size() != DIMENSIONS) {
                throw new IllegalStateException("Expected a 1024-dimensional embedding");
            }

            float[] vector = new float[DIMENSIONS];
            for (int i = 0; i < DIMENSIONS; i++) {
                Float value = row.get(i);
                if (value == null || !Float.isFinite(value)) {
                    throw new IllegalStateException("Cloudflare returned an invalid vector value");
                }
                vector[i] = value;
            }
            vectors.add(vector);
        }

        return vectors;
    }

    // Only the required fields are mapped; other provider metadata is ignored.
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CloudflareResponse(Boolean success, CloudflareResult result,
                                     List<CloudflareError> errors) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CloudflareResult(List<List<Float>> data, List<Integer> shape) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CloudflareError(Integer code) {}
}
