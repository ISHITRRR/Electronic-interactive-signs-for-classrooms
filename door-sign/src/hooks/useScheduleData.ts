import { useEffect, useRef, useState } from 'react';
import type { ScheduleData } from '../types/schedule';
import type { DataSource } from '../config';
import { fetchSchedule } from '../api/client';
import { mapSchedule } from '../api/mapSchedule';
import { decideOnFailure, nextPollDelay, noDataFor, POLL_INTERVAL_MS } from '../api/polling';
import { FIXTURE_NOW, FIXTURE_SCENARIOS } from '../fixtures';

export interface UseScheduleDataOptions {
  /** Откуда брать данные: живой сервер или фикстуры. */
  source: DataSource;
  /** Адрес бэкенда — для source = 'api'. */
  baseUrl: string;
  /** Какую фикстуру показать — для source = 'fixtures'. */
  fixtureId?: string;
  pollIntervalMs?: number;
}

export interface UseScheduleDataResult {
  data: ScheduleData;
  /** Первый запрос ещё не завершился. */
  isLoading: boolean;
  /** Последняя ошибка; null, если последний запрос успешен. */
  error: Error | null;
  refetch: () => void;
}

/** Что писать вместо номера, пока аудитория не указана. */
export const NO_ROOM = '—';

function asError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

/** Данные из фикстуры, прогнанные через тот же маппер, что и ответ сервера. */
function fromFixture(roomId: string, fixtureId: string | undefined) {
  const scenario = FIXTURE_SCENARIOS.find((s) => s.id === fixtureId) ?? FIXTURE_SCENARIOS[0];
  if (scenario.response === null) {
    // Имитация обрыва после успешной загрузки обычного сценария этой аудитории.
    const baseline = mapSchedule(FIXTURE_SCENARIOS[0].response);
    const previous = baseline.roomName === roomId ? baseline : undefined;
    return { data: noDataFor(roomId, previous), error: new Error('Фикстура: имитация обрыва связи') };
  }
  try {
    const data = mapSchedule(scenario.response, scenario.additionalNextLessons);
    const age = scenario.scheduleImportedAt
      ? Date.parse(scenario.now ?? FIXTURE_NOW) - Date.parse(scenario.scheduleImportedAt)
      : 0;
    return { data: age > 24 * 60 * 60_000 ? noDataFor(roomId, data) : data, error: null };
  } catch (err) {
    return { data: noDataFor(roomId), error: asError(err) };
  }
}

/**
 * Источник данных таблички.
 *
 * Режим api: опрашивает сервер раз в минуту и сразу после границы пары.
 * Короткие сбои сети переживает на последних данных (до 3 минут),
 * дальше — NO_DATA. Без аудитории (roomId = null) — сразу NO_DATA.
 * Режим fixtures: отдаёт выбранную фикстуру, без сети.
 */
export function useScheduleData(
  roomId: string | null,
  { source, baseUrl, fixtureId, pollIntervalMs = POLL_INTERVAL_MS }: UseScheduleDataOptions,
): UseScheduleDataResult {
  const [data, setData] = useState<ScheduleData>(() => noDataFor(roomId ?? NO_ROOM));
  const [isLoading, setIsLoading] = useState(source === 'api' && roomId !== null);
  const [error, setError] = useState<Error | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // Последние успешные данные — нужны, чтобы пережить короткий обрыв связи.
  const lastGood = useRef<{ data: ScheduleData; at: number } | null>(null);

  useEffect(() => {
    if (source === 'fixtures') {
      const result = fromFixture(roomId ?? NO_ROOM, fixtureId);
      setData(result.data);
      setError(result.error);
      setIsLoading(false);
      return;
    }

    // Аудитория не указана в адресе и в настройках — спрашивать сервер не о чем.
    if (roomId === null) {
      setData(noDataFor(NO_ROOM));
      setError(new Error('Аудитория не указана: добавьте ?room=<id> в адрес страницы'));
      setIsLoading(false);
      return;
    }
    const room = roomId;

    const controller = new AbortController();
    let timer: number | undefined;

    const schedule = (delay: number) => {
      if (!controller.signal.aborted) timer = window.setTimeout(load, delay);
    };

    const load = async () => {
      try {
        const fresh = await fetchSchedule(room, { baseUrl, signal: controller.signal });
        if (controller.signal.aborted) return;
        lastGood.current = { data: fresh, at: Date.now() };
        setData(fresh);
        setError(null);
        schedule(nextPollDelay(fresh, Date.now(), pollIntervalMs));
      } catch (err) {
        if (controller.signal.aborted) return;
        const decision = decideOnFailure({
          roomId: room,
          error: err,
          previous: lastGood.current?.data ?? null,
          lastSuccessAt: lastGood.current?.at ?? null,
          now: Date.now(),
        });
        // eslint-disable-next-line no-console
        console.warn('[DoorSign] не удалось получить расписание:', err);
        setData(decision.data);
        setError(asError(err));
        schedule(decision.retryInMs);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void load();

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [roomId, source, baseUrl, fixtureId, pollIntervalMs, reloadToken]);

  return {
    data,
    isLoading,
    error,
    refetch: () => setReloadToken((t) => t + 1),
  };
}
