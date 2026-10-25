import { useEffect, useState } from 'react';
import type { RoomStatus, ScheduleData } from '../types/schedule';
import { MOCK_DATA } from '../mocks/scheduleMocks';

/** Как часто табличка опрашивает бэкенд (мс). */
const POLL_INTERVAL_MS = 60_000;

export interface UseScheduleDataOptions {
  /** Принудительно показать конкретное состояние (dev-переключатель). */
  forcedStatus?: RoomStatus;
  /** Интервал опроса бэкенда. */
  pollIntervalMs?: number;
}

export interface UseScheduleDataResult {
  data: ScheduleData;
  isLoading: boolean;
  error: Error | null;
  /** Принудительно перезапросить расписание. */
  refetch: () => void;
}

/**
 * Источник данных для таблички.
 *
 * Сейчас отдаёт моки, интерфейс уже итоговый: когда появится API,
 * меняется только тело fetchSchedule — компонент трогать не нужно.
 */
export function useScheduleData(
  roomId: string,
  options: UseScheduleDataOptions = {},
): UseScheduleDataResult {
  const { forcedStatus, pollIntervalMs = POLL_INTERVAL_MS } = options;

  const [data, setData] = useState<ScheduleData>(MOCK_DATA.OCCUPIED);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    // Режим разработки: состояние задано переключателем, запрос не нужен.
    if (forcedStatus) {
      setData(MOCK_DATA[forcedStatus]);
      setIsLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      try {
        const schedule = await fetchSchedule(roomId);
        if (!cancelled) {
          setData(schedule);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          // Сеть недоступна — показываем заглушку вместо устаревшего расписания.
          setError(err instanceof Error ? err : new Error(String(err)));
          setData((prev) => ({ ...prev, status: 'NO_DATA' }));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    const timer = window.setInterval(load, pollIntervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [roomId, forcedStatus, pollIntervalMs, reloadToken]);

  return {
    data,
    isLoading,
    error,
    refetch: () => setReloadToken((token) => token + 1),
  };
}

/**
 * Загрузка расписания аудитории.
 *
 * TODO: Подключить реальный API бэкенда здесь.
 *
 * Ожидаемый контракт:
 *   GET /api/rooms/{roomId}/schedule  ->  ScheduleData (см. src/types/schedule.ts)
 *
 * Бэкенд сам вычисляет поле status по серверному времени — на табличке
 * не должно быть бизнес-логики «идёт пара / не идёт», иначе расхождение
 * часов устройства даст неверный статус.
 *
 * const response = await fetch(`${import.meta.env.VITE_API_URL}/rooms/${roomId}/schedule`, {
 *   headers: { Accept: 'application/json' },
 *   signal: AbortSignal.timeout(10_000),
 * });
 * if (!response.ok) throw new Error(`Schedule request failed: ${response.status}`);
 * return (await response.json()) as ScheduleData;
 */
async function fetchSchedule(roomId: string): Promise<ScheduleData> {
  void roomId;
  return MOCK_DATA.OCCUPIED;
}
