from collections.abc import Awaitable, Callable
import json
from typing import Any
from fastapi import HTTPException, status
import httpx

from app.core.config import settings

ToolHandler = Callable[[dict[str, Any]], Awaitable[Any]]


class OllamaClient:
    """Async Ollama /api/chat client supporting system prompts and multi-turn tool calling."""

    def __init__(self, base_url: str | None = None, timeout: float = 120.0) -> None:
        self.base_url = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
        self.timeout = timeout

    async def chat(
        self,
        model: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
        tool_handlers: dict[str, ToolHandler] | None = None,
        temperature: float = 0.3,
        max_tool_rounds: int = 4,
    ) -> str:
        """Send a chat request to Ollama and execute any requested tool calls."""
        conversation = list(messages)
        handlers = tool_handlers or {}

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for _ in range(max_tool_rounds + 1):
                payload: dict[str, Any] = {
                    "model": model,
                    "messages": conversation,
                    "stream": False,
                    "options": {"temperature": temperature},
                }
                if tools:
                    payload["tools"] = tools

                try:
                    resp = await client.post(f"{self.base_url}/api/chat", json=payload)
                    resp.raise_for_status()
                except httpx.ConnectError:
                    raise HTTPException(
                        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                        detail=f"Ollama is not reachable at {self.base_url}. Please start Ollama.",
                    )
                except httpx.HTTPStatusError as exc:
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail=f"Ollama error ({exc.response.status_code}): {exc.response.text}",
                    )

                data = resp.json()
                assistant_msg = data.get("message", {})
                tool_calls = assistant_msg.get("tool_calls") or []

                if not tool_calls or not handlers:
                    return (assistant_msg.get("content") or "").strip()

                conversation.append(assistant_msg)

                for call in tool_calls:
                    fn = call.get("function", {})
                    name = fn.get("name", "")
                    raw_args = fn.get("arguments", {})
                    if isinstance(raw_args, str):
                        try:
                            args = json.loads(raw_args)
                        except json.JSONDecodeError:
                            args = {}
                    else:
                        args = raw_args or {}

                    handler = handlers.get(name)
                    if handler is None:
                        result: Any = {"error": f"Unknown tool '{name}'"}
                    else:
                        try:
                            result = await handler(args)
                        except Exception as exc:
                            result = {"error": str(exc)}

                    conversation.append(
                        {
                            "role": "tool",
                            "content": json.dumps(result, default=str),
                        }
                    )

        return "I reached the maximum number of tool steps for this request. Please try rephrasing."


ollama_client = OllamaClient()
