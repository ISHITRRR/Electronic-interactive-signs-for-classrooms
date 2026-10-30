/**
 * Правила опроса сервера. Вынесены из хука в чистые функции, чтобы их
 * можно было проверить тестами без React и без сети.
 */
import type { ScheduleData } from '../types/schedule';
import { HttpError } from './client';
import { InvalidScheduleError } from './mapSchedule';

/** Обычный интервал опроса. */
export const POLL_INTERVAL_MS = 60_000;

/** После неудачного запроса пробуем снова быстрее. */
export const RETRY_INTERVAL_MS = 15_000;

/**
 * Сколько можно показывать последние полученные данные, если сервер
 * временно не отвечает. Дольше — статус может уже не соответствовать
 * действительности (пара закончилась), и честнее показать NO_DATA.
 */
export const STALE_AFTER_MS = 3 * 60_000;

/** Запас после границы пары: сервер должен успеть «увидеть» новую минуту. */
const BOUNDARY_GRACE_MS = 5_000;

/** Заглушка «нет данных» с сохранением того, что известно об аудитории. */
export function noDataFor(roomId: string, previous?: ScheduleData | null): ScheduleData {
  return {
    status: 'NO_DATA',
    roomName: previous?.roomName ?? roomId,
    roomKind: previous?.roomKind,
    building: previous?.building,
    capacity: previous?.capacity,
    currentLessons: [],
    updatedAt: previous?.updatedAt,
    scheduleUrl: previous?.scheduleUrl,
  };
}

/**
 * Ошибка, которую не исправит повторный запрос через пару секунд:
 * аудитории нет в базе или сервер шлёт данные, которые нельзя показать.
 * Такие ошибки сразу переводят табличку в NO_DATA.
 */
export function isPermanentError(error: unknown): boolean {
  if (error instanceof InvalidScheduleError) return true;
  if (error instanceof HttpError) return error.status >= 400 && error.status < 500;
  return false;
}

export interface FailureDecision {
  /** Что показывать после ошибки. */
  data: ScheduleData;
  /** Через сколько повторить запрос. */
  retryInMs: number;
}

/**
 * Что делать, когда запрос не удался.
 * Короткий сбой сети не должен мигать серым экраном: последние данные
 * держим до STALE_AFTER_MS. Постоянные ошибки — сразу NO_DATA.
 */
export function decideOnFailure(params: {
  roomId: string;
  error: unknown;
  previous: ScheduleData | null;
  lastSuccessAt: number | null;
  now: number;
}): FailureDecision {
  const { roomId, error, previous, lastSuccessAt, now } = params;

  const hasFreshData =
    previous !== null &&
    previous.status !== 'NO_DATA' &&
    lastSuccessAt !== null &&
    now - lastSuccessAt < STALE_AFTER_MS;

  if (!isPermanentError(error) && hasFreshData) {
    return { data: previous, retryInMs: RETRY_INTERVAL_MS };
  }

  return { data: noDataFor(roomId, previous), retryInMs: RETRY_INTERVAL_MS };
}

/**
 * Когда опросить сервер в следующий раз.
 * Обычно через POLL_INTERVAL_MS, но если раньше наступает граница пары
 * (конец текущей или начало следующей) — сразу после неё, чтобы статус
 * на двери сменился вовремя, а не с опозданием до минуты.
 */
export function nextPollDelay(
  data: ScheduleData,
  now: number,
  pollIntervalMs: number = POLL_INTERVAL_MS,
): number {
  const boundaries = [
    ...data.currentLessons.map((l) => Date.parse(l.endTime)),
    data.nextLesson ? Date.parse(data.nextLesson.startTime) : NaN,
  ].filter((t) => !Number.isNaN(t) && t > now);

  if (boundaries.length === 0) return pollIntervalMs;

  const untilBoundary = Math.min(...boundaries) - now + BOUNDARY_GRACE_MS;
  return Math.max(1_000, Math.min(pollIntervalMs, untilBoundary));
}
