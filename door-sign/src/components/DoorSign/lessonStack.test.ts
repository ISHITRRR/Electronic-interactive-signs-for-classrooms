import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessonsWord, MAX_STACK_ROWS, planLessonStack } from './lessonStack';
import type { Lesson } from '../../types/schedule';

const lesson = (discipline: string, start = '14:35', end = '16:10'): Lesson => ({
  startTime: `2026-10-07T${start}:00+07:00`,
  endTime: `2026-10-07T${end}:00+07:00`,
  discipline,
  type: 'практика',
  teacher: 'Иванов Иван Иванович',
  groups: ['8ВМ61'],
});

const many = (n: number) => Array.from({ length: n }, (_, i) => lesson(`Дисциплина ${i + 1}`));

test('до лимита — все пары, без строки «и ещё»', () => {
  for (let n = 2; n <= MAX_STACK_ROWS; n++) {
    const plan = planLessonStack(many(n));
    assert.equal(plan.rows.length, n);
    assert.equal(plan.hiddenCount, 0);
  }
});

test('сверх лимита — строк всегда столько же, последняя уходит под «и ещё N»', () => {
  for (const n of [5, 6, 12]) {
    const plan = planLessonStack(many(n));
    assert.equal(plan.rows.length + 1, MAX_STACK_ROWS, `n=${n}`);
    assert.equal(plan.hiddenCount, n - (MAX_STACK_ROWS - 1));
  }
});

test('одинаковое время — в шапке, в строках его нет', () => {
  const plan = planLessonStack(many(3));
  assert.equal(plan.sharedRange, '14:35–16:10');
  assert.equal(plan.rows[0].meta, 'Иванов Иван Иванович · 8ВМ61');
});

test('разное время — в каждой строке', () => {
  const plan = planLessonStack([lesson('А'), lesson('Б', '15:00', '16:30')]);
  assert.equal(plan.sharedRange, undefined);
  assert.equal(plan.rows[1].meta, '15:00–16:30 · Иванов Иван Иванович · 8ВМ61');
});

test('склонение', () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5, 11, 12, 21, 22, 25].map((n) => `${n} ${lessonsWord(n)}`),
    ['1 занятие', '2 занятия', '3 занятия', '4 занятия', '5 занятий', '11 занятий',
     '12 занятий', '21 занятие', '22 занятия', '25 занятий'],
  );
});
