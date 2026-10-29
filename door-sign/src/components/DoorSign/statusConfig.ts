import type { RoomStatus, ScheduleData } from '../../types/schedule';

/** Тон плашки статуса: красная / зелёная / серая. */
export type StatusTone = 'busy' | 'free' | 'idle';

export interface StatusView {
  tone: StatusTone;
  /** Крупная надпись: ЗАНЯТО / СВОБОДНО / НЕТ ДАННЫХ. */
  label: string;
  /** Пояснение под надписью. */
  sub: string;
}

/**
 * Описание плашки статуса по состоянию аудитории.
 * Единая точка правды: тексты статусов больше нигде не дублируются.
 */
export function getStatusView(data: ScheduleData): StatusView {
  const byStatus: Record<RoomStatus, StatusView> = {
    OCCUPIED: {
      tone: 'busy',
      label: 'ЗАНЯТО',
      sub: data.busyUntil ? `занятия идут до ${data.busyUntil}` : 'идёт занятие',
    },
    FREE_UNTIL_NEXT: {
      tone: 'free',
      label: 'СВОБОДНО',
      sub: data.freeUntil ? `следующая пара в ${data.freeUntil}` : 'до следующей пары',
    },
    NO_MORE_CLASSES: {
      tone: 'free',
      label: 'СВОБОДНО',
      sub: 'занятий сегодня больше нет',
    },
    NO_DATA: {
      tone: 'idle',
      label: 'НЕТ ДАННЫХ',
      sub: 'расписание обновляется',
    },
  };

  return byStatus[data.status];
}
