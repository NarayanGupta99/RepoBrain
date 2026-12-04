package devpilot.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(name="users")
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name= "github_id", unique = true ,  nullable = false)
    private Long githubId;

    @Column(name = "github_username", unique = true, nullable = false , length = 100)
    private String githubUsername;

    @Column(name = "display_name" , unique = true, nullable = false , length = 200)
    private String displayName;

    @Column(name = "avatar_url",length = 500)
    private String avatarUrl;

    @Column(name = "access_token", columnDefinition = "TEXT")
    private String accessToken;

    @Column(name = "token_scope",length = 500)
    private String tokenScopes;

    @Column(name = "created_At", nullable = false , updatable = false)
    private Instant createdAt;

    @PrePersist  //automatically triggers
    private void OnCreate(){
        if(createdAt == null){
            createdAt = Instant.now();
        }
    }


}
