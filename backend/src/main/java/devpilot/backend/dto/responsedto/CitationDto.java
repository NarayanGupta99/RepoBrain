package devpilot.backend.dto.responsedto;

public record CitationDto(
        String filePath,
        Integer startLine,
        Integer endLine,
        String language
) {
}
