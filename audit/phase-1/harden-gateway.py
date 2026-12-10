from pathlib import Path
p=Path('E:/Codex/Worktrees/basoul-p1/BASOUL-OS/tools/cad-ingestion/server.py')
s=p.read_text().replace('import shutil','import asyncio\nimport hmac\nimport logging\nimport os\nimport shutil',1)
s=s.replace('MAX_CAD_BYTES = 25 * 1024 * 1024','MAX_CAD_BYTES = 4 * 1024 * 1024\nMAX_REQUEST_BYTES = 4_400_000')
pos=s.index('\n\ndef valid_uuid')
s=s[:pos]+'''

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
        messages, total = [], 0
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
                    messages.append(message)
                    if not message.get("more_body", False):
                        break
        except TimeoutError:
            return await self.reject(send, 408, b'Upload timeout')
        # Bound message count as well as bytes: replay one buffer, no unbounded empty chunks.
        body = b"".join(m.get("body", b"") for m in messages)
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
''' + s[pos:]
s=s.replace('    except Exception as exc:\n        raise HTTPException(status_code=422, detail=f"CAD normalization failed: {exc}") from exc','    except Exception:\n        logging.getLogger(__name__).warning("CAD normalization failed")\n        raise HTTPException(status_code=422, detail="CAD normalization failed") from None')
# Store only one aggregate bytearray, avoiding unlimited ASGI message overhead.
s=s.replace('messages, total = [], 0','payload, total = bytearray(), 0').replace('messages.append(message)','payload.extend(message.get("body", b""))').replace('body = b"".join(m.get("body", b"") for m in messages)','body = bytes(payload)')
p.write_text(s)
