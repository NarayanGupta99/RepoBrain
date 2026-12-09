package devpilot.backend.services.indexing;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

import devpilot.backend.services.ai.RagSettings;
import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class CodeChunker {

    private final TokenTextSplitter splitter;   //for large texts into smaller chunking tokens
    private final CodeFileFilter fileFilter;

    public CodeChunker(
            @Value("${app.indexing.chunk-size:800}") int chunkSize,
            CodeFileFilter fileFilter) {

        // Spring AI splits by tokens; ~4 characters per token is a reasonable default for code.
        int chunkTokens = Math.max(50, chunkSize / 4);  //an approximation such that chunk size never goes below 50

        this.splitter = TokenTextSplitter.builder()
                .withChunkSize(chunkTokens)
                .build();

        this.fileFilter = fileFilter;
    }

    public List<Document> chunkFile(String repoId,
                                    String filePath,
                                    String content) {

        if (content == null || content.isBlank()) {
            return List.of();
        }

        ///calls CodeFileFilter class  method  filePath = src/main/java/UserService.java
        String language = fileFilter.detectLanguage(filePath);

        String header = "// File: " + filePath + "\n";   /// File: src/main/java/UserService.java it creates something like this

        Document source = new Document(
                header + content,
                baseMetadata(repoId, filePath, language)
        );

        List<Document> split = splitter.apply(List.of(source));

        return IntStream.range(0, split.size())   ///generates the number from 0 to n-1 size
                .mapToObj(i -> withChunkIndex(
                        split.get(i), repoId, filePath, language, i
                ))
                .toList();
    }

    ///it is there to index the chunks and can be retrieved for user's request
    private static Map<String, Object> baseMetadata(
            String repoId, String filePath, String language) {

        Map<String, Object> metadata = new HashMap<>();

        metadata.put(RagSettings.METADATA_REPO_ID, repoId);

        return metadata;
    }
    private static Document withChunkIndex(
            Document chunk,
            String repoId,
            String filePath,
            String language,
            int chunkIndex) {

        Map<String, Object> metadata = new HashMap<>(chunk.getMetadata());

        metadata.put(RagSettings.METADATA_REPO_ID, repoId);
        metadata.put("filePath", filePath);
        metadata.put("language", language);
        metadata.put("chunkIndex", chunkIndex);

        return new Document(chunk.getText(), metadata);
    }
}