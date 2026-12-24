"""Shared FastAPI dependencies for security and access control."""
import os
import secrets
from typing import Optional
from fastapi import Header, HTTPException, status


def require_write_access(
    x_api_key: Optional[str] = Header(default=None, alias="X-API-Key"),
) -> None:
    """
    Block unauthenticated public write (POST/PUT/DELETE) requests by default.

    Write access is granted only when:
    1. WRITE_API_KEY is configured on the server and the caller supplies a
       matching X-API-Key header, OR
    2. ENABLE_PUBLIC_WRITES is explicitly set to "true" (local development only).
    """
    configured_key = os.getenv("WRITE_API_KEY", "").strip()
    if configured_key:
        if x_api_key and secrets.compare_digest(x_api_key, configured_key):
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Write access denied: valid X-API-Key required.",
        )

    if os.getenv("ENABLE_PUBLIC_WRITES", "false").strip().lower() in {
        "1",
        "true",
        "yes",
    }:
        return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Public write endpoints are disabled by default.",
    )
