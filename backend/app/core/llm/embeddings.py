from fastapi import HTTPException, status
import httpx

from app.core.config import settings


async def embed_text(text: str, model: str | None = None) -> list[float]:
    """Generate a dense embedding vector for a single text string via local Ollama."""
    vectors = await embed_batch([text], model=model)
    return vectors[0]


async def embed_batch(texts: list[str], model: str | None = None) -> list[list[float]]:
    """Generate embedding vectors for a batch of texts via Ollama /api/embed."""
    if not texts:
        return []

    embed_model = model or settings.OLLAMA_EMBED_MODEL
    base_url = settings.OLLAMA_BASE_URL.rstrip("/")

    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            resp = await client.post(
                f"{base_url}/api/embed",
                json={"model": embed_model, "input": texts},
            )
            if resp.status_code == 404:
                # Fallback for older Ollama versions using /api/embeddings
                results: list[list[float]] = []
                for item in texts:
                    r = await client.post(
                        f"{base_url}/api/embeddings",
                        json={"model": embed_model, "prompt": item},
                    )
                    r.raise_for_status()
                    results.append(r.json()["embedding"])
                return results

            resp.raise_for_status()
            return resp.json()["embeddings"]
        except httpx.ConnectError:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Ollama is not reachable at {base_url}. Please start Ollama.",
            )
        except httpx.HTTPStatusError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Ollama embedding error ({exc.response.status_code}): {exc.response.text}",
            )
