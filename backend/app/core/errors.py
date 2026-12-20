from fastapi import HTTPException, status


class AppError(HTTPException):
    def __init__(self, status_code: int, code: str, detail: str) -> None:
        super().__init__(status_code=status_code, detail={"code": code, "message": detail})


def unauthorized(detail: str = "Invalid credentials or session expired") -> AppError:
    return AppError(status.HTTP_401_UNAUTHORIZED, "UNAUTHORIZED", detail)


def forbidden(detail: str = "You do not have permission to perform this action") -> AppError:
    return AppError(status.HTTP_403_FORBIDDEN, "FORBIDDEN", detail)


def not_found(detail: str = "Requested resource not found") -> AppError:
    return AppError(status.HTTP_404_NOT_FOUND, "NOT_FOUND", detail)


def bad_request(detail: str = "Invalid request") -> AppError:
    return AppError(status.HTTP_400_BAD_REQUEST, "BAD_REQUEST", detail)


def rate_limited(detail: str = "Too many requests. Please try again shortly.") -> AppError:
    return AppError(status.HTTP_429_TOO_MANY_REQUESTS, "RATE_LIMITED", detail)
