import random
import threading
import time

class CircuitOpenError(Exception):
    """Цепь разомкнута: сервис временно не опрашиваем."""

class CircuitBreaker:
    """closed -> (N ошибок подряд) -> open -> (пауза) -> half_open -> closed/open."""

    def __init__(self, failure_threshold=3, reset_timeout=30.0):
        self.failure_threshold = failure_threshold
        self.reset_timeout = reset_timeout
        self.failures = 0
        self.opened_at = None
        self._lock = threading.Lock()

    @property
    def state(self):
        if self.opened_at is None:
            return "closed"
        if time.monotonic() - self.opened_at >= self.reset_timeout:
            return "half_open"
        return "open"

    def before_call(self):
        if self.state == "open":
            raise CircuitOpenError("Сервис временно недоступен, запросы приостановлены")

    def on_success(self):
        with self._lock:
            self.failures = 0
            self.opened_at = None

    def on_failure(self):
        with self._lock:
            self.failures += 1
            if self.state == "half_open" or self.failures >= self.failure_threshold:
                self.opened_at = time.monotonic()

def call_with_retry(
    func,
    *,
    retry_on,
    attempts=3,
    base_delay=0.5,
    max_delay=8.0,
    breaker=None,
    is_retryable=None,
    sleep=time.sleep,
):
    """Повторяет func при временных ошибках: пауза растёт вдвое с каждой попыткой
    и случайно «размывается» (jitter), чтобы повторы не били в сервис одновременно."""
    last = None
    for attempt in range(1, attempts + 1):
        if breaker:
            breaker.before_call()
        try:
            result = func()
        except retry_on as exc:
            if is_retryable and not is_retryable(exc):
                raise  # ошибка не временная, повтор не поможет
            last = exc
            if breaker:
                breaker.on_failure()
        else:
            if breaker:
                breaker.on_success()
            return result
        if attempt < attempts:
            sleep(random.uniform(0, min(max_delay, base_delay * 2 ** (attempt - 1))))
    raise last