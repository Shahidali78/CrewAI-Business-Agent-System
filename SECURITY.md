# Security Policy

## Supported Version

Security fixes are applied to the latest version on the default branch.

## Reporting a Vulnerability

Do not open a public issue containing credentials, customer documents, or exploit
details. Use the repository host's private vulnerability reporting feature or
contact the maintainer privately.

Include the affected endpoint, reproduction steps, impact, and any suggested
mitigation. Never include a real OpenAI key or production workspace password.

## Deployment Expectations

- Keep FastAPI private and expose the Next.js service through HTTPS.
- Set `API_KEY_REQUIRED=true` and use different high-entropy values for
  `APP_API_KEY`, `SESSION_SECRET`, and `APP_ACCESS_PASSWORD`.
- Store secrets in the deployment platform's secret manager.
- Back up the ChromaDB volume and uploaded-document volume.
- Put a managed rate limiter or WAF in front of internet-facing deployments.
- Treat uploaded business documents and generated outputs as confidential data.

## ChromaDB Advisory

`CVE-2026-45829` affects ChromaDB's separately hosted Python HTTP server collection
endpoint. This project uses only the embedded `PersistentClient`; it never starts,
mounts, or exposes Chroma's server API. The container command starts only this
project's FastAPI application, and the Compose file publishes no Chroma port.

Do not replace the embedded client with `chroma run` or expose a Chroma server
until an upstream patched release is available and CrewAI supports it. CrewAI
`1.14.7` currently constrains ChromaDB to the `1.1.x` line. Dependabot should
remain enabled so both packages can be upgraded promptly.
