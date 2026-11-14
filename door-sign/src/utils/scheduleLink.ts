/**
 * Ссылка для QR-кода — страница расписания аудитории.
 *
 * Как именно ТПУ будет отдавать ссылку, пока не решено, поэтому
 * поддерживаются оба варианта, и ни один не требует правки кода:
 *
 *   1. Сервер присылает готовую ссылку в ответе (поле schedule_url).
 *      Тогда делать ничего не нужно — она подхватится сама.
 *   2. Ссылка собирается по шаблону из .env.local:
 *        VITE_SCHEDULE_URL_TEMPLATE=https://rasp.example.ru/room/{id}
 *      {id}   — id аудитории (?room= или VITE_ROOM_ID),
 *      {room} — номер аудитории из ответа сервера («313», «201/6»).
 *
 * Ссылка с сервера важнее шаблона. Нет ни того, ни другого — undefined,
 * и табличка показывает прежнюю картинку.
 */
import type { ScheduleData } from '../types/schedule';

/** Только http/https: QR на двери не должен вести на что-то другое. */
export function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Подстановка в шаблон. Значения кодируются: «201/6» не сломает адрес. */
export function fillTemplate(template: string, values: { id: string; room?: string }): string | undefined {
  if (template.includes('{room}') && !values.room) return undefined;
  return template
    .replaceAll('{id}', encodeURIComponent(values.id))
    .replaceAll('{room}', encodeURIComponent(values.room ?? ''));
}

export function resolveScheduleUrl(
  data: Pick<ScheduleData, 'scheduleUrl' | 'roomName' | 'status'>,
  roomId: string,
  template?: string,
): string | undefined {
  if (data.scheduleUrl && isWebUrl(data.scheduleUrl)) return data.scheduleUrl;

  const pattern = template?.trim();
  if (!pattern) return undefined;

  // Пока данных нет, roomName — это просто id из настроек, а не номер аудитории.
  const hasRealRoom = data.status !== 'NO_DATA';
  const url = fillTemplate(pattern, { id: roomId, room: hasRealRoom ? data.roomName : undefined });
  return url && isWebUrl(url) ? url : undefined;
}
