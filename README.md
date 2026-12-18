<div align="center">
  <img src="frontend/public/pilot.svg" width="64" alt="">
  <h1>RepoBrain</h1>
  <p><strong>Ask questions about a GitHub repository and trace the answers back to source files.</strong></p>
  <p>
    <a href="#workspace">Screenshots</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#tech-stack">Tech stack</a> ·
    <a href="#local-setup">Local setup</a> ·
    <a href="#troubleshooting">Troubleshooting</a>
  </p>
</div>

![DevPilot repository dashboard with a six-stage RAG pipeline, repository search, indexing status and pinned navigation](docs/screenshots/dashboard.jpg)

RepoBrain is the codebase behind **DevPilot**, the name you’ll see in the interface. Sign in with GitHub, choose a repository, and index its source files. When you ask a question, the backend retrieves relevant code from that repository and streams an answer with expandable sources.

For example, try asking **“Where is the current user authenticated, and how does the controller get their identity?”** Open the cited files to check the explanation against the implementation.

## Workspace

| GitHub sign-in | Repository chat |
| --- | --- |
| [![Light theme with the GitHub sign-in button](docs/screenshots/login.jpg)](docs/screenshots/login.jpg) | [![Dark chat workspace with a question box and suggested prompts](docs/screenshots/chat.jpg)](docs/screenshots/chat.jpg) |
| Connect your GitHub account and switch themes. | Start a conversation, trace an entry point, or explore the architecture. |

- **Find a repository** with search, filters, pinned items, and grid or list views.
- **Follow indexing** through progress indicators and the interactive retrieval pipeline.
- **Review answers** with streamed Markdown, highlighted code blocks, copy controls, and file citations. Line ranges appear when available.
- **Resume work** from saved chat sessions or use focus mode for longer conversations.

## Architecture

The [React client](frontend/src) talks to a [Spring Boot API](backend/src/main/java/devpilot/backend). Retrieval-augmented generation (RAG) runs in two phases. Indexing prepares the code for search, then retrieval selects context for each question.

```mermaid
flowchart TD
    UI["React workspace"] -->|GitHub sign-in and API requests| API["Spring Boot"]
    API <-->|OAuth and repository access| GH["GitHub"]
    API -->|Index repository| I["Filter files and split code"]
    I -->|Code chunks| E["Cloudflare Workers AI · Qwen3"]
    E -->|Chunk vectors| DB[("PostgreSQL + pgvector")]
    API -->|Question| E
    E -->|Query vector| R["Search the selected repository"]
    R <-->|Cosine similarity| DB
    R -->|Question and matching code| G["Google Gemini"]
    G -->|Generated tokens| S["Spring SSE stream"]
    S -->|Answer and source citations| UI
    S -->|Save the reply| DB
```

**Indexing.** The [indexer](backend/src/main/java/devpilot/backend/services/indexing/IndexingService.java) reads the GitHub file tree, filters eligible files, and splits code into chunks with repository and file metadata. [Qwen3](backend/src/main/java/devpilot/backend/services/ai/CloudflareEmbeddingModel.java) produces 1,024-dimensional vectors. PostgreSQL stores them in a pgvector HNSW index.

**Answering.** The [retriever](backend/src/main/java/devpilot/backend/services/ai/CodeContextRetriever.java) filters by repository ID and requests up to eight matching chunks. Gemini receives the question and retrieved text. The [stream handler](backend/src/main/java/devpilot/backend/services/ai/ChatStreamHandler.java) sends tokens over Server-Sent Events (SSE), saves the reply, and returns the final message with citations.

> [!IMPORTANT]
> GitHub sign-in requests `read:user` and `repo` access. Cloudflare processes code chunks and questions, and Google processes questions and retrieved code. Only index repositories you’re authorized to share with these providers.

## Tech stack

| Layer | Implementation |
| --- | --- |
| Frontend | React 18, JavaScript, Vite 5, React Router, Lucide |
| Answer rendering | React Markdown, remark-gfm, rehype-highlight |
| API and authentication | Java 21, Spring Boot 4.2, Spring MVC, Spring Security OAuth2 |
| AI | Spring AI 2.1, Cloudflare Workers AI `@cf/qwen/qwen3-embedding-0.6b`, Google Gemini |
| Storage | PostgreSQL 16, pgvector, Spring Data JPA |
| Local development | Docker Compose, Maven Wrapper, npm |

## Local setup

Install Git, a JDK compatible with Java 21, Node.js 22 or 24 with npm, and Docker with Compose v2. Set `JAVA_HOME` to your JDK. The repository includes the Maven Wrapper.

### 1. Clone and start PostgreSQL

```sh
git clone https://github.com/NarayanGupta99/RepoBrain.git
cd RepoBrain
docker compose up -d postgres
docker compose ps
```

Wait for `postgres` to show **healthy**. [Compose](docker-compose.yml) starts the database on `localhost:5433` and runs the [extension setup](docker/postgres/init.extensions.sql) when it first creates the data volume. The API and frontend run separately.

### 2. Configure credentials

Create a [GitHub OAuth App](https://github.com/settings/applications/new) with these local URLs.

| Setting | Value |
| --- | --- |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:8080/login/oauth2/code/github` |

Copy [backend/.env.example](backend/.env.example) to `backend/.env.local`. Fill in all seven required values.

| Variable | What to supply |
| --- | --- |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Credentials from the GitHub OAuth App |
| `GEMINI_API_KEY` | A [Google AI Studio key](https://aistudio.google.com/app/apikey) with access to the configured chat model |
| `CLOUDFLARE_ACCOUNT_ID` | The 32-character hexadecimal account ID from the [Cloudflare dashboard](https://dash.cloudflare.com/) |
| `CLOUDFLARE_API_TOKEN` | An API token authorized to run Workers AI models in that account |
| `TOKEN_ENCRYPTOR_PASSWORD` | A unique random password for encrypting stored GitHub tokens |
| `TOKEN_ENCRYPTOR_SALT` | A random hexadecimal salt of at least 8 bytes |

For a new database, run this command twice. Use the first output as the password and the second as the salt.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep the encryption values stable across restarts so existing tokens remain readable. Keep secrets in the ignored backend file. Variables prefixed with `VITE_` are visible to the browser.

### 3. Start the API

From the repository root, choose the commands for your shell.

**Windows PowerShell**

```powershell
cd backend
.\run-backend.ps1
```

**macOS or Linux with Bash**

```bash
cd backend
while IFS= read -r line || [[ -n "$line" ]]; do
  line=${line%$'\r'}
  [[ $line =~ ^[A-Z_][A-Z0-9_]*= ]] && export "$line"
done < .env.local
sh ./mvnw spring-boot:run
```

Use plain `NAME=value` lines without surrounding quotes for the Bash commands. The API listens on port `8080`. The database defaults in [application.properties](backend/src/main/resources/application.properties) match the local Compose service.

### 4. Start the frontend

Open a second terminal at the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The [Vite proxy](frontend/vite.config.js) forwards API and OAuth requests to Spring Boot. The default setup needs no frontend environment file.

### 5. Try your first question

1. Select **Continue with GitHub**, then **Sync GitHub**.
2. Choose a small repository and select **Index repository**.
3. When its status becomes **Ready**, open the chat and ask which file starts the application.
4. Expand **Sources** under the answer and follow a file link to GitHub.

## Development checks

Run these commands from `frontend/` after installing dependencies.

```sh
npm test
npm run build
```

The tests cover SSE parsing, citations, repository filters, and progress reporting. The production build goes to `frontend/dist/`. To check Java compilation without starting the services, run `./mvnw.cmd compile` in PowerShell or `sh ./mvnw compile` in Bash from `backend/`.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| GitHub redirects to the wrong page | Register the callback on port `8080`. Use `localhost` consistently in both URLs. |
| The API cannot connect to PostgreSQL | Run `docker compose ps` at the repository root. Check that host port `5433` is available. |
| Indexing fails | Check the backend log for GitHub access errors, the Cloudflare account ID, and Workers AI permissions. |
| Indexing succeeds but chat fails | Check the Gemini key and access to the model configured in `application.properties`. |

To stop local development, press **Ctrl+C** in both application terminals and run `docker compose stop postgres` from the repository root. This preserves the database volume.
