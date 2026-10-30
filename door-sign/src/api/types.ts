/**
 * Ответ бэкенда: GET /auditoriums/{id}/status (app/main.py).
 *
 * Описан ровно так, как его отдаёт сервер сейчас. Поля, помеченные «появится»,
 * в ответе пока нет — маппер их уже понимает, поэтому когда бэкенд их добавит,
 * на фронте ничего менять не придётся.
 */

export type ApiStatus = 'busy' | 'free_until_next' | 'no_more_classes';

export interface ApiLesson {
  title: string;
  kind: string | null;
  /** ISO 8601 со смещением: «2026-10-07T14:35:00+07:00». */
  start: string;
  end: string;
  teacher: string | null;
  groups: string[];
  program: string | null;
  level: string | null;
}

export interface ApiAuditorium {
  id: number;
  number: string;
  type: string | null;
  seats: number | null;
  /** Появится: корпус / подразделение. */
  building?: string | null;
}

export interface ApiScheduleResponse {
  auditorium: ApiAuditorium;
  status: ApiStatus;
  /** Конец последней пары дня (ISO) или null, если пар нет. */
  busy_until: string | null;
  updated_at: string;
  /** Сейчас сервер отдаёт одну пару. */
  current_lesson: ApiLesson | null;
  /** Появится: все пары, идущие одновременно. Если есть — важнее current_lesson. */
  current_lessons?: ApiLesson[];
  next_lesson: ApiLesson | null;
  /** Появится: ссылка на расписание аудитории для QR. */
  schedule_url?: string | null;
}
