"""Stateless workspace API. Request bodies are never stored as scan sessions."""
from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool

from backend.app.configuration import (
    MAX_BYTES, REFERENCES, InvalidConfiguration, compare, edit, inspect, load_document,
    parse_json, revert, serialize,
)
from backend.app.schemas import ConfigurationSnapshot

router = APIRouter(prefix="/api/workspace", tags=["workspace"])
ENVELOPE_LIMIT = 4 * MAX_BYTES + 16_384


async def read_bytes(request, limit):
    raw = bytearray()
    async for chunk in request.stream():
        if len(raw) + len(chunk) > limit:
            raise HTTPException(413, detail="Request exceeds the size limit.")
        raw.extend(chunk)
    return bytes(raw)


def response_for(document, raw=None):
    text = raw if raw is not None else serialize(document.data) + "\n"
    if len(text.encode("utf-8")) > MAX_BYTES:
        text = serialize(document.data, compact=True)
    if len(text.encode("utf-8")) > MAX_BYTES:
        raise HTTPException(413, detail="Edited configuration exceeds the size limit.")
    return {"format": document.format, "text": text, **inspect(document)}


def run(operation, raw, selected):
    try:
        if operation == "validate":
            document = load_document(raw, selected)
            return response_for(document, raw.decode("utf-8"))
        envelope = parse_json(raw, ENVELOPE_LIMIT)
        if not isinstance(envelope, dict) or not isinstance(envelope.get("working"), str):
            raise HTTPException(422, detail="Provide the working configuration as JSON text.")
        working = load_document(envelope["working"], selected)
        if operation == "edit":
            change = envelope.get("change")
            if not isinstance(change, dict):
                raise HTTPException(422, detail="Provide an edit operation.")
            return response_for(edit(working, change))
        if not isinstance(envelope.get("original"), str):
            raise HTTPException(422, detail="Provide the original configuration as JSON text.")
        original = load_document(envelope["original"], working.format)
        if operation == "compare":
            return {"changes": compare(original, working)}
        path = envelope.get("path")
        if not isinstance(path, list) or not all(isinstance(key, str) for key in path):
            raise HTTPException(422, detail="Provide a change path as an array of strings.")
        field = envelope.get("field")
        if field is not None and not isinstance(field, str):
            raise HTTPException(422, detail="Provide the field to revert as a string.")
        return response_for(revert(original, working, path, field))
    except InvalidConfiguration as exc:
        raise HTTPException(422, detail=exc.issues) from None


@router.get("/schema")
def native_schema():
    schema = ConfigurationSnapshot.model_json_schema()
    return {
        "collections": {
            key: schema["$defs"][field["items"]["$ref"].rsplit("/", 1)[1]]
            for key, field in schema["properties"].items()
        },
        "references": REFERENCES,
    }


@router.post("/{operation}")
async def workspace_operation(operation: str, request: Request, format: str = "auto"):
    if operation not in {"validate", "edit", "compare", "revert"}:
        raise HTTPException(404, detail="Unknown workspace operation.")
    raw = await read_bytes(request, MAX_BYTES if operation == "validate" else ENVELOPE_LIMIT)
    return await run_in_threadpool(run, operation, raw, format)
