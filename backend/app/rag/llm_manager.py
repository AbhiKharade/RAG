import os
import httpx
from google import genai
from google.genai import types
from ..config import settings

DEFAULT_GEMINI_MODEL = "gemini-flash-lite-latest"
FALLBACK_GEMINI_MODEL = "gemini-flash-lite-latest"
RETIRED_GEMINI_MODELS = {"gemini-2.5-flash", "gemini-2.0-flash"}
SYSTEM_INSTRUCTION = "You are a helpful AI assistant."


class LLMManager:
    """Manages answer generation using Google Gemini via Google AI Studio."""

    def __init__(self):
        self._client: genai.Client | None = None
        self._client_api_key: str = ""

    def _get_api_key(self) -> str:
        api_key = (os.getenv("GEMINI_API_KEY") or settings.GEMINI_API_KEY or "").strip()
        if api_key == "your_gemini_api_key_here":
            return ""
        return api_key

    def _resolve_model(self, model: str | None) -> str:
        candidate = (model or "").strip()
        if candidate.startswith("gemini") and candidate not in RETIRED_GEMINI_MODELS:
            return candidate
        default_model = (settings.GEMINI_MODEL or "").strip()
        if default_model.startswith("gemini") and default_model not in RETIRED_GEMINI_MODELS:
            return default_model
        return DEFAULT_GEMINI_MODEL

    def _get_client(self) -> tuple[genai.Client | None, str | None]:
        api_key = self._get_api_key()
        if not api_key:
            return None, (
                "Gemini API key is not configured. Please set GEMINI_API_KEY in your .env file "
                "(get an API key from Google AI Studio: https://aistudio.google.com/apikey)."
            )
        # Reuse client across requests to keep HTTP/TLS connections warm
        if self._client is None or self._client_api_key != api_key:
            self._client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(
                    retry_options=types.HttpRetryOptions(
                        attempts=2,
                        initial_delay=0.5,
                        max_delay=2.0,
                    ),
                    timeout=90000,
                ),
            )
            self._client_api_key = api_key
        return self._client, None

    def _build_config(self, target_model: str, use_low_thinking: bool = True) -> types.GenerateContentConfig:
        if not use_low_thinking:
            return types.GenerateContentConfig(system_instruction=SYSTEM_INSTRUCTION)
        level = (
            types.ThinkingLevel.MINIMAL
            if "flash-lite" in target_model
            else types.ThinkingLevel.LOW
        )
        return types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            thinking_config=types.ThinkingConfig(thinking_level=level),
        )

    def _is_transient_unavailable(self, err: Exception) -> bool:
        if isinstance(err, httpx.TimeoutException):
            return True
        msg = str(err).upper()
        return (
            "503" in msg
            or "UNAVAILABLE" in msg
            or "504" in msg
            or "TIMEOUT" in msg
            or "TIMED OUT" in msg
        )

    def _is_thinking_unsupported(self, err: Exception) -> bool:
        msg = str(err).upper()
        return "INVALID_ARGUMENT" in msg and "THINKING" in msg

    def _generate_sync(self, client: genai.Client, target_model: str, prompt: str) -> str:
        try:
            response = client.models.generate_content(
                model=target_model,
                contents=prompt,
                config=self._build_config(target_model, use_low_thinking=True),
            )
            return response.text or ""
        except Exception as e:
            if self._is_thinking_unsupported(e):
                try:
                    response = client.models.generate_content(
                        model=target_model,
                        contents=prompt,
                        config=self._build_config(target_model, use_low_thinking=False),
                    )
                    return response.text or ""
                except Exception as retry_err:
                    e = retry_err
            if self._is_transient_unavailable(e) and target_model != FALLBACK_GEMINI_MODEL:
                try:
                    response = client.models.generate_content(
                        model=FALLBACK_GEMINI_MODEL,
                        contents=prompt,
                        config=self._build_config(FALLBACK_GEMINI_MODEL, use_low_thinking=True),
                    )
                    return response.text or ""
                except Exception as fallback_err:
                    return f"Error with Google Gemini API: {str(fallback_err)}"
            return f"Error with Google Gemini API: {str(e)}"

    def _generate_stream(self, client: genai.Client, target_model: str, prompt: str):
        yielded = False
        try:
            response = client.models.generate_content_stream(
                model=target_model,
                contents=prompt,
                config=self._build_config(target_model, use_low_thinking=True),
            )
            for chunk in response:
                if chunk.text:
                    yielded = True
                    yield chunk.text
        except Exception as e:
            if not yielded and self._is_thinking_unsupported(e):
                try:
                    response = client.models.generate_content_stream(
                        model=target_model,
                        contents=prompt,
                        config=self._build_config(target_model, use_low_thinking=False),
                    )
                    for chunk in response:
                        if chunk.text:
                            yielded = True
                            yield chunk.text
                    return
                except Exception as retry_err:
                    e = retry_err
            if not yielded and self._is_transient_unavailable(e) and target_model != FALLBACK_GEMINI_MODEL:
                try:
                    response = client.models.generate_content_stream(
                        model=FALLBACK_GEMINI_MODEL,
                        contents=prompt,
                        config=self._build_config(FALLBACK_GEMINI_MODEL, use_low_thinking=True),
                    )
                    for chunk in response:
                        if chunk.text:
                            yield chunk.text
                    return
                except Exception as fallback_err:
                    yield f"Error with Google Gemini API: {str(fallback_err)}"
                    return
            yield f"Error with Google Gemini API: {str(e)}"

    def generate_answer(
        self,
        prompt: str,
        provider: str = "Gemini",
        model: str = DEFAULT_GEMINI_MODEL,
        stream: bool = False,
    ):
        client, error_msg = self._get_client()
        if error_msg:
            if stream:
                def error_stream():
                    yield error_msg
                return error_stream()
            return error_msg

        target_model = self._resolve_model(model)
        if stream:
            return self._generate_stream(client, target_model, prompt)
        return self._generate_sync(client, target_model, prompt)


llm_manager = LLMManager()
