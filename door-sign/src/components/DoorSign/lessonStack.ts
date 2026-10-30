import type { Lesson } from '../../types/schedule';
import { formatRange } from '../../utils/time';

/**
 * Сколько строк-пар помещается в блок «Сейчас» на экране 16:9 вместе
 * с шапкой, номером аудитории и QR. Проверено рендером на 1920×1080.
 */
export const MAX_STACK_ROWS = 4;

export interface StackRow {
  key: string;
  /** «Код ТПУ, практика». */
  title: string;
  /** «Кочегурова Е. А. · 8ВМ61» — время добавляется, только если у пар оно разное. */
  meta: string;
}

export interface StackPlan {
  /** Общий интервал, если у всех пар он одинаковый, — показывается в шапке блока. */
  sharedRange?: string;
  rows: StackRow[];
  /** Сколько пар не поместилось. */
  hiddenCount: number;
}

/**
 * Раскладка нескольких одновременных пар.
 * До MAX_STACK_ROWS — показываем все. Больше — на одну меньше и строку
 * «и ещё N»: последний слот уходит под неё, чтобы блок не вылез за экран.
 */
export function planLessonStack(lessons: Lesson[], maxRows: number = MAX_STACK_ROWS): StackPlan {
  const ranges = lessons.map((l) => formatRange(l.startTime, l.endTime));
  const sharedRange = ranges.every((r) => r === ranges[0]) ? ranges[0] : undefined;

  const visibleCount = lessons.length <= maxRows ? lessons.length : maxRows - 1;

  const rows = lessons.slice(0, visibleCount).map((lesson, i) => {
    const meta = [
      sharedRange ? undefined : ranges[i],
      lesson.teacher,
      lesson.groups.join(', ') || undefined,
    ].filter((part): part is string => Boolean(part));

    return {
      key: `${lesson.startTime}-${lesson.discipline}-${i}`,
      title: lesson.type ? `${lesson.discipline}, ${lesson.type}` : lesson.discipline,
      meta: meta.join(' · '),
    };
  });

  return { sharedRange, rows, hiddenCount: lessons.length - visibleCount };
}

/** «1 занятие», «3 занятия», «5 занятий». */
export function lessonsWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'занятие';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'занятия';
  return 'занятий';
}
