import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillTemplate, isWebUrl, resolveScheduleUrl } from './scheduleLink';

const room = (over: Partial<{ scheduleUrl: string; roomName: string; status: string }> = {}) => ({
  roomName: '313',
  status: 'OCCUPIED' as const,
  ...over,
}) as Parameters<typeof resolveScheduleUrl>[0];

test('ссылка с сервера важнее шаблона', () => {
  assert.equal(
    resolveScheduleUrl(room({ scheduleUrl: 'https://tpu.ru/room/313' }), '313', 'https://x.ru/{id}'),
    'https://tpu.ru/room/313',
  );
});

test('без ссылки с сервера — по шаблону, {id} из настроек', () => {
  assert.equal(resolveScheduleUrl(room(), '4071', 'https://rasp.tpu.ru/room/{id}'), 'https://rasp.tpu.ru/room/4071');
});

test('{room} — номер аудитории, косая черта кодируется и не ломает адрес', () => {
  assert.equal(
    resolveScheduleUrl(room({ roomName: '201/6' }), '4071', 'https://rasp.tpu.ru/?room={room}'),
    'https://rasp.tpu.ru/?room=201%2F6',
  );
});

test('нет ни ссылки, ни шаблона — undefined, остаётся картинка', () => {
  assert.equal(resolveScheduleUrl(room(), '313', ''), undefined);
  assert.equal(resolveScheduleUrl(room(), '313', '   '), undefined);
  assert.equal(resolveScheduleUrl(room(), '313'), undefined);
});

test('{room} при отсутствии данных не подставляет id вместо номера', () => {
  assert.equal(
    resolveScheduleUrl(room({ status: 'NO_DATA', roomName: '4071' }), '4071', 'https://x.ru/{room}'),
    undefined,
  );
  // А шаблон с {id} работает и без данных — id известен из настроек.
  assert.equal(
    resolveScheduleUrl(room({ status: 'NO_DATA' }), '4071', 'https://x.ru/{id}'),
    'https://x.ru/4071',
  );
});

test('только http/https: мусор с сервера и из шаблона в QR не попадает', () => {
  assert.equal(resolveScheduleUrl(room({ scheduleUrl: 'javascript:alert(1)' }), '313'), undefined);
  assert.equal(resolveScheduleUrl(room({ scheduleUrl: 'не ссылка' }), '313'), undefined);
  assert.equal(resolveScheduleUrl(room(), '313', 'rasp.tpu.ru/{id}'), undefined);
  assert.equal(isWebUrl('http://localhost:8000/x'), true);
});

test('fillTemplate заменяет все вхождения', () => {
  assert.equal(fillTemplate('{id}-{id}', { id: '1' }), '1-1');
});
