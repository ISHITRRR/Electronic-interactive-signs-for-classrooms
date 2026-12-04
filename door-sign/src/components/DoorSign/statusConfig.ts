import type { Lesson, RoomStatus, ScheduleData } from '../../types/schedule';
import { formatTime } from '../../utils/time';

/** Тон плашки статуса: красная / зелёная / серая. */
export type StatusTone = 'busy' | 'free' | 'idle';

export interface StatusView {
  tone: StatusTone;
  /** Крупная надпись: ЗАНЯТО / СВОБОДНО / НЕТ ДАННЫХ. */
  label: string;
  /** Пояснение под надписью. */
  sub: string;
}

/** Описание плашки статуса. Единственное место, где живут эти тексты. */
export function currentOccupationEnd(lessons: Lesson[]): number {
  return Math.max(...lessons.map(lesson => Date.parse(lesson.endTime)));
}

export function getStatusView(data: ScheduleData, freeAllDay = false): StatusView {
  const busyEnd = data.busyUntil ? Date.parse(data.busyUntil) : currentOccupationEnd(data.currentLessons);
  const byStatus: Record<RoomStatus, () => StatusView> = {
    OCCUPIED: () => ({
      tone: 'busy',
      label: 'ЗАНЯТО',
      sub: Number.isFinite(busyEnd) ? `до ${formatTime(new Date(busyEnd))}` : 'идёт занятие',
    }),
    FREE_UNTIL_NEXT: () => ({
      tone: 'free',
      label: 'СВОБОДНО',
      sub: data.freeUntil ? `до ${formatTime(data.freeUntil)}` : 'до следующей пары',
    }),
    NO_MORE_CLASSES: () => ({
      tone: 'free',
      label: 'СВОБОДНО',
      sub: freeAllDay ? 'весь день' : 'до конца дня',
    }),
    NO_DATA: () => ({
      tone: 'idle',
      label: 'НЕТ ДАННЫХ',
      sub: 'расписание обновляется',
    }),
  };

  return byStatus[data.status]();
}
