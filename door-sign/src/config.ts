/**
 * Настройки из переменных окружения Vite (.env, .env.local).
 *
 *   VITE_API_URL      адрес бэкенда, по умолчанию http://localhost:8000
 *   VITE_ROOM_ID      id аудитории в базе — запасной вариант, если в адресе
 *                     страницы нет ?room=. Не задан и нет ?room= — «Нет данных».
 *   VITE_DATA_SOURCE  api | fixtures
 *                     fixtures — данные из src/fixtures, сервер не нужен,
 *                     в углу экрана переключатель состояний.
 *                     По умолчанию: fixtures в dev, api в production-сборке.
 *   VITE_SCHEDULE_URL_TEMPLATE
 *                     шаблон ссылки на расписание аудитории для QR, например
 *                     https://rasp.example.ru/room/{id}. Подстановки: {id} — id аудитории,
 *                     {room} — номер аудитории. Не задан — ссылка берётся из ответа
 *                     сервера (schedule_url), а если нет и её — QR из макета.
 */

export type DataSource = 'api' | 'fixtures';

const env = import.meta.env;

export const API_URL: string = env.VITE_API_URL || 'http://localhost:8000';

export const ROOM_ID: string = env.VITE_ROOM_ID || '';

export const DATA_SOURCE: DataSource =
  env.VITE_DATA_SOURCE === 'api' || env.VITE_DATA_SOURCE === 'fixtures'
    ? env.VITE_DATA_SOURCE
    : env.DEV
      ? 'fixtures'
      : 'api';

export const SCHEDULE_URL_TEMPLATE: string = env.VITE_SCHEDULE_URL_TEMPLATE || '';
