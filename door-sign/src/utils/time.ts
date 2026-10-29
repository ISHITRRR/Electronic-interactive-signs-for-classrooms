/** Утилиты работы со временем таблички. Всё считается в минутах от начала суток. */

const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

/** «16:00» -> 960. Возвращает null, если строку не удалось разобрать. */
export function toMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** Date -> «16:00». */
export function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Date -> «Ср, 07.10». */
export function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${day}.${month}`;
}

/** «14:35–16:10» -> { start: 875, end: 970 }. Понимает и дефис, и тире. */
export function parseRange(range: string): { start: number; end: number } | null {
  const [rawStart, rawEnd] = range.split(/[–—-]/);
  if (!rawStart || !rawEnd) return null;
  const start = toMinutes(rawStart);
  const end = toMinutes(rawEnd);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

export interface LessonProgress {
  /** Доля пройденного времени пары, 0…1. */
  ratio: number;
  /** Подпись под прогресс-баром. */
  note: string;
  /** Границы интервала для подписей слева и справа. */
  startLabel: string;
  endLabel: string;
}

/**
 * Прогресс текущей пары. Логика повторяет инлайн-скрипт из index.html:
 * до начала — 0 и «до начала N мин», во время — доля и «осталось N мин»,
 * после — 1 и «занятие завершено».
 */
export function getLessonProgress(range: string, now: Date): LessonProgress | null {
  const parsed = parseRange(range);
  if (!parsed) return null;

  const { start, end } = parsed;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const [startLabel, endLabel] = range.split(/[–—-]/).map((part) => part.trim());

  if (nowMinutes < start) {
    return { ratio: 0, note: `до начала ${start - nowMinutes} мин`, startLabel, endLabel };
  }
  if (nowMinutes <= end) {
    return {
      ratio: (nowMinutes - start) / (end - start),
      note: `осталось ${end - nowMinutes} мин`,
      startLabel,
      endLabel,
    };
  }
  return { ratio: 1, note: 'занятие завершено', startLabel, endLabel };
}

/** Начало пары из интервала: «16:30–18:05» -> «16:30». */
export function getRangeStart(range: string): string {
  return range.split(/[–—-]/)[0]?.trim() ?? '';
}

/** Окончание пары из интервала: «16:30–18:05» -> «18:05». */
export function getRangeEnd(range: string): string {
  return range.split(/[–—-]/)[1]?.trim() ?? '';
}
