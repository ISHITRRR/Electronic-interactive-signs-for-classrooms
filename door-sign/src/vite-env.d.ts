/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Адрес бэкенда, например http://localhost:8000. */
  readonly VITE_API_URL?: string;
  /** id аудитории в базе бэкенда. */
  readonly VITE_ROOM_ID?: string;
  /** api — живой сервер, fixtures — сохранённые ответы без сети. */
  readonly VITE_DATA_SOURCE?: 'api' | 'fixtures';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
