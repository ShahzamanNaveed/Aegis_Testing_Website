from fastapi import HTTPException, status


def not_found(entity: str, entity_id: int | str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"{entity} ({entity_id}) not found",
    )


def forbidden(detail: str = "Not authorized to access this resource") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=detail,
    )
