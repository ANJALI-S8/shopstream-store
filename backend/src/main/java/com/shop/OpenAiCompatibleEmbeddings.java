
package com.shop;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.util.*;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class OpenAiCompatibleEmbeddings implements EmbeddingProvider {

    private final RestClient http;
    private final String key;
    private final String model;

    OpenAiCompatibleEmbeddings(
            @Value("${embedding.base-url}") String url,
            @Value("${embedding.api-key}") String key,
            @Value("${embedding.model}") String model) {

        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(30));

        this.http = RestClient.builder()
                .baseUrl(url)
                .requestFactory(factory)
                .build();

        this.key = key;
        this.model = model;
    }

    @Override
    public List<float[]> embed(List<String> texts) {

        if (key.isBlank()) {
            throw new IllegalStateException("EMBEDDING_API_KEY not set");
        }

        List<float[]> output = new ArrayList<>();

        for (String text : texts) {

            Map<String, Object> request = Map.of(
                    "content",
                    Map.of(
                            "parts",
                            List.of(Map.of("text", text))
                    )
            );

            JsonNode response = http.post()
                    .uri("/models/" + model + ":embedContent")
                    .header("x-goog-api-key", key)
                    .body(request)
                    .retrieve()
                    .body(JsonNode.class);

            JsonNode values = response.path("embedding").path("values");

            if (!values.isArray() || values.isEmpty()) {
                throw new IllegalStateException("Invalid Gemini embedding response");
            }

            float[] vector = new float[values.size()];

            for (int i = 0; i < vector.length; i++) {
                vector[i] = (float) values.get(i).asDouble();
            }

            output.add(vector);
        }

        return output;
    }
}
