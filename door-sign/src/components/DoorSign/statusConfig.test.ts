import assert from 'node:assert/strict';
import test from 'node:test';
import type { Lesson, ScheduleData } from '../../types/schedule';
import { getStatusView } from './statusConfig';

const first: Lesson = {
  discipline: 'Практика',
  startTime: '2026-10-07T14:35:00+07:00',
  endTime: '2026-10-07T16:10:00+07:00',
  groups: [],
};

const occupied: ScheduleData = {
  status: 'OCCUPIED',
  roomName: '313',
  busyUntil: '2026-10-07T18:05:00+07:00',
  currentLessons: [first],
  nextLesson: {
    ...first,
    startTime: '2026-10-07T16:10:00+07:00',
    endTime: '2026-10-07T18:05:00+07:00',
  },
};

test('при двух парах подряд плашка показывает время освобождения из API', () => {
  assert.deepEqual(getStatusView(occupied), { tone: 'busy', label: 'ЗАНЯТО', sub: 'до 18:05' });
});

test('без busyUntil плашка показывает окончание текущей пары', () => {
  assert.equal(getStatusView({ ...occupied, busyUntil: undefined }).sub, 'до 16:10');
});

test('статус показывает самое позднее окончание текущих параллельных занятий', () => {
  const second = { ...first, endTime: '2026-10-07T16:40:00+07:00' };
  assert.equal(getStatusView({ ...occupied, busyUntil: undefined, currentLessons: [second, first] }).sub, 'до 16:40');
});
