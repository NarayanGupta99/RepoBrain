package devpilot.backend.repository;

import devpilot.backend.entity.ChatMessage;
import devpilot.backend.services.ai.ChatStreamHandler;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {


    List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(UUID sessionId);
}
