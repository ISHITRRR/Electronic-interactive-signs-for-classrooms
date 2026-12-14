import os

import httpx

from app.resilience import CircuitBreaker, CircuitOpenError, call_with_retry

TIMEOUT = httpx.Timeout(connect=3.0, read=5.0, write=5.0, pool=3.0)
RETRYABLE_STATUS = {429, 500, 502, 503, 504}

breaker = CircuitBreaker(failure_threshold=3, reset_timeout=30)

class ServiceUnavailable(Exception):
    """Внешний сервис не ответил. Вызывающий код использует ответ по умолчанию."""

def _is_retryable(exc):
    if isinstance(exc, httpx.HTTPStatusError):
        return exc.response.status_code in RETRYABLE_STATUS
    return True  # таймаут или обрыв сети

def resilient_get(url, params=None):
    def request():
        with httpx.Client(timeout=TIMEOUT) as client:
            response = client.get(url, params=params)
            response.raise_for_status()
            return response.json()

    try:
        return call_with_retry(
            request,
            retry_on=(httpx.HTTPError,),
            is_retryable=_is_retryable,
            breaker=breaker,
        )
    except (CircuitOpenError, httpx.HTTPError) as exc:
        raise ServiceUnavailable(str(exc)) from exc