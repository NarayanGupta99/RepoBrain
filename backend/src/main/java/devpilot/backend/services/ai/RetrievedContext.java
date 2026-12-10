package devpilot.backend.services.ai;

import devpilot.backend.dto.responsedto.CitationDto;

import java.util.List;

public record RetrievedContext(
        List<CitationDto> citation,
        String contextText) {
}
