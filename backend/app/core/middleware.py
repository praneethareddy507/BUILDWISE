import logging
import time
from uuid import uuid4

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger("buildwise")


class RequestLoggingMiddleware(BaseHTTPMiddleware):

    async def dispatch(self, request: Request, call_next):

        request_id = str(uuid4())
        start_time = time.perf_counter()

        try:
            response = await call_next(request)

        except Exception:
            logger.exception(
                "Unhandled error | Request ID: %s",
                request_id
            )

            response = JSONResponse(
                status_code=500,
                content={
                    "detail": "Internal server error",
                    "request_id": request_id
                }
            )

        process_time = time.perf_counter() - start_time

        response.headers["X-Request-ID"] = request_id

        response.headers["X-Process-Time"] = str(
            round(process_time, 4)
        )

        logger.info(
            "%s %s | Status: %s | Time: %.4fs | Request ID: %s",
            request.method,
            request.url.path,
            response.status_code,
            process_time,
            request_id
        )

        return response