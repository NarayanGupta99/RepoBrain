package devpilot.backend.controller;

import devpilot.backend.dto.responsedto.UserResponse;
import devpilot.backend.entity.User;
import devpilot.backend.security.AppUserPrincipal;
import devpilot.backend.security.CurrentUser;
import devpilot.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

   private final CurrentUser currentUser;

    public AuthController(CurrentUser currentUser) {
        this.currentUser = currentUser;
    }

        @GetMapping("/login")
        public Map<String, String> login(){
            return Map.of("url","/oauth2/authorization/github");
        }

        @GetMapping("/me")
        public ResponseEntity<UserResponse> me(){
            AppUserPrincipal principal = currentUser.require();
            User user = principal.getUser();
            return ResponseEntity.ok(new UserResponse(
                    user.getId(),
                    user.getGithubId(),
                    user.getGithubUsername(),
                    user.getDisplayName(),
                    user.getAvatarUrl()
            ));
    }
}
