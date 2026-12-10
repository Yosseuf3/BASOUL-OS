import asyncio
import hmac
import logging
import os
import shutil
import tempfile
import json
import sys
from pathlib import Path
from uuid import UUID

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from process_budget import run_bounded
from starlette.concurrency import run_in_threadpool

MAX_CAD_BYTES = 4 * 1024 * 1024
MAX_REQUEST_BYTES = 4_400_000
ALLOWED_EXTENSIONS = {".dwg", ".dxf"}

app = FastAPI(title="BASOUL CAD Ingestion Gateway", docs_url=None, redoc_url=None)


class IntakeBoundary:
    """Authenticate and cap actual ASGI bytes before Starlette's multipart parser."""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("method") != "POST":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers", []))
        token = os.environ.get("CAD_GATEWAY_TOKEN", "").strip()
        supplied = headers.get(b"authorization", b"")
        if not token or not hmac.compare_digest(supplied, ("Bearer " + token).encode()):
            return await self.reject(send, 401, b'Unauthorized')
        payload, total = bytearray(), 0
        try:
            async with asyncio.timeout(10):
                while True:
                    message = await receive()
                    if message["type"] == "http.disconnect":
                        return
                    if message["type"] != "http.request":
                        continue
                    total += len(message.get("body", b""))
                    if total > MAX_REQUEST_BYTES:
                        return await self.reject(send, 413, b'Upload too large')
                    payload.extend(message.get("body", b""))
                    if not message.get("more_body", False):
                        break
        except TimeoutError:
            return await self.reject(send, 408, b'Upload timeout')
        # Bound message count as well as bytes: replay one buffer, no unbounded empty chunks.
        body = bytes(payload)
        delivered = False
        async def bounded_receive():
            nonlocal delivered
            if not delivered:
                delivered = True
                return {"type": "http.request", "body": body, "more_body": False}
            return await receive()
        await self.app(scope, bounded_receive, send)

    @staticmethod
    async def reject(send, status, body):
        await send({"type": "http.response.start", "status": status,
                    "headers": [(b"content-type", b"text/plain"), (b"connection", b"close")]})
        await send({"type": "http.response.body", "body": body})


app.add_middleware(IntakeBoundary)


def valid_uuid(value: str) -> bool:
    try:
        UUID(value)
        return True
    except (ValueError, TypeError, AttributeError):
        return False


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "basoul-cad-gateway",
        "schema": "basoul.cad.v1",
        "dwg": bool(shutil.which("dwg2dxf") or shutil.which("dwgread")),
    }


@app.post("/")
async def ingest(
    file: UploadFile = File(...),
    projectId: str = Form(...),
    organizationId: str = Form(...),
):
    if not valid_uuid(projectId) or not valid_uuid(organizationId):
        raise HTTPException(status_code=400, detail="invalid tenant context")

    filename = Path(file.filename or "upload").name
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="unsupported CAD format")

    payload = await file.read(MAX_CAD_BYTES + 1)
    if not payload or len(payload) > MAX_CAD_BYTES:
        raise HTTPException(status_code=413, detail="invalid CAD file size")

    try:
        with tempfile.TemporaryDirectory(prefix="basoul-cad-upload-") as directory:
            source = Path(directory) / filename
            source.write_bytes(payload)
            result = Path(directory) / "normalized.json"
            await run_in_threadpool(run_bounded,
                [sys.executable, str(Path(__file__).with_name("cad_ingest.py")), str(source), "--output", str(result)],
                result, 30, 4_400_000)
            data = json.loads(result.read_text(encoding="utf-8"))
    except Exception:
        logging.getLogger(__name__).warning("CAD normalization failed")
        raise HTTPException(status_code=422, detail="CAD normalization failed") from None

    data.setdefault("source", {})["tenantContext"] = {
        "projectId": projectId,
        "organizationId": organizationId,
    }
    return {"data": data}
