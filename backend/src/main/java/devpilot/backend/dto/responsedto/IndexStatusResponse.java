package devpilot.backend.dto.responsedto;

import devpilot.backend.entity.IndexStatus;

import java.time.Instant;
import java.util.UUID;

public record IndexStatusResponse (
        UUID Id,
        IndexStatus indexStatus,
        int filesTotal,
        int filesProcessed,
        int chunks,
        Instant indexedAt,
        String errorMessage){

}
