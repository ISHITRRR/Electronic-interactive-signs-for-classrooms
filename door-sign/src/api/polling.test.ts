import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  decideOnFailure,
  nextPollDelay,
  POLL_INTERVAL_MS,
  RETRY_INTERVAL_MS,
  STALE_AFTER_MS,
} from './polling';
import { HttpError, NetworkError } from './client';
import { InvalidScheduleError, mapSchedule } from './mapSchedule';
import occupied from '../fixtures/occupied.json';
import noMoreClasses from '../fixtures/no-more-classes.json';

const data = mapSchedule(occupied);
const NOW = Date.parse('2026-10-07T16:00:00+07:00');

test('короткий обрыв сети: держим последние данные, повторяем быстрее', () => {
  const d = decideOnFailure({
    roomId: '313',
    error: new NetworkError('нет связи'),
    previous: data,
    lastSuccessAt: NOW - 60_000,
    now: NOW,
  });
  assert.equal(d.data, data);
  assert.equal(d.retryInMs, RETRY_INTERVAL_MS);
});

test('долгий обрыв: NO_DATA, номер и тип аудитории сохраняются, пары — нет', () => {
  const d = decideOnFailure({
    roomId: '313',
    error: new NetworkError('нет связи'),
    previous: data,
    lastSuccessAt: NOW - STALE_AFTER_MS - 1,
    now: NOW,
  });
  assert.equal(d.data.status, 'NO_DATA');
  assert.equal(d.data.roomName, '313');
  assert.equal(d.data.roomKind, 'Учебная аудитория');
  assert.deepEqual(d.data.currentLessons, []);
  assert.equal(d.data.nextLesson, undefined);
});

test('ошибка при самом первом запросе: NO_DATA с номером из конфигурации', () => {
  const d = decideOnFailure({
    roomId: '313',
    error: new NetworkError('нет связи'),
    previous: null,
    lastSuccessAt: null,
    now: NOW,
  });
  assert.equal(d.data.status, 'NO_DATA');
  assert.equal(d.data.roomName, '313');
});

test('постоянные ошибки (404, мусор в ответе) — NO_DATA сразу, даже со свежими данными', () => {
  for (const error of [new HttpError(404, 'u'), new InvalidScheduleError('x')]) {
    const d = decideOnFailure({ roomId: '313', error, previous: data, lastSuccessAt: NOW, now: NOW });
    assert.equal(d.data.status, 'NO_DATA', error.name);
  }
});

test('500 — временная ошибка, данные держим', () => {
  const d = decideOnFailure({
    roomId: '313',
    error: new HttpError(500, 'u'),
    previous: data,
    lastSuccessAt: NOW,
    now: NOW,
  });
  assert.equal(d.data.status, 'OCCUPIED');
});

test('опрос: обычный интервал, если до границы пары далеко', () => {
  // Пара кончается в 16:10, сейчас 16:00 — 10 минут больше минуты.
  assert.equal(nextPollDelay(data, NOW), POLL_INTERVAL_MS);
});

test('опрос: сразу после конца пары, если он ближе интервала', () => {
  const at = Date.parse('2026-10-07T16:09:30+07:00');
  // 30 с до 16:10 + 5 с запаса.
  assert.equal(nextPollDelay(data, at), 35_000);
});

test('опрос: пар нет — обычный интервал', () => {
  assert.equal(nextPollDelay(mapSchedule(noMoreClasses), NOW), POLL_INTERVAL_MS);
});
