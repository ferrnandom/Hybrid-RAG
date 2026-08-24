from collections.abc import Iterator
from typing import Any

from source import AnswerGenerator, EmbeddingsGenerator, HybridRetriever, VectorStorage


class RAGPipeline:
    def __init__(self):
        self.vector_store = VectorStorage()
        self.embeddings_generator = EmbeddingsGenerator()
        self.hybrid_retriever = HybridRetriever(
            self.vector_store, self.embeddings_generator
        )
        self.answer_generator = AnswerGenerator()

    def search(self, query: str, top_k: int | None = None) -> list[dict[str, Any]]:
        """Retrieval only. Costs one query embedding, no chat call."""
        return self.hybrid_retriever.hybrid_search(query, top_k=top_k)

    def ask(self, query: str, top_k: int | None = None) -> dict[str, Any]:
        """Retrieve, then answer from what was retrieved."""
        chunks = self.search(query, top_k=top_k)
        result = self.answer_generator.generate_answer(chunks, query)
        result["chunks"] = chunks
        return result

    def ask_stream(
        self, query: str, top_k: int | None = None
    ) -> tuple[list[dict[str, Any]], list[dict[str, Any]], Iterator[str]]:
        """Same as ask(), delivered incrementally.

        Returns the chunks, their citation metadata, and a generator of text deltas --
        split apart so the transport layer can send the sources to the browser before
        the model has produced a single token.
        """
        chunks = self.search(query, top_k=top_k)
        sources = self.answer_generator.sources(chunks)
        tokens = self.answer_generator.generate_answer_stream(chunks, query)
        return chunks, sources, tokens

    def close(self) -> None:
        self.vector_store.close()
