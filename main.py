"""Exposing our system through an API"""

import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from RAG_pipeline import RAGPipeline

pipeline: RAGPipeline | None = (
    None  # this pipeline will get replaced by a real RAGPipeline instance once the server starts
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global pipeline
    pipeline = RAGPipeline()
    yield  # everything above yield will be executed only once at server startup. We avoid creating a new instance every time we start the server.
    pipeline.close()  # everything below yield will be closed once the server is shut down


app = FastAPI(
    title="RAG API", lifespan=lifespan
)  # lifespan is what actually exucutes everything below/above yield at startup/shutdown of the server

# browser blocks request that come from different ports. To overcome this issue, I use  CORS so that my
# fronted (running on port 5173) does not crash becuase my FastAPI application comes from port 8000
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in os.getenv("CORS_ORIGINS", "").split(",") if o],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# Pydantic models
class Query(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    top_k: int | None = Field(default=None, ge=1, le=50)


class Source(BaseModel):
    citation: int
    id: int | None = None
    source: str
    page_numbers: list[int] = []
    headings: list[str] = []


class Chunk(BaseModel):
    id: int
    content: str
    metadata: dict[str, Any]
    rank: int
    rrf_score: float


class Answer(BaseModel):
    answer: str
    sources: list[Source]
    model: str
    chunks: list[Chunk] = []


# End point to check the health of the app. It return the number of chunks
@app.get("/health")
def health() -> dict[str, Any]:
    try:
        return {"status": "ok", "chunks": pipeline.vector_store.count()}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"database unreachable: {e}")


# End point to search and generate the answer
@app.post("/search")
def search(request: Query) -> list[dict[str, Any]]:
    return pipeline.search(request.query, request.top_k)


# End point to generate answer based on top most relevant chunks
@app.post("/answer", response_model=Answer)
def answer(request: Query) -> dict[str, Any]:
    try:
        return pipeline.ask(request.query, top_k=request.top_k)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"generation failed: {e}")


def _sse(event: str, payload: dict[str, Any]) -> str:
    """One Server-Sent Event.

    The payload is always JSON, even for a single token: a raw delta containing a newline
    would end the event early and corrupt the stream, and markdown answers are full of them.
    The trailing blank line is what marks the end of an event - without it the browser
    buffers everything until the response closes.
    """
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


# Same answer as /answer, streamed. `def`, not `async def`: the OpenAI client blocks, so
# this runs in the threadpool instead of freezing the event loop for the whole request.
@app.post("/answer/stream")
def answer_stream(request: Query) -> StreamingResponse:
    def events():
        try:
            chunks, sources, tokens = pipeline.ask_stream(
                request.query, top_k=request.top_k
            )
            # Retrieval finishes seconds before generation does. Sending the sources now
            # means citation chips resolve the moment they appear in the text.
            yield _sse("sources", {"sources": sources, "chunks": chunks})
            for delta in tokens:
                yield _sse("token", {"text": delta})
            yield _sse("done", {"model": pipeline.answer_generator.model})
        except Exception as e:
            # The status code is already sent by now, so failures travel as an event.
            yield _sse("error", {"detail": f"generation failed: {e}"})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# The built frontend, served by this app so production is one process on one port.
# This MUST stay below every route above - mounting "/" swallows anything declared after it.
# The guard keeps `fastapi dev` working before anyone has run a build.
_DIST = Path(__file__).parent / "web" / "dist"
if _DIST.is_dir():
    app.mount("/", StaticFiles(directory=_DIST, html=True), name="web")
