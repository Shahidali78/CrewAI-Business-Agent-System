# CrewAI Business Agent System - Backend

FastAPI service for document ingestion, source-grounded Q&A, lead qualification,
proposal generation, and structured automation outputs.

## Runtime

- Python 3.11 or 3.12
- FastAPI and Uvicorn
- CrewAI with configurable OpenAI models
- Persistent ChromaDB with OpenAI embeddings

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `OPENAI_API_KEY`, then start:

```powershell
uvicorn app.main:app --reload
```

Development documentation is available at `http://127.0.0.1:8000/docs`.

## API

| Method | Endpoint | Purpose | Protected |
| --- | --- | --- | --- |
| GET | `/health/live` | Process liveness | No |
| GET | `/health/ready` | ChromaDB and filesystem readiness | No |
| GET | `/health` | Dashboard-compatible readiness | No |
| POST | `/upload-document` | Validate, extract, chunk, and index a document | Yes |
| POST | `/chat` | Answer from retrieved document evidence | Yes |
| POST | `/qualify-lead` | Score and route a lead | Yes |
| POST | `/generate-proposal` | Generate a reviewed proposal | Yes |

When `API_KEY_REQUIRED=true`, protected routes require:

```http
X-API-Key: <APP_API_KEY>
```

The Next.js gateway adds this header server-side. Never expose `APP_API_KEY` in a
`NEXT_PUBLIC_` environment variable.

## Production Settings

Important environment variables are documented in `.env.example`.

- `ENVIRONMENT=production` enables HSTS and production configuration checks.
- `DOCS_ENABLED=false` disables OpenAPI UI and schema endpoints.
- `JSON_LOGS=true` emits structured logs with request IDs.
- `API_KEY_REQUIRED=true` protects all expensive business workflows.
- `MAX_CONCURRENT_WORKFLOWS` bounds simultaneous AI calls.
- `RATE_LIMIT_*` protects a single backend instance.
- `TRUSTED_HOSTS` and `CORS_ORIGINS` must contain explicit values.
- `RETAIN_UPLOADS=false` deletes source files after successful indexing.

The in-memory limiter is intentionally per process. Use a gateway or Redis-backed
limiter before running multiple backend replicas.

## Upload Security

Uploads are restricted by request size, extension, file signature, DOCX archive
structure, expanded archive size, and unsafe archive paths. Supported formats are
PDF, TXT, and DOCX.

For highly regulated or anonymous public upload scenarios, add a malware scanning
service before extraction.

## Tests

The tests replace CrewAI and ChromaDB with fakes and do not consume API credits.

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

Ready-to-run manual requests are in `examples/requests.http`.

## Container

The Docker image runs as a non-root user and exposes port `8000`.

```powershell
docker build -t crewai-business-backend .
```
