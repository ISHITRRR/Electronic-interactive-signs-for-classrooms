import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidRoomId, resolveRoomId } from './roomId';

test('аудитория из адреса страницы', () => {
  assert.equal(resolveRoomId('?room=313'), '313');
  assert.equal(resolveRoomId('?room=%20315%20'), '315');
});

test('адрес важнее VITE_ROOM_ID', () => {
  assert.equal(resolveRoomId('?room=314', '313'), '314');
});

test('без ?room= берётся VITE_ROOM_ID', () => {
  assert.equal(resolveRoomId('', '313'), '313');
  assert.equal(resolveRoomId('?debug=1', '313'), '313');
});

test('ничего не указано — null', () => {
  assert.equal(resolveRoomId(''), null);
  assert.equal(resolveRoomId('', ''), null);
  assert.equal(resolveRoomId('', '   '), null);
});

test('ошибка в ?room= — null, без подмены на VITE_ROOM_ID', () => {
  assert.equal(resolveRoomId('?room=', '313'), null);
  assert.equal(resolveRoomId('?room=31%2F3', '313'), null);
  assert.equal(resolveRoomId('?room=../admin', '313'), null);
});

test('допустимые id', () => {
  assert.ok(isValidRoomId('313'));
  assert.ok(isValidRoomId('k10-313'));
  assert.ok(!isValidRoomId('313 314'));
  assert.ok(!isValidRoomId('аудитория'));
  assert.ok(!isValidRoomId('1'.repeat(33)));
});
