import week from './room313_kc_tpu_2026-11-23.json';
import type { ApiLesson, ApiScheduleResponse } from '../api/types';

// Только тестовый адаптер. Не меняет формат живого API.
export function weekSnapshot(date: string, time: string): ApiScheduleResponse {
  return weekFixture(date, time).response;
}

export function weekFixture(date: string, time: string) {
  const [day, month, year] = date.split('.');
  const iso = (clock: string) => `${year}-${month}-${day}T${clock.padStart(5, '0')}:00+07:00`;
  const now = iso(time);
  const lessons: ApiLesson[] = week.lessons.filter(l => l.date === date).map(l => {
    const [start, end] = l.time.split('-');
    return { title: l.subject, kind: l.kind, start: iso(start), end: iso(end),
      teacher: l.teacher || null, groups: l.groups.split(',').map(g => g.trim()).filter(Boolean),
      program: null, level: null };
  }).sort((a, b) => a.start.localeCompare(b.start));
  const current = lessons.filter(l => l.start <= now && now < l.end);
  const nextIndex = lessons.findIndex(l => l.start > now);
  const next = lessons[nextIndex] ?? null;
  const response: ApiScheduleResponse = {
    auditorium: { id: 313, number: week.room, building: week.building, type: null, seats: null },
    status: current.length ? 'busy' : next ? 'free_until_next' : 'no_more_classes',
    busy_until: lessons.map(l => l.end).sort().at(-1) ?? null,
    updated_at: now, current_lesson: current[0] ?? null, current_lessons: current, next_lesson: next,
  };
  const additionalNextLessons = next
    ? lessons.slice(nextIndex + 1).filter(lesson => lesson.start === next.start)
    : [];
  return { response, additionalNextLessons };
}
