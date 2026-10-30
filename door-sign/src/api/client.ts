import type { ScheduleData } from '../types/schedule';
import { mapSchedule } from './mapSchedule';

/** Сколько ждём ответа сервера, прежде чем считать его недоступным. */
export const REQUEST_TIMEOUT_MS = 10_000;

/** Сервер ответил, но не 2xx. */
export class HttpError extends Error {
  constructor(public readonly status: number, url: string) {
    super(
      status === 404
        ? `Аудитория не найдена на сервере (404): ${url}`
        : `Сервер ответил ${status}: ${url}`,
    );
    this.name = 'HttpError';
  }
}

/** Сервер не ответил вовремя или до него не достучаться. */
export class NetworkError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'NetworkError';
  }
}

export interface FetchScheduleOptions {
  /** Адрес бэкенда без слэша в конце: «http://localhost:8000». */
  baseUrl: string;
  /** Внешняя отмена — хук отменяет запрос при размонтировании. */
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Подмена fetch для тестов. */
  fetchImpl?: typeof fetch;
}

/** Путь к статусу аудитории — как в app/main.py. */
export function scheduleUrl(baseUrl: string, roomId: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/auditoriums/${encodeURIComponent(roomId)}/status`;
}

/**
 * Загрузка и разбор расписания аудитории.
 * Любая проблема — сеть, таймаут, HTTP-ошибка, битый JSON, странные данные —
 * заканчивается исключением. Решение «показать NO_DATA» принимает хук.
 */
export async function fetchSchedule(
  roomId: string,
  { baseUrl, signal, timeoutMs = REQUEST_TIMEOUT_MS, fetchImpl = fetch }: FetchScheduleOptions,
): Promise<ScheduleData> {
  const url = scheduleUrl(baseUrl, roomId);

  // Таймаут и внешняя отмена собраны вручную, а не через AbortSignal.timeout()
  // и AbortSignal.any(): те появились только в Chrome 103 и 116, а на панелях
  // бывают старые WebView — там запрос падал бы, ещё не начавшись.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    let response: Response;
    try {
      response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch (err) {
      // Внешнюю отмену пробрасываем как есть: это не ошибка связи.
      if (signal?.aborted) throw err;
      if (timedOut) {
        throw new NetworkError(`Сервер не ответил за ${timeoutMs / 1000} с: ${url}`, { cause: err });
      }
      throw new NetworkError(`Нет связи с сервером: ${url}`, { cause: err });
    }

    if (!response.ok) throw new HttpError(response.status, url);

    let body: unknown;
    try {
      body = await response.json();
    } catch (err) {
      if (signal?.aborted) throw err;
      throw new NetworkError(
        timedOut ? `Сервер не дослал ответ за ${timeoutMs / 1000} с: ${url}` : `Сервер прислал не JSON: ${url}`,
        { cause: err },
      );
    }

    return mapSchedule(body);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
