import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekSnapshot } from './week';
import { mapSchedule } from '../api/mapSchedule';
import { FIXTURE_SCENARIOS } from './index';

test('Все непустые фикстуры принимаются существующим маппером', () => {
  for (const s of FIXTURE_SCENARIOS) if (s.response !== null) assert.ok(mapSchedule(s.response).roomName, s.id);
});
test('Два длинных занятия и границы пары', () => {
  const at = (time: string) => mapSchedule(weekSnapshot('24.11.2026', time));
  assert.equal(at('09:00').currentLessons[0].discipline, at('09:00').nextLesson?.discipline);
  assert.equal(at('10:05').status, 'FREE_UNTIL_NEXT');
  assert.equal(at('10:25').status, 'OCCUPIED');
  assert.equal(at('20:10').status, 'NO_MORE_CLASSES');
});
test('Одновременные занятия и неизвестный вид', () => {
  const data = mapSchedule(weekSnapshot('25.11.2026', '11:00'));
  assert.equal(data.currentLessons.length, 2);
  assert.ok(data.currentLessons.some(l => l.type === 'СМ'));
  assert.ok(data.currentLessons.every(l => l.groups.length === 0));
});
test('Нагрузочные сценарии', () => {
  const get = (id: string) => mapSchedule(FIXTURE_SCENARIOS.find(s => s.id === id)?.response);
  assert.equal(get('many-groups').currentLessons[0].groups.length, 20);
  assert.equal(get('six-long').currentLessons.length, 6);
  assert.equal(get('six-lessons').currentLessons.length, 6);
});
