package devpilot.backend;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;

//@Component
@RequiredArgsConstructor
public class EmbeddingTest implements CommandLineRunner {

    private final EmbeddingModel embeddingModel;

    @Override
    public void run(String... args) {

        System.out.println("===== EMBEDDING TEST =====");

        System.out.println("Provider: "
                + embeddingModel.getClass().getSimpleName());

        long start = System.currentTimeMillis();

        float[] embedding = embeddingModel.embed(
                "Spring Boot authentication using JWT"
        );

        long end = System.currentTimeMillis();

        System.out.println("Dimensions: " + embedding.length);

        System.out.println("Response time: "
                + (end - start) + " ms");

        System.out.println("First 10 values: "
                + Arrays.toString(Arrays.copyOf(embedding, 10)));

        System.out.println("===== TEST COMPLETED =====");
    }
}