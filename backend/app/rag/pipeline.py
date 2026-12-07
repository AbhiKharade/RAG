import json
import re
from typing import Any, Dict, List, Tuple
from .vector_store import vector_store
from .llm_manager import llm_manager

MIN_CANDIDATE_SIMILARITY = 0.35

STOPWORDS = {
    "what", "is", "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "with", "about", "as", "by", "of", "how", "can", "you", "my", "me", "tell", "explain",
    "why", "do", "does", "did", "are", "it", "this", "that", "from", "have", "has", "was",
    "were", "will", "would", "could", "should", "which", "who", "where", "when",
}

GREETING_PATTERN = re.compile(
    r"^(?:"
    r"h+i+|h+e+y+|h+e+l+o+|hola|namaste|yo|sup|"
    r"hi there|hey there|hello there|"
    r"good (?:morning|afternoon|evening|night)|"
    r"how are you(?: doing)?|how r u|what'?s up|whats up|"
    r"thanks|thank you|thx|ok|okay|cool|nice|great|awesome|"
    r"bye|goodbye|see you|test|testing"
    r")$"
)


class RAGPipeline:
    def __init__(self):
        pass

    def _is_greeting_or_smalltalk(self, query: str) -> bool:
        cleaned = re.sub(r"[^\w\s']", " ", query.lower()).strip()
        cleaned = re.sub(r"\s+", " ", cleaned)
        if not cleaned:
            return True
        return bool(GREETING_PATTERN.match(cleaned))

    def _build_prompt(
        self,
        query: str,
        contexts: List[str],
        metadatas: List[Dict[str, Any]] | None = None,
        simple_language: bool = False,
    ) -> str:
        rules = """
Rules:
1. First Priority: Answer using the provided document context ONLY if it is genuinely relevant to the user's question.
2. Second Priority: If the user's message is a greeting, casual chat, or unrelated to the provided document context, answer using your own general knowledge instead and ignore the document context.
3. Do NOT force a connection to irrelevant document chunks, and do NOT say "I don't have information in the context" when you can answer from general knowledge.
4. Be concise and directly to the point.
"""
        if simple_language:
            rules += "\n5. IMPORTANT: Explain this in extremely simple language, like I am 5 years old. Avoid all jargon."

        if contexts:
            metas = metadatas or [{} for _ in contexts]
            formatted_chunks = []
            for i, (doc, meta) in enumerate(zip(contexts, metas), start=1):
                doc_name = meta.get("file_name", "Document")
                page = meta.get("page_number", 1)
                formatted_chunks.append(f"[{i}] ({doc_name}, Page {page}):\n{doc}")
            context_str = "\n\n".join(formatted_chunks)

            return (
                f"System:\nYou are a helpful AI assistant.\n{rules}\n"
                "Output Format Requirement:\n"
                "- Your VERY FIRST LINE must be `USED_SOURCES: <comma-separated source numbers>` (for example: `USED_SOURCES: 1,2`) "
                "if and only if those numbered sources directly help answer the user's question.\n"
                "- If NONE of the sources are relevant (for example greetings or unrelated general questions), "
                "your VERY FIRST LINE must be `USED_SOURCES: NONE`.\n"
                "- From the second line onward, write ONLY your final answer to the user.\n\n"
                f"Context Information:\n{context_str}\n\n"
                f"User Question:\n{query}\n\n"
                "Response:"
            )

        style_note = " Explain in extremely simple language (like I am 5 years old)." if simple_language else ""
        return (
            f"System:\nYou are a helpful AI assistant.{style_note} Be concise and directly to the point.\n"
            f"User Question:\n{query}\n\nAnswer:"
        )

    def _parse_used_sources(
        self,
        first_line: str,
        all_sources: List[Dict[str, Any]],
    ) -> Tuple[bool, str, List[Dict[str, Any]]]:
        """Parse `USED_SOURCES: ...` header. Returns (is_header, source_type, filtered_sources)."""
        stripped = first_line.strip()
        if not stripped.upper().startswith("USED_SOURCES:"):
            return False, "online", []

        value = stripped.split(":", 1)[1].strip().upper()
        if not value or value == "NONE":
            return True, "online", []

        indices: List[int] = []
        for match in re.findall(r"\d+", value):
            idx = int(match)
            if 1 <= idx <= len(all_sources) and idx not in indices:
                indices.append(idx)

        if not indices:
            return True, "online", []

        selected = [all_sources[idx - 1] for idx in indices]
        return True, "document", selected

    def _extract_keywords(self, query: str) -> List[str]:
        tokens = re.findall(r"[a-zA-Z0-9_]{3,}", query.lower())
        return [t for t in tokens if t not in STOPWORDS]

    def _retrieve_candidates(
        self,
        query: str,
        top_k: int,
        similarity_threshold: float,
        user_id: int | None,
    ) -> Tuple[List[str], List[Dict[str, Any]], List[Dict[str, Any]]]:
        if self._is_greeting_or_smalltalk(query):
            return [], [], []

        where_clause = {"user_id": user_id} if user_id else None
        fetch_k = max(top_k * 4, 12)
        documents, metadatas, similarities = vector_store.search(query, top_k=fetch_k, where=where_clause)

        keywords = self._extract_keywords(query)
        effective_threshold = max(similarity_threshold, MIN_CANDIDATE_SIMILARITY)
        ranked: List[Tuple[float, str, Dict[str, Any], float]] = []

        for doc, meta, score in zip(documents, metadatas, similarities):
            haystack = f"{doc} {meta.get('file_name', '')}".lower()
            keyword_hits = sum(1 for kw in keywords if kw in haystack) if keywords else 0
            keyword_ratio = (keyword_hits / len(keywords)) if keywords else 0.0

            # Allow slight semantic margin when query terms explicitly appear in the chunk
            min_score = max(similarity_threshold, 0.32 if keyword_hits > 0 else effective_threshold)
            if score >= min_score:
                rank_score = score + (0.15 * keyword_ratio)
                ranked.append((rank_score, doc, meta, score))

        ranked.sort(key=lambda item: item[0], reverse=True)
        ranked = ranked[:top_k]

        valid_docs: List[str] = []
        valid_metas: List[Dict[str, Any]] = []
        sources: List[Dict[str, Any]] = []

        for _, doc, meta, score in ranked:
            valid_docs.append(doc)
            valid_metas.append(meta)
            sources.append({
                "document": meta.get("file_name", "Unknown"),
                "page": meta.get("page_number", 1),
                "chunk": doc,
                "score": round(score, 4),
            })

        return valid_docs, valid_metas, sources

    def query(
        self,
        query: str,
        provider: str = "Gemini",
        model: str = "gemini-flash-lite-latest",
        top_k: int = 5,
        similarity_threshold: float = 0.0,
        simple_language: bool = False,
        user_id: int = None,
        stream: bool = False,
    ):
        valid_docs, valid_metas, candidate_sources = self._retrieve_candidates(
            query=query,
            top_k=top_k,
            similarity_threshold=similarity_threshold,
            user_id=user_id,
        )

        prompt = self._build_prompt(
            query=query,
            contexts=valid_docs,
            metadatas=valid_metas,
            simple_language=simple_language,
        )

        if stream:
            def generate():
                if not candidate_sources:
                    yield json.dumps({
                        "type": "meta",
                        "source_type": "online",
                        "sources": [],
                    }) + "\n"
                    for chunk in llm_manager.generate_answer(prompt, provider=provider, model=model, stream=True):
                        yield json.dumps({"type": "chunk", "content": chunk}) + "\n"
                    return

                header_buffer = ""
                header_resolved = False

                for chunk in llm_manager.generate_answer(prompt, provider=provider, model=model, stream=True):
                    if header_resolved:
                        yield json.dumps({"type": "chunk", "content": chunk}) + "\n"
                        continue

                    header_buffer += chunk
                    if "\n" in header_buffer:
                        first_line, remainder = header_buffer.split("\n", 1)
                        is_header, source_type, selected_sources = self._parse_used_sources(
                            first_line, candidate_sources
                        )
                        yield json.dumps({
                            "type": "meta",
                            "source_type": source_type,
                            "sources": selected_sources,
                        }) + "\n"
                        header_resolved = True

                        content_to_emit = remainder.lstrip("\r\n") if is_header else header_buffer
                        if content_to_emit:
                            yield json.dumps({"type": "chunk", "content": content_to_emit}) + "\n"
                    elif len(header_buffer) > 80 and not header_buffer.lstrip().upper().startswith("USED_SOURCES"):
                        yield json.dumps({
                            "type": "meta",
                            "source_type": "online",
                            "sources": [],
                        }) + "\n"
                        header_resolved = True
                        yield json.dumps({"type": "chunk", "content": header_buffer}) + "\n"

                if not header_resolved and header_buffer:
                    is_header, source_type, selected_sources = self._parse_used_sources(
                        header_buffer, candidate_sources
                    )
                    yield json.dumps({
                        "type": "meta",
                        "source_type": source_type,
                        "sources": selected_sources,
                    }) + "\n"
                    if not is_header:
                        yield json.dumps({"type": "chunk", "content": header_buffer}) + "\n"

            return generate()

        raw_answer = llm_manager.generate_answer(prompt, provider=provider, model=model, stream=False)
        if not candidate_sources:
            return {
                "answer": raw_answer,
                "source_type": "online",
                "sources": [],
            }

        if "\n" in raw_answer:
            first_line, remainder = raw_answer.split("\n", 1)
            is_header, source_type, selected_sources = self._parse_used_sources(first_line, candidate_sources)
            answer = remainder.lstrip("\r\n") if is_header else raw_answer
            return {
                "answer": answer,
                "source_type": source_type,
                "sources": selected_sources,
            }

        is_header, source_type, selected_sources = self._parse_used_sources(raw_answer, candidate_sources)
        return {
            "answer": "" if is_header else raw_answer,
            "source_type": source_type,
            "sources": selected_sources,
        }


rag_pipeline = RAGPipeline()
