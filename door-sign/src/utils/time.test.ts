import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatRange, formatTime, getLessonProgress } from './time';

// Тесты гоняются в разных TZ (см. npm test): результат обязан быть томским везде.
test(`время показывается по Томску (TZ процесса: ${process.env.TZ ?? 'системный'})`, () => {
  assert.equal(formatTime('2026-10-07T14:35:00+07:00'), '14:35');
  assert.equal(formatTime('2026-10-07T07:35:00Z'), '14:35');
  assert.equal(formatRange('2026-10-07T14:35:00+07:00', '2026-10-07T16:10:00+07:00'), '14:35–16:10');
});

test('дата: «Ср, 07.10»', () => {
  assert.equal(formatDate('2026-10-07T16:00:00+07:00'), 'Ср, 07.10');
});

test('дата не «перепрыгивает» на соседний день около полуночи', () => {
  // 00:30 по Томску — это ещё 6 октября в UTC.
  assert.equal(formatDate('2026-10-07T00:30:00+07:00'), 'Ср, 07.10');
});

const START = '2026-10-07T14:35:00+07:00';
const END = '2026-10-07T16:10:00+07:00';

test('прогресс во время пары', () => {
  const p = getLessonProgress(START, END, new Date('2026-10-07T16:00:00+07:00'));
  assert.ok(p);
  assert.equal(p.note, 'осталось 10 мин');
  assert.ok(Math.abs(p.ratio - 85 / 95) < 1e-9);
  assert.equal(p.startLabel, '14:35');
  assert.equal(p.endLabel, '16:10');
});

test('прогресс до начала и после конца', () => {
  const before = getLessonProgress(START, END, new Date('2026-10-07T14:20:00+07:00'));
  assert.equal(before?.ratio, 0);
  assert.equal(before?.note, 'до начала 15 мин');

  const after = getLessonProgress(START, END, new Date('2026-10-07T16:30:00+07:00'));
  assert.equal(after?.ratio, 1);
  assert.equal(after?.note, 'занятие завершено');
});

test('прогресс: неполная минута округляется вверх, а не в «осталось 0 мин»', () => {
  const p = getLessonProgress(START, END, new Date('2026-10-07T16:09:30+07:00'));
  assert.equal(p?.note, 'осталось 1 мин');
});

test('прогресс: битые даты и перевёрнутый интервал — null', () => {
  assert.equal(getLessonProgress('нет', END, new Date()), null);
  assert.equal(getLessonProgress(END, START, new Date()), null);
});
