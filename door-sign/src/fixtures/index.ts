/**
 * Фикстуры — сохранённые ответы сервера для разработки без бэкенда.
 *
 * Файлы *.json лежат в том же формате, что отдаёт GET /auditoriums/{id}/status,
 * и проходят через тот же маппер, что и живой ответ. Поэтому переключатель
 * состояний проверяет не только вёрстку, но и разбор данных.
 */
import occupied from './occupied.json';
import occupiedParallel from './occupied-parallel.json';
import freeUntilNext from './free-until-next.json';
import noMoreClasses from './no-more-classes.json';
import longNames from './long-names.json';
import parallelLong from './parallel-long.json';

import manyGroups from './many-groups.json';
import sixLong from './six-long.json';
import sixLessons from './six-lessons.json';
import { weekFixture } from './week';
import type { ApiLesson } from '../api/types';

export interface FixtureScenario {
  id: string;
  /** Подпись кнопки в переключателе. */
  label: string;
  /** Ответ сервера; null — имитация ошибки связи (состояние NO_DATA). */
  response: unknown | null;
  additionalNextLessons?: ApiLesson[];
  now?: string;
  freeAllDay?: boolean;
  scheduleImportedAt?: string;
}

/** Время, на которое «сняты» фикстуры. В режиме фикстур часы стоят на нём. */
export const FIXTURE_NOW = '2026-10-07T16:00:00+07:00';

function weekly(id: string, label: string, date: string, time: string): FixtureScenario {
  const snapshot = weekFixture(date, time);
  return { id, label, ...snapshot, now: snapshot.response.updated_at };
}

const additionalNextLessons = [
  { ...occupied.next_lesson, title: 'Базы данных', groups: ['8ПМ63'] },
  { ...occupied.next_lesson, title: 'Компьютерные сети', groups: ['8ПМ64'] },
];

export const FIXTURE_SCENARIOS: FixtureScenario[] = [
  { id: 'occupied', label: 'Занято', response: occupied },
  { id: 'occupied-parallel', label: 'Две пары сразу', response: occupiedParallel },
  { id: 'free-until-next', label: 'Свободно до пары', response: freeUntilNext },
  { id: 'occupied-next-parallel', label: 'Занято · далее 3 пары', response: occupied, additionalNextLessons },
  { id: 'free-next-parallel', label: 'Свободно · далее 3 пары', response: freeUntilNext, additionalNextLessons },
  { id: 'no-more-classes', label: 'Занятий больше нет', response: noMoreClasses },
  { id: 'no-data', label: 'Нет связи', response: null },
  // Проверка вёрстки на неудобных данных.
  { id: 'long-names', label: 'Длинные названия', response: longNames },
  { id: 'parallel-long', label: 'Три пары, длинные', response: parallelLong },
  { id: 'many-groups', label: '20 групп', response: manyGroups },
  { id: 'six-lessons', label: '6 пар', response: sixLessons },
  { id: 'six-long', label: '6 длинных пар', response: sixLong },
  weekly('week-long', '24.11 09:00', '24.11.2026', '09:00'),
  weekly('week-break', '24.11 10:10', '24.11.2026', '10:10'),
  weekly('week-end', '24.11 20:10', '24.11.2026', '20:10'),
  weekly('week-parallel', '25.11 11:00', '25.11.2026', '11:00'),
  weekly('week-window', '26.11 13:00', '26.11.2026', '13:00'),
  weekly('week-parallel-2', '26.11 15:00', '26.11.2026', '15:00'),
  {
    id: 'free-all-day', label: 'Свободно весь день', freeAllDay: true,
    response: { ...noMoreClasses, auditorium: occupied.auditorium, busy_until: null },
  },
  {
    id: 'old-schedule', label: 'Расписание давно не обновлялось',
    response: occupied, scheduleImportedAt: '2026-10-07T12:10:00+07:00',
  },
  {
    id: 'expired-schedule', label: 'Расписание старше 24 часов',
    response: occupied, scheduleImportedAt: '2026-10-06T15:59:00+07:00',
  },
];
