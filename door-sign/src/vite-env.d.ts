/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Адрес бэкенда, например http://localhost:8000. */
  readonly VITE_API_URL?: string;
  /** id аудитории в базе бэкенда. */
  readonly VITE_ROOM_ID?: string;
  /** api — живой сервер, fixtures — сохранённые ответы без сети. */
  readonly VITE_DATA_SOURCE?: 'api' | 'fixtures';
  /** Шаблон ссылки на расписание аудитории для QR: {id} и {room}. */
  readonly VITE_SCHEDULE_URL_TEMPLATE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
