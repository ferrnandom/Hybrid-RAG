# Hybrid-Search RAG over PDF Lecture Notes

A retrieval-augmented generation system built directly on Postgres. PDFs are parsed and chunked with Docling, embedded with OpenAI (text-embedding-3-small), and stored in a single pgvector table that serves two retrieval strategies simultaneously: dense vector similarity and native Postgres full-text search. Results are combined using Reciprocal Rank Fusion (RRF) and answered by a chat model with strict source citations.

No external vector database, no separate search service, and no heavy orchestration frameworks. Just a single Postgres table, roughly 600 lines of Python, and a lightweight web interface to run it.

---

## What it does

```bash
curl -X POST http://127.0.0.1:8000/answer \
  -H "Content-Type: application/json" \
  -d '{"query": "what is backpropagation?", "top_k": 3}'
```

```json
{
  "answer": "Backpropagation is the method that computes the gradient of a neural network's loss with respect to all its parameters using the chain rule of calculus, doing so efficiently [1]. It works by running a forward pass to compute predictions, then a backward pass to propagate errors and update weights [3].",
  "sources": [
    {"citation": 1, "id": 491, "source": "Lecture-08_26.pdf", "page_numbers": [36], "headings": ["Backpropagation"]},
    {"citation": 2, "id": 609, "source": "Lecture-12_26.pdf", "page_numbers": [17], "headings": ["Forward Propagation"]},
    {"citation": 3, "id": 495, "source": "Lecture-08_26.pdf", "page_numbers": [39], "headings": ["Backpropagation"]}
  ],
  "model": "gpt-5.4-nano"
}
```

Every claim carries a bracketed citation that resolves to a filename, a page number, and the
section heading it came from. The chunker collects that provenance at ingestion time
specifically so answers stay traceable.

**Current corpus:** 879 chunks across 23 documents, averaging 514 characters per chunk.

The corpus itself is not in this repository as those documents are third-party lecture
material.

---

## Architecture

```
INGESTION (run once)                QUERY (per request)

PDF                                 HTTP request
 │                                   │
 ├─ docling HybridChunker            ├─ RAGPipeline
 │    512-token chunks               │    │
 │    + page numbers, headings       │    ├─ HybridRetriever
 │                                   │    │    ├─ dense_search  → pgvector  <#>  (HNSW)
 ├─ OpenAI text-embedding-3-small    │    │    ├─ sparse_search → tsvector  @@  (GIN)
 │    1536-dim, batched              │    │    └─ reciprocal_rank_fusion
 │                                   │    │
 └─ Postgres ──────────────────────► │    └─ AnswerGenerator → OpenAI chat + citations
      documents(                     │
        embedding vector(1536),      └─ FastAPI response
        fts tsvector GENERATED
      )
```

The two entry points never import each other. `ingest.py` fills the database and exits;
`main.py` serves queries and never touches docling.

**One table holds both representations.** The `fts` column is
`GENERATED ALWAYS AS (to_tsvector('english', content)) STORED`, so the keyword index updates
inside the same transaction as the insert. There is no second index to rebuild, no sync job,
and no window where the two retrieval arms disagree about what exists.

---

## Why hybrid retrieval

Dense embedding search understands meaning but is weak on rare literal tokens. Keyword search
is the reverse. The interesting question is not which is better: it is what each one *misses*.

Query: **`AdamW`** (a rare, exact term)

| chunk id | dense rank | sparse rank | **hybrid rank** |
|---|---|---|---|
| 498 | 1 | 1 | **1** |
| 502 | **44** | 2 | **2** |
| 215 | 2 | *no match* | **3** |

Chunk 502 is a relevant passage about optimizers that dense retrieval buried at rank 44 —
outside anything a user would ever see. Keyword search ranked it 2nd. Fusion recovered it.

Chunk 215 shows the same effect in reverse: keyword search never matched it at all, and dense
retrieval carried it.

Neither arm alone produces this ranking. That is the entire argument for the architecture,
and it is measured on this corpus rather than asserted.

---

## Running it

Requires Docker, Python 3.13, [uv](https://docs.astral.sh/uv/), and an OpenAI API key.

```bash
uv sync
echo "OPENAI_API_KEY=sk-..." > .env

docker compose -f docker/docker-compose.yml up -d   # Postgres + pgvector on :5555

# put your own PDFs in data/
uv run python ingest.py

uv run fastapi dev main.py                          # docs at http://127.0.0.1:8000/docs
```

### The chat interface

```bash
npm --prefix web install
npm --prefix web run dev        # http://localhost:5173, hot reload, talks to :8000
```

For a single URL with no CORS involved, build it and let FastAPI serve it:

```bash
npm --prefix web run build      # → web/dist
uv run fastapi dev main.py      # whole app at http://127.0.0.1:8000
```

The UI streams answers token by token, renders Markdown, and turns every `[n]` in an answer
into a chip that opens the passage it came from — filename, page, heading path, fused rank and
the full chunk text.

Re-ingesting a file replaces its chunks rather than duplicating them: `metadata["source"]`
acts as document identity and is deleted by before insert.

### Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness, plus a real Postgres round-trip returning the chunk count |
| `POST` | `/search` | Retrieval only — no chat call, no generation cost |
| `POST` | `/answer` | Retrieval and a cited answer |
| `POST` | `/answer/stream` | The same answer as Server-Sent Events: `sources` first, then `token`, then `done` |

`/search` exists separately on purpose. When an answer is wrong, the first question is always
*"did retrieval find the right passage, or did the model fumble a passage it had?"* — and two
endpoints answer it directly.

---

## Layout

```
ingest.py            ingestion pipeline; run once
RAG_pipeline.py      composes retrieval + generation
main.py              FastAPI app
source/
  config.py          all tunables; loads .env at import
  doc_processing.py  docling chunking + provenance metadata
  embeddings.py      OpenAI embeddings, batched
  vector_store.py    all SQL — dense, sparse, hydration, deletion
  retrieval.py       reciprocal rank fusion + HybridRetriever
  generate.py        grounded answer generation, blocking and streamed
web/                 React + Vite + TypeScript chat UI
  src/api.ts         every request the UI makes, including the SSE reader
  src/hooks/useChat.ts   message state machine
  src/lib/citations.ts   [n] → clickable chip, parsed as the answer streams
docker/init.sql      schema: HNSW index, generated tsvector, GIN index
```

The evaluation harness lives outside the repository, in a local `eval/` directory beside
`source/`: it is a tool for developing the system, not part of the system. Nothing in
`source/` imports it.

---

## Tech Stack

* **Backend & Data Layer:** Python 3.13, FastAPI, PostgreSQL 17 + pgvector, psycopg 3, uv
* **Document Processing & Retrieval:** Docling, Native Postgres Full-Text Search (GIN), Reciprocal Rank Fusion (RRF)
* **Frontend:** React, TypeScript, Vite, Server-Sent Events (SSE)
* **Models:** OpenAI `text-embedding-3-small` (1536-dim embeddings), `gpt-5.4-nano` (Answer generation & citation resolution)
* **Deployment:** Fly.io (Docker, multi-stage build), Supabase Postgres

---

## Limitations

Stated deliberately — these are known, not overlooked.

- **No chat memory yet:** Each query is treated as a fresh question. Adding chat history to the LLM is easy, but making search understand follow-up questions needs a query rewriter first.
- **No formal benchmark score yet:** Retrieval is tested by hand with specific examples rather than a scored test set.
