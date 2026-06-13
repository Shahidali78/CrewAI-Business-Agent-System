# CrewAI Business Agent System - Frontend

Next.js App Router dashboard and server-side gateway for the CrewAI Business Agent
System.

## Responsibilities

- Responsive document, chat, lead, proposal, and automation workspaces
- Signed HttpOnly single-workspace authentication
- Allowlisted same-origin proxy to the private FastAPI service
- Server-only backend API key injection
- Request timeouts, trace references, and resilient error states
- Security headers, no-index metadata, 404, and global recovery UI

## Local Setup

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Start FastAPI on `http://127.0.0.1:8000`, then open
`http://localhost:3000`.

Local authentication is disabled by default. To test it, set:

```env
AUTH_REQUIRED=true
APP_ACCESS_PASSWORD=replace_with_a_strong_password
SESSION_SECRET=replace_with_at_least_32_random_characters
```

If the backend has `API_KEY_REQUIRED=true`, also set:

```env
BACKEND_API_KEY=the_same_value_as_backend_APP_API_KEY
```

`BACKEND_API_KEY` is server-only. Never rename it with a `NEXT_PUBLIC_` prefix.

## Environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Browser API path; normally `/api/backend` |
| `NEXT_PUBLIC_APP_URL` | Public canonical application URL |
| `BACKEND_API_BASE_URL` | Private FastAPI URL used by route handlers |
| `BACKEND_API_KEY` | Server-only FastAPI service credential |
| `AUTH_REQUIRED` | Enables workspace password authentication |
| `APP_ACCESS_PASSWORD` | Single-workspace admin password |
| `SESSION_SECRET` | HMAC secret for eight-hour session cookies |

## Verification

```powershell
npm run lint
npm run typecheck
npm run build
```

## Container

The production image uses Next.js standalone output and runs as a non-root user.

```powershell
docker build -t crewai-business-frontend .
```
