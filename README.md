# CrewAI Business Agent System

A production-oriented, single-tenant AI operations workspace for small businesses
and agencies. It combines a protected Next.js dashboard with FastAPI, CrewAI,
OpenAI embeddings, and persistent ChromaDB retrieval.

## Product Capabilities

- Upload and index PDF, TXT, and DOCX business documents.
- Ask source-grounded questions with relevance references.
- Score and route leads with structured CRM-ready fields.
- Generate reviewed proposals and client email drafts.
- Keep backend credentials server-side through a Next.js API gateway.
- Protect the workspace with a signed HttpOnly admin session.
- Trace requests with request IDs, structured logs, rate limits, and health checks.

## Architecture

```text
Browser
  -> Next.js dashboard and signed workspace session
  -> allowlisted /api/backend gateway
  -> private FastAPI service with API-key protection
  -> CrewAI workflows + OpenAI
  -> persistent ChromaDB and upload volumes
```

The provided deployment is intended for one business workspace. Multi-tenant
identity, per-tenant vector collections, billing, and distributed job execution
are deliberately outside this baseline.

## Local Development

Requirements:

- Python 3.11 or 3.12
- Node.js 22
- An OpenAI API key

Backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
# Set OPENAI_API_KEY in backend/.env or the project-root .env
uvicorn app.main:app --reload
```

Frontend:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The frontend uses its same-origin gateway at
`/api/backend`; FastAPI remains at `http://127.0.0.1:8000`.

Run every local check:

```powershell
.\scripts\check.ps1
```

## Production With Docker Compose

1. Copy `.env.example` to `.env`.
2. Set the OpenAI key and three different high-entropy credentials.
3. Set `NEXT_PUBLIC_APP_URL` to the public HTTPS URL.
4. Start the stack.

Generate service and session secrets in PowerShell:

```powershell
[Convert]::ToHexString(
  [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
)
```

Run:

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f
```

Only Next.js is publicly exposed on port `3000`. FastAPI binds to loopback on
port `8000`, uses an internal API key, and is also reachable by the frontend over
the private Compose network. ChromaDB and uploaded documents use named volumes.

Stop without deleting data:

```powershell
docker compose down
```

## Production Controls

- Signed, expiring, HttpOnly workspace sessions
- Server-only FastAPI credential
- Strict backend route allowlist
- File extension, signature, archive, and size validation
- Request and workflow concurrency limits
- Rate limiting for a single API instance
- Trusted host and explicit CORS configuration
- Security headers and disabled search indexing
- Liveness and dependency-aware readiness endpoints
- JSON production logs with request correlation IDs
- Explicit LLM timeouts and disabled CrewAI sharing, tracing, and telemetry
- Non-root containers, health checks, persistent volumes, and CI

See [SECURITY.md](SECURITY.md) before public deployment.

## Operations

- Liveness: `GET /health/live`
- Readiness: `GET /health/ready`
- Compatibility health endpoint: `GET /health`
- Backend logs include `request_id`; API errors return the same reference.
- Back up both `crewai_uploads` and `crewai_chroma` volumes together.
- Do not expose Chroma's separate HTTP server; this build uses embedded Chroma only.
- For multiple backend replicas, move rate limiting to Redis or an API gateway
  and replace local ChromaDB with a vector service designed for concurrency.

## Verification

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q

cd ..\frontend
npm run lint
npm run typecheck
npm run build
```
