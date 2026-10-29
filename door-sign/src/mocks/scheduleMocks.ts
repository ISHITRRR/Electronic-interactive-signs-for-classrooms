import type { Lesson, RoomStatus, ScheduleData } from '../types/schedule';

/** Общая «шапка» аудитории — одинакова во всех состояниях. */
const ROOM = {
  roomName: '313',
  roomKind: 'Учебная аудитория',
  building: 'Кибернетический центр',
  capacity: 36,
  scheduleUrl: 'https://rasp.tpu.ru/room/313',
  updatedAt: '2026-10-07T16:00:00+07:00',
} as const;

const CODE_TPU: Lesson = {
  time: '14:35–16:10',
  discipline: '«Код ТПУ»',
  type: 'практика',
  teacher: 'Кочегурова Елена Александровна',
  groups: '8ВМ61',
  program: '09.04.01 Информатика и вычислительная техника',
  level: 'Магистратура',
};

const PROGRAMMING: Lesson = {
  time: '16:30–18:05',
  discipline: 'Программирование',
  type: 'лекция',
  teacher: 'Самуел Рагланд Франсис Натзина Джуанита',
  groups: '8ПМ61, 8ПМ62',
  program: '09.04.04 Программная инженерия',
  level: 'Магистратура',
};

/**
 * Моковые данные для каждого из четырёх состояний.
 * Используются хуком useScheduleData, пока нет бэкенда,
 * и переключателем состояний в режиме разработки.
 */
export const MOCK_DATA: Record<RoomStatus, ScheduleData> = {
  OCCUPIED: {
    ...ROOM,
    status: 'OCCUPIED',
    currentLesson: CODE_TPU,
    nextLesson: PROGRAMMING,
    busyUntil: '18:05',
  },

  FREE_UNTIL_NEXT: {
    ...ROOM,
    status: 'FREE_UNTIL_NEXT',
    nextLesson: PROGRAMMING,
    freeUntil: '16:30',
  },

  NO_MORE_CLASSES: {
    ...ROOM,
    status: 'NO_MORE_CLASSES',
  },

  NO_DATA: {
    ...ROOM,
    status: 'NO_DATA',
  },
};

/** Порядок состояний для dev-переключателя. */
export const MOCK_STATES: RoomStatus[] = [
  'OCCUPIED',
  'FREE_UNTIL_NEXT',
  'NO_MORE_CLASSES',
  'NO_DATA',
];

/** Человекочитаемые подписи состояний для dev-переключателя. */
export const STATE_LABELS: Record<RoomStatus, string> = {
  OCCUPIED: 'Занято',
  FREE_UNTIL_NEXT: 'Свободно до пары',
  NO_MORE_CLASSES: 'Занятий больше нет',
  NO_DATA: 'Нет данных',
};
