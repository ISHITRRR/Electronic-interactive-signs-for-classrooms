import pytest

from app.resilience import CircuitBreaker, CircuitOpenError, call_with_retry

def test_retry_until_success():
    calls = {"n": 0}

    def flaky():
        calls["n"] += 1
        if calls["n"] < 3:
            raise ConnectionError("обрыв")
        return "ok"

    result = call_with_retry(flaky, retry_on=(ConnectionError,), attempts=3, sleep=lambda s: None)
    assert result == "ok" and calls["n"] == 3

def test_gives_up_after_attempts():
    with pytest.raises(ConnectionError):
        call_with_retry(lambda: (_ for _ in ()).throw(ConnectionError()),
                        retry_on=(ConnectionError,), attempts=2, sleep=lambda s: None)

def test_non_retryable_error_raised_immediately():
    calls = {"n": 0}

    def bad():
        calls["n"] += 1
        raise ValueError("4xx")

    with pytest.raises(ValueError):
        call_with_retry(bad, retry_on=(ValueError,), is_retryable=lambda e: False,
                        attempts=5, sleep=lambda s: None)
    assert calls["n"] == 1

def test_breaker_opens_and_blocks_calls():
    breaker = CircuitBreaker(failure_threshold=2, reset_timeout=60)

    def down():
        raise ConnectionError()

    with pytest.raises((ConnectionError, CircuitOpenError)):
        call_with_retry(down, retry_on=(ConnectionError,), attempts=5,
                        breaker=breaker, sleep=lambda s: None)
    assert breaker.state == "open"
    with pytest.raises(CircuitOpenError):
        call_with_retry(down, retry_on=(ConnectionError,), breaker=breaker, sleep=lambda s: None)

def test_breaker_half_open_after_timeout():
    breaker = CircuitBreaker(failure_threshold=1, reset_timeout=0)
    breaker.on_failure()
    assert breaker.state == "half_open"
    breaker.on_success()
    assert breaker.state == "closed"