package devpilot.backend.dto.responsedto;



import devpilot.backend.entity.MessageRole;
import org.springframework.messaging.Message;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ChatMessageResponse(
        UUID id,
        MessageRole role,
        String content,
        List<CitationDto> citations,
        Instant createdAt) {
}
