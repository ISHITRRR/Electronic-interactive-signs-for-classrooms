/**
 * Время на табличке.
 *
 * Сервер отдаёт моменты в ISO 8601 со смещением (+07:00), поэтому здесь
 * ничего не парсится руками: строка превращается в Date, а показывается
 * всегда по томскому времени — независимо от того, какой часовой пояс
 * выставлен на самой панели.
 */

/** Часовой пояс, в котором показываем время. Томск = Asia/Krasnoyarsk, UTC+7. */
export const DISPLAY_TIME_ZONE = 'Asia/Krasnoyarsk';

const timeFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: DISPLAY_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const weekdayFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: DISPLAY_TIME_ZONE,
  weekday: 'short',
});

const dayMonthFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: DISPLAY_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
});

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

/** «16:00». Принимает Date или ISO-строку. */
export function formatTime(value: Date | string): string {
  return timeFormat.format(toDate(value));
}

/** «Ср, 07.10». */
export function formatDate(value: Date | string): string {
  const date = toDate(value);
  const weekday = weekdayFormat.format(date).replace('.', '');
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized}, ${dayMonthFormat.format(date)}`;
}

/** «14:35–16:10». */
export function formatRange(start: string, end: string): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

export interface LessonProgress {
  /** Доля пройденного времени пары, 0…1. */
  ratio: number;
  /** Подпись под прогресс-баром. */
  note: string;
  startLabel: string;
  endLabel: string;
}

const MINUTE = 60_000;

/**
 * Прогресс пары: до начала — 0 и «до начала N мин», во время — доля
 * и «осталось N мин», после — 1 и «занятие завершено».
 * Возвращает null, если даты битые или конец раньше начала.
 */
export function getLessonProgress(
  start: string,
  end: string,
  now: Date,
): LessonProgress | null {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return null;

  const nowMs = now.getTime();
  const labels = { startLabel: formatTime(start), endLabel: formatTime(end) };

  if (nowMs < startMs) {
    return { ratio: 0, note: `до начала ${Math.ceil((startMs - nowMs) / MINUTE)} мин`, ...labels };
  }
  if (nowMs <= endMs) {
    return {
      ratio: (nowMs - startMs) / (endMs - startMs),
      note: `осталось ${Math.ceil((endMs - nowMs) / MINUTE)} мин`,
      ...labels,
    };
  }
  return { ratio: 1, note: 'занятие завершено', ...labels };
}
