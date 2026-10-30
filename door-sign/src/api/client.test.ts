import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchSchedule, HttpError, NetworkError, scheduleUrl } from './client';
import { InvalidScheduleError } from './mapSchedule';
import occupied from '../fixtures/occupied.json';

const BASE = 'http://localhost:8000';

function fakeFetch(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  const calls: string[] = [];
  const impl = ((url: string, init?: RequestInit) => {
    calls.push(url);
    return handler(url, init);
  }) as typeof fetch;
  return { impl, calls };
}

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

test('путь совпадает с бэкендом: /auditoriums/{id}/status', () => {
  assert.equal(scheduleUrl(BASE, '313'), 'http://localhost:8000/auditoriums/313/status');
  assert.equal(scheduleUrl(`${BASE}/`, '313'), 'http://localhost:8000/auditoriums/313/status');
});

test('успешный ответ разбирается маппером', async () => {
  const { impl, calls } = fakeFetch(() => json(occupied));
  const data = await fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl });
  assert.equal(data.status, 'OCCUPIED');
  assert.deepEqual(calls, ['http://localhost:8000/auditoriums/313/status']);
});

test('404 — HttpError с понятным текстом', async () => {
  const { impl } = fakeFetch(() => json({ detail: 'Аудитория не найдена' }, 404));
  await assert.rejects(fetchSchedule('999', { baseUrl: BASE, fetchImpl: impl }), (err) => {
    assert.ok(err instanceof HttpError);
    assert.equal(err.status, 404);
    assert.match(err.message, /не найдена/);
    return true;
  });
});

test('500 — HttpError', async () => {
  const { impl } = fakeFetch(() => Promise.resolve(new Response('oops', { status: 500 })));
  await assert.rejects(fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl }), HttpError);
});

test('не JSON — NetworkError', async () => {
  const { impl } = fakeFetch(() => Promise.resolve(new Response('<html>nginx</html>')));
  await assert.rejects(fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl }), NetworkError);
});

test('сервер лежит — NetworkError', async () => {
  const { impl } = fakeFetch(() => Promise.reject(new TypeError('fetch failed')));
  await assert.rejects(fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl }), /Нет связи/);
});

test('сервер молчит — NetworkError по таймауту', async () => {
  const { impl } = fakeFetch(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  );
  await assert.rejects(
    fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl, timeoutMs: 50 }),
    /не ответил/,
  );
});

test('внешняя отмена — не «нет связи», а исходная ошибка отмены', async () => {
  const { impl } = fakeFetch(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      }),
  );
  const controller = new AbortController();
  const pending = fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, (err) => {
    assert.ok(!(err instanceof NetworkError));
    assert.equal((err as Error).name, 'AbortError');
    return true;
  });
});

test('странные данные — InvalidScheduleError', async () => {
  const { impl } = fakeFetch(() => json({ ...occupied, status: 'maintenance' }));
  await assert.rejects(fetchSchedule('313', { baseUrl: BASE, fetchImpl: impl }), InvalidScheduleError);
});
