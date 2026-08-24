# web — chat UI

React 19 + Vite + TypeScript + Tailwind v4. Client for the FastAPI RAG service in the parent
directory.

```bash
npm install
npm run dev      # http://localhost:5173 — needs the API running on :8000
npm run build    # → dist/, which FastAPI serves at :8000 (one URL, no CORS)
```

## The three files worth reading

| File | Why |
|---|---|
| `src/api.ts` | Every request the app makes, including the hand-rolled SSE reader. The most reusable thing here |
| `src/hooks/useChat.ts` | The message state machine, and the functional-`setState` rule that streaming depends on |
| `src/lib/citations.ts` | `[n]` in a streaming answer becomes a button. Parses accumulated text, never single tokens |

The components are ordinary. These three are the spine.

## Rules

- `api.ts` never imports React; components never call `fetch`.
- Types in `src/types.ts` mirror the Pydantic models in `../main.py` exactly.
- `metadata.source` is document identity — display it through `basename()`, never rewrite it.
- `rrf_score` is not a confidence. Show `rank`, never a percentage.
