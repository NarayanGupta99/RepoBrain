package devpilot.backend.services.github;

import lombok.RequiredArgsConstructor;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GithubApiClient {
    private static final String API_BASE = "https://api.github.com";

    private final RestClient.Builder restClientBuilder;

    private static final ParameterizedTypeReference<List<Map<String, Object>>> LIST_MAP =  //parameterizedtypereference is used to store the generic type info of the incoming response..
            new ParameterizedTypeReference<>() {//like kis datatype ka list return ho rha hai usko store krta h
            };

    private static final ParameterizedTypeReference<Map<String, Object>> MAP =
            new ParameterizedTypeReference<>() {
            };

    //authorization part with github and some header checks and creating html client
    private RestClient client(String accessToken) {
        return restClientBuilder
                .baseUrl(API_BASE)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .defaultHeader(HttpHeaders.ACCEPT, "application/vnd.github+json")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .defaultHeader(HttpHeaders.USER_AGENT, "DevPilot")
                .build();
    }

    //in this we fetch repositories in pages like each page contains a 100 repository

    public List<Map<String, Object>> listUserRepos(String accessToken) {
        List<Map<String, Object>> all = new ArrayList<>();  //stores all the repository
        int page = 1;

        while (page <= 10) {
            final int currentPage = page;

            List<Map<String, Object>> pageRepos = client(accessToken)
                    .get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/user/repos")
                            .queryParam("affiliation", "owner,collaborator,organization_member")
                            .queryParam("sort", "updated")
                            .queryParam("per_page", 100) //only 100 repo are fetched each time
                            .queryParam("page", currentPage)
                            .build())
                    .retrieve()
                    .body(LIST_MAP); //converts json to  list_map parameterizedtypereference

            if (pageRepos == null || pageRepos.isEmpty()) {
                break;
            }

            all.addAll(pageRepos);

            if (pageRepos.size() < 100) {
                break;
            }

            page++;
        }

        return all;
    }

    //to get file content and folder structure mainly the code base
    public Map<String, Object> getRepoTree(
            String accessToken,
            String owner,
            String repo,
            String branch) {

        return client(accessToken)
                .get()
                .uri("/repos/{owner}/{repo}/git/trees/{branch}?recursive=1",   //here the recursive=1 represent that like in everyfolder structure it goes inside n inside fetch all the files
                        owner, repo, branch)
                .retrieve()
                .body(MAP);
    }



    public String getFileContent(String accessToken, String owner, String repo, String path) {

        Map<String, Object> body = client(accessToken)
                .get()
                .uri("/repos/{owner}/{repo}/contents/{path}", owner, repo, path)
                .retrieve()
                .body(MAP);

        if (body == null) {
            return null;
        }

        Object encoding = body.get("encoding");
        Object content = body.get("content");

        if (content == null) {
            return null;
        }

        if ("base64".equals(String.valueOf(encoding))) {
            String raw = String.valueOf(content).replaceAll("\\s", "");
            return new String(Base64.getDecoder().decode(raw), StandardCharsets.UTF_8);
        }

        return String.valueOf(content);
    }


}
