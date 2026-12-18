# DevPilot — Frontend

React (Vite) frontend for **DevPilot**, a RAG-based GitHub chat bot backed by a
Spring Boot server. Users sign in with GitHub OAuth2, see the repos they can
access, index them, and chat with the codebase (answers include file citations).

> This folder only contains the frontend. The Spring Boot API lives one level up
> in `backend/` (the project marked `backend` on your Desktop).

---

## Tech stack

- React 18 + Vite 5 (JavaScript, no TypeScript)
- React Router 6
- lucide-react (icons)
- react-markdown + remark-gfm + rehype-highlight (renders assistant answers with
  GitHub-flavoured markdown and highlighted code blocks)
- The backend is called through a Vite dev proxy so the whole app shares one
  origin — this also makes the backend's `SameSite=Lax` session cookie work
  without extra CORS setup.

## Project structure

```
frontend/
├─ index.html
├─ vite.config.js          # dev server on :3000, proxies /api /oauth2 /login -> :8080
├─ src/
│  ├─ main.jsx
│  ├─ App.jsx              # routes + providers
│  ├─ api/
│  │  ├─ client.js         # fetch wrapper (credentials, error normalisation)
│  │  ├─ auth.js           # /api/auth/*
│  │  ├─ repos.js          # /api/repos/*
│  │  └─ chat.js           # /api/chat/* incl. SSE stream parser
│  ├─ context/AuthContext.jsx
│  ├─ pages/
│  │  ├─ LoginPage.jsx
│  │  ├─ CallbackPage.jsx  # GitHub OAuth success redirect target
│  │  └─ DashboardPage.jsx # repos + polling + layout
│  ├─ features/
│  │  ├─ RepoSidebar.jsx   # repo list, index badge (progress)
│  │  ├─ RepoDetail.jsx    # repo header + ready/not-ready states
│  │  ├─ ChatPanel.jsx     # sessions, messages, streaming orchestration
│  │  ├─ SessionList.jsx
│  │  ├─ MessageList.jsx / MessageBubble.jsx
│  │  ├─ CitationsList.jsx
│  │  └─ ChatInput.jsx
│  ├─ components/          # Loader, Toast, ProtectedRoute, Logo
│  └─ styles/global.css
```

## Prerequisites

- Node.js 18+ (tested with Node 24 / npm 11)
- The Spring Boot backend running on `http://localhost:8080` (with Postgres via
  `docker-compose.yml` from the project root, and `GEMINI_API_KEY` set).
- GitHub OAuth app configured in the backend (client id/secret) with the
  **Authorization callback URL** pointing to the backend's
  `http://localhost:8080/login/oauth2/code/github`.

## Running

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The Vite proxy forwards `/api`, `/oauth2` and
`/login` to the backend at `http://localhost:8080` (override with
`VITE_BACKEND_PROXY_TARGET`).

The backend's default `app.frontend-url` is `http://localhost:3000`, which is
why the dev server runs on port 3000 — after GitHub auth the backend redirects
to `http://localhost:3000/auth/callback`.

### If you run the backend elsewhere

Create `.env.local` (copy `.env.example`):

```bash
VITE_API_BASE_URL=http://localhost:8080
VITE_BACKEND_PROXY_TARGET=http://localhost:8080
```

Set `VITE_API_BASE_URL` and the app will call the backend directly (CORS is
already enabled on the backend for `http://localhost:3000`, with credentials).

## Build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the production build
```

---

## Backend API used by this frontend

| Frontend usage | Backend endpoint | Purpose |
| --- | --- | --- |
| `AuthContext` on load | `GET /api/auth/me` | Current user (`UserResponse`) |
| Login button | `GET /api/auth/login` → `/oauth2/authorization/github` | Start GitHub OAuth |
| GitHub OAuth | `/oauth2/**`, `/login/oauth2/**` | Handled by backend; redirects to `/auth/callback` |
| Logout | `POST /api/auth/logout` | Invalidates session cookie (204) |
| Sidebar list | `GET /api/repos?refresh=true` | Sync repos from GitHub |
| Polling while indexing | `GET /api/repos?refresh=false` | Refresh stored index progress |
| Index button | `POST /api/repos/{id}/index` | Start async indexing (202) |
| Repo status | `GET /api/repos/{id}/status` | Index status (used for reference) |
| Create chat | `POST /api/chat/sessions` | Body `{ repositoryId, title? }` |
| List chats | `GET /api/chat/sessions?repositoryId={id}` | Sessions for a repo |
| Messages | `GET /api/chat/sessions/{id}` | Message history |
| Send message | `POST /api/chat/sessions/{id}/messages` | SSE stream (see below) |

### SSE stream (`POST /api/chat/sessions/{id}/messages`)

The backend streams the answer as Server-Sent Events. `src/api/chat.js` read the
stream with `fetch` + `ReadableStream`, because `EventSource` cannot POST:

- `event: user_message` → `ChatMessageResponse` (persisted user message)
- `event: token` → JSON string (a token of the answer)
- `event: assistant_message` → full `ChatMessageResponse` with `citations`
- `event: done` → `[DONE]`

Citations are rendered as links to the source file on GitHub
(`{htmlUrl}/blob/{branch}/{path}#L{start}-L{end}`).

---

## Running the full stack

1. **Database** — start Postgres with pgvector:
   ```bash
   docker compose up -d postgres     # from the project root (C:\Users\...\Desktop\backend)
   ```
   (The Compose file now correctly mounts `docker/postgres/init.extensions.sql`,
   which creates the required `vector` / `hstore` / `uuid-ossp` extensions.)

2. **Backend** — from `backend/`:
   ```bash
   # required environment
   set GEMINI_API_KEY=your_key
   # optional overrides:
   set GITHUB_CLIENT_ID=...      # your GitHub OAuth App client id
   set GITHUB_CLIENT_SECRET=...
   .\mvnw.cmd spring-boot:run
   ```
   The backend starts on `http://localhost:8080`. Configure your GitHub OAuth
   App with the callback URL
   `http://localhost:8080/login/oauth2/code/github`.

3. **Frontend** — from `frontend/`:
   ```bash
   npm install
   npm run dev      # → http://localhost:3000
   ```

## Backend notes (fixes already applied)

The first pass at the frontend revealed several places where the Spring Boot
backend mixed up the **user id** and the **repository id**, which would have
broken indexing/chat. These were fixed in the backend (no frontend changes
needed):

1. `services/RepoService.java` → `toResponse(...)` and `status(...)` returned
   `repo.getUserId()` as the repository `id` — now return `repo.getId()`.
2. `services/ChatService.java` → `createSession(...)` saved sessions with
   `repositoryId(repo.getUserId())` — now saves `repositoryId(repo.getId())`,
   so session listing and message streaming find the right repository.
3. `services/ChatService.java` → `streamReply(...)` retrieved RAG context with
   `repo.getUserId()` — now uses `repo.getId()`, matching the `repoId`
   metadata used when chunks are embedded (see `CodeChunker`).
4. `config/SecurityConfig.java` → permitted `/api/auth/login-url` (typo); now
   permits the actual `/api/auth/login` endpoint.
5. `docker-compose.yml` → mounted the wrong file (`init-extensions.sql` was an
   empty directory; the real script is `init.extensions.sql`). Fixed.

---

## Feature checklist

- [x] GitHub OAuth2 login, callback handling, logout
- [x] Repo sync from GitHub, language/visibility/branch display
- [x] One-click indexing with live progress polling (no GitHub API spam)
- [x] Index status badges (Ready / Indexing / Failed / Not indexed)
- [x] Multiple chats per repo, session switching
- [x] Streaming answers with markdown + highlighted code blocks
- [x] Citations linked to the exact file/line on GitHub
- [x] Stop-generation, error toasts, empty states
