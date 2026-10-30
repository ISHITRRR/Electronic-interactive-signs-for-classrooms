import type { RoomStatus, ScheduleData } from '../../types/schedule';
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
export function getStatusView(data: ScheduleData): StatusView {
  const byStatus: Record<RoomStatus, () => StatusView> = {
    OCCUPIED: () => ({
      tone: 'busy',
      label: 'ЗАНЯТО',
      sub: data.busyUntil ? `занятия идут до ${formatTime(data.busyUntil)}` : 'идёт занятие',
    }),
    FREE_UNTIL_NEXT: () => ({
      tone: 'free',
      label: 'СВОБОДНО',
      sub: data.freeUntil ? `следующая пара в ${formatTime(data.freeUntil)}` : 'до следующей пары',
    }),
    NO_MORE_CLASSES: () => ({
      tone: 'free',
      label: 'СВОБОДНО',
      sub: 'занятий сегодня больше нет',
    }),
    NO_DATA: () => ({
      tone: 'idle',
      label: 'НЕТ ДАННЫХ',
      sub: 'расписание обновляется',
    }),
  };

  return byStatus[data.status]();
}
