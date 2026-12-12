import type { Lesson, RoomStatus, ScheduleData } from '../types/schedule';
import type { ApiLesson, ApiScheduleResponse, ApiStatus } from './types';

/** Ответ сервера не похож на расписание — показываем NO_DATA, а не мусор. */
export class InvalidScheduleError extends Error {
  constructor(message: string) {
    super(`Некорректный ответ сервера: ${message}`);
    this.name = 'InvalidScheduleError';
  }
}

const STATUS_MAP: Record<ApiStatus, RoomStatus> = {
  busy: 'OCCUPIED',
  free_until_next: 'FREE_UNTIL_NEXT',
  no_more_classes: 'NO_MORE_CLASSES',
};

/** Пустую строку и строку из пробелов считаем отсутствием значения. */
function text(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function mapLesson(raw: unknown, where: string): Lesson {
  if (!isObject(raw)) throw new InvalidScheduleError(`${where} — не объект`);

  const discipline = text(raw.title);
  if (!discipline) throw new InvalidScheduleError(`${where}.title пустое`);
  if (!isIsoDate(raw.start)) throw new InvalidScheduleError(`${where}.start не дата`);
  if (!isIsoDate(raw.end)) throw new InvalidScheduleError(`${where}.end не дата`);

  // Сервер отдаёт массив, но на случай старого формата понимаем и строку «8ПМ61, 8ПМ62».
  const groups = Array.isArray(raw.groups)
    ? raw.groups.map(text).filter((g): g is string => Boolean(g))
    : (text(raw.groups) ?? '').split(',').map((g) => g.trim()).filter(Boolean);

  return {
    startTime: raw.start,
    endTime: raw.end,
    discipline,
    type: text(raw.kind),
    teacher: text(raw.teacher),
    groups,
    program: text(raw.program),
    level: text(raw.level),
  };
}

function uniqueJoined(values: Array<string | undefined>): string | undefined {
  const unique = [...new Set(values.filter((v): v is string => Boolean(v)))];
  return unique.length > 0 ? unique.join('; ') : undefined;
}

/**
 * Склейка дублей: одна и та же пара (время, дисциплина, вид, преподаватель),
 * записанная отдельно на каждую группу, превращается в одну пару со всеми
 * группами. В выгрузках расписаний так бывает часто, и без склейки поточная
 * лекция на пять групп выглядела бы как пять разных занятий.
 * Порядок пар и групп сохраняется.
 */
export function mergeSameLessons(lessons: Lesson[]): Lesson[] {
  const byKey = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    const key = [
      Date.parse(lesson.startTime),
      Date.parse(lesson.endTime),
      lesson.discipline.toLowerCase(),
      lesson.type?.toLowerCase() ?? '',
      lesson.teacher?.toLowerCase() ?? '',
    ].join('|');
    const group = byKey.get(key);
    if (group) group.push(lesson);
    else byKey.set(key, [lesson]);
  }

  return [...byKey.values()].map((same) => {
    if (same.length === 1) return same[0];
    const [first] = same;
    return {
      ...first,
      groups: [...new Set(same.flatMap((l) => l.groups))],
      program: uniqueJoined(same.map((l) => l.program)),
      level: uniqueJoined(same.map((l) => l.level)),
    };
  });
}

/**
 * Перевод ответа бэкенда во внутреннюю модель таблички.
 *
 * Бросает InvalidScheduleError, если ответ нельзя безопасно показать:
 * неизвестный статус, нет номера аудитории, битые даты. Хук ловит ошибку
 * и переводит табличку в NO_DATA.
 */
export function mapSchedule(raw: unknown, additionalNextLessons?: readonly ApiLesson[]): ScheduleData {
  if (!isObject(raw)) throw new InvalidScheduleError('ответ не объект');
  const api = raw as Partial<ApiScheduleResponse> & Record<string, unknown>;

  const status = STATUS_MAP[api.status as ApiStatus];
  if (!status) throw new InvalidScheduleError(`неизвестный статус «${String(api.status)}»`);

  if (!isObject(api.auditorium)) throw new InvalidScheduleError('нет auditorium');
  const roomName = text(api.auditorium.number);
  if (!roomName) throw new InvalidScheduleError('нет auditorium.number');

  // Новый формат (массив) важнее старого (одна пара).
  const currentLessons = mergeSameLessons(
    Array.isArray(api.current_lessons)
      ? api.current_lessons.map((l, i) => mapLesson(l, `current_lessons[${i}]`))
      : api.current_lesson
        ? [mapLesson(api.current_lesson, 'current_lesson')]
        : [],
  );

  const next = api.next_lesson ? mapLesson(api.next_lesson, 'next_lesson') : undefined;
  const nextLessons = next && additionalNextLessons
    ? mergeSameLessons([
        next,
        ...additionalNextLessons
          .filter(lesson => Date.parse(lesson.start) === Date.parse(next.startTime))
          .map((lesson, i) => mapLesson(lesson, `additionalNextLessons[${i}]`)),
      ])
    : undefined;
  const nextLesson = nextLessons?.[0] ?? next;

  // Статус «занято» без единой пары показать нечем — это противоречие в данных.
  if (status === 'OCCUPIED' && currentLessons.length === 0) {
    throw new InvalidScheduleError('статус busy, но нет текущей пары');
  }

  const seats = api.auditorium.seats;

  return {
    status,
    roomName,
    roomKind: text(api.auditorium.type),
    building: text(api.auditorium.building),
    capacity: typeof seats === 'number' && seats > 0 ? seats : undefined,
    currentLessons,
    nextLesson,
    ...(nextLessons && { nextLessons }),
    // Отдельного поля «свободно до» сервер не отдаёт: это начало следующей пары.
    freeUntil: status === 'FREE_UNTIL_NEXT' ? nextLesson?.startTime : undefined,
    // busy_until сервер считает как конец последней пары дня — для занятой
    // аудитории это и есть «занята до». Для свободной поле не используем.
    busyUntil: status === 'OCCUPIED' && isIsoDate(api.busy_until) ? api.busy_until : undefined,
    updatedAt: isIsoDate(api.updated_at) ? api.updated_at : undefined,
    scheduleUrl: text(api.schedule_url),
  };
}
