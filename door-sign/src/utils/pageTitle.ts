import type { ScheduleData } from '../types/schedule';

/** Название вкладки браузера: «АУД. 313 — Кибернетический центр · ТПУ». */
export function pageTitle(
  data: Pick<ScheduleData, 'roomName' | 'building'>,
  roomId: string | null,
): string {
  if (!roomId) return 'Табличка аудитории · ТПУ';
  const building = data.building ? ` — ${data.building}` : '';
  return `АУД. ${data.roomName}${building} · ТПУ`;
}
