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

export interface FixtureScenario {
  id: string;
  /** Подпись кнопки в переключателе. */
  label: string;
  /** Ответ сервера; null — имитация ошибки связи (состояние NO_DATA). */
  response: unknown | null;
}

/** Время, на которое «сняты» фикстуры. В режиме фикстур часы стоят на нём. */
export const FIXTURE_NOW = '2026-10-07T16:00:00+07:00';

export const FIXTURE_SCENARIOS: FixtureScenario[] = [
  { id: 'occupied', label: 'Занято', response: occupied },
  { id: 'occupied-parallel', label: 'Две пары сразу', response: occupiedParallel },
  { id: 'free-until-next', label: 'Свободно до пары', response: freeUntilNext },
  { id: 'no-more-classes', label: 'Занятий больше нет', response: noMoreClasses },
  { id: 'no-data', label: 'Нет связи', response: null },
  // Проверка вёрстки на неудобных данных.
  { id: 'long-names', label: 'Длинные названия', response: longNames },
  { id: 'parallel-long', label: 'Три пары, длинные', response: parallelLong },
];
