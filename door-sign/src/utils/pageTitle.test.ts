import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageTitle } from './pageTitle';

test('номер аудитории и корпус', () => {
  assert.equal(
    pageTitle({ roomName: '313', building: 'Кибернетический центр' }, '313'),
    'АУД. 313 — Кибернетический центр · ТПУ',
  );
});

test('без корпуса', () => {
  assert.equal(pageTitle({ roomName: '201' }, '201'), 'АУД. 201 · ТПУ');
});

test('аудитория не указана', () => {
  assert.equal(pageTitle({ roomName: '—' }, null), 'Табличка аудитории · ТПУ');
});
