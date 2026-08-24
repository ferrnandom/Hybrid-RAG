# Stage 1: build the UI
FROM node:24-slim AS web 
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Stage 2: build the backend
FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy 

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-default-groups --no-install-project 

COPY main.py RAG_pipeline.py ./
COPY source/ ./source/
COPY --from=web /web/dist ./web/dist

ENV PATH="/app/.venv/bin:$PATH"
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]