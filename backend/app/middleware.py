import time
from collections import defaultdict, deque
from collections.abc import Awaitable, Callable
from hashlib import sha256
from uuid import UUID, uuid4

from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import Settings
from app.utils.logger import reset_request_id, set_request_id


RequestHandler = Callable[[Request], Awaitable[Response]]


def _request_id(value: str | None) -> str:
    if value:
        try:
            return str(UUID(value))
        except ValueError:
            pass
    return str(uuid4())


class ProductMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, settings: Settings) -> None:
        super().__init__(app)
        self.settings = settings
        self._requests: dict[str, deque[float]] = defaultdict(deque)

    def _rate_limit_key(self, request: Request) -> str:
        api_key = request.headers.get("X-API-Key", "")
        if api_key:
            return f"key:{sha256(api_key.encode()).hexdigest()[:16]}"
        client = request.client.host if request.client else "unknown"
        return f"ip:{client}"

    def _is_rate_limit_exempt(self, request: Request) -> bool:
        return request.method == "OPTIONS" or request.url.path in {
            "/",
            "/health",
            "/health/live",
            "/health/ready",
            "/docs",
            "/openapi.json",
            "/redoc",
        }

    def _check_rate_limit(self, request: Request, now: float) -> tuple[bool, int]:
        if not self.settings.rate_limit_enabled or self._is_rate_limit_exempt(request):
            return True, self.settings.rate_limit_requests

        window = self.settings.rate_limit_window_seconds
        requests = self._requests[self._rate_limit_key(request)]
        while requests and requests[0] <= now - window:
            requests.popleft()
        if len(requests) >= self.settings.rate_limit_requests:
            return False, 0
        requests.append(now)
        return True, self.settings.rate_limit_requests - len(requests)

    def _apply_headers(
        self,
        response: Response,
        *,
        request_id: str,
        started_at: float,
        rate_limit_remaining: int,
    ) -> None:
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time"] = f"{time.perf_counter() - started_at:.4f}"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=()"
        )
        response.headers["Cache-Control"] = "no-store"
        if self.settings.rate_limit_enabled:
            response.headers["X-RateLimit-Limit"] = str(
                self.settings.rate_limit_requests
            )
            response.headers["X-RateLimit-Remaining"] = str(rate_limit_remaining)
        if self.settings.environment == "production":
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains"
            )

    async def dispatch(
        self,
        request: Request,
        call_next: RequestHandler,
    ) -> Response:
        started_at = time.perf_counter()
        request_id = _request_id(request.headers.get("X-Request-ID"))
        request.state.request_id = request_id
        token = set_request_id(request_id)

        try:
            raw_content_length = request.headers.get("content-length")
            try:
                content_length = int(raw_content_length) if raw_content_length else 0
            except ValueError:
                content_length = 0
            max_bytes = self.settings.max_request_size_mb * 1024 * 1024
            if content_length > max_bytes:
                response = JSONResponse(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    content={
                        "detail": (
                            f"Request exceeds the "
                            f"{self.settings.max_request_size_mb} MB limit."
                        ),
                        "request_id": request_id,
                    },
                )
                self._apply_headers(
                    response,
                    request_id=request_id,
                    started_at=started_at,
                    rate_limit_remaining=self.settings.rate_limit_requests,
                )
                return response

            allowed, remaining = self._check_rate_limit(request, time.monotonic())
            if not allowed:
                response = JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={
                        "detail": "Rate limit exceeded. Try again shortly.",
                        "request_id": request_id,
                    },
                    headers={
                        "Retry-After": str(self.settings.rate_limit_window_seconds)
                    },
                )
                self._apply_headers(
                    response,
                    request_id=request_id,
                    started_at=started_at,
                    rate_limit_remaining=remaining,
                )
                return response

            response = await call_next(request)
            self._apply_headers(
                response,
                request_id=request_id,
                started_at=started_at,
                rate_limit_remaining=remaining,
            )
            return response
        finally:
            reset_request_id(token)
