import type { ReactNode } from 'react';
import styles from './DoorSign.module.css';
import type { RoomStatus, ScheduleData } from '../../types/schedule';
import { useClock } from '../../hooks/useClock';
import { getStatusView } from './statusConfig';
import { SignHeader } from './SignHeader';
import { SignHero } from './SignHero';
import { LessonCard } from './LessonCard';
import { FreeCard } from './FreeCard';
import { PlaceholderCard } from './PlaceholderCard';
import { SignFooter } from './SignFooter';

const DEFAULT_LOGO = '/assets/tpu-logo.png';
const DEFAULT_QR = '/assets/room-qr.png';

export interface DoorSignProps {
  data: ScheduleData;
  /** Фиксированное время — для скриншотов и тестов. По умолчанию часы идут. */
  frozenNow?: Date | string;
  logoSrc?: string;
  qrSrc?: string;
  className?: string;
}

/** Контекст, который получает рендерер конкретного состояния. */
interface RenderContext {
  data: ScheduleData;
  now: Date;
}

/** Результат рендерера: содержимое ряда занятий и его раскладка. */
interface LessonsLayout {
  content: ReactNode;
  /** true — ряд делится на две карточки (1.15fr / 0.85fr), false — одна колонка. */
  split: boolean;
}

/**
 * Маппинг «состояние -> средний блок таблички».
 * Шапка, номер аудитории и подвал одинаковы во всех состояниях,
 * поэтому меняется только ряд занятий.
 */
const LESSONS_BY_STATUS: Record<RoomStatus, (ctx: RenderContext) => LessonsLayout> = {
  /** Идёт пара: зелёная карточка «Сейчас» + серая «Далее». */
  OCCUPIED: ({ data, now }) => ({
    split: true,
    content: (
      <>
        {data.currentLesson ? (
          <LessonCard lesson={data.currentLesson} variant="current" now={now} />
        ) : (
          <PlaceholderCard title="Занятие не указано" sub="Данные расписания неполные" />
        )}
        {data.nextLesson ? (
          <LessonCard lesson={data.nextLesson} variant="next" />
        ) : (
          <PlaceholderCard title="Это последняя пара" sub="Дальше аудитория свободна" />
        )}
      </>
    ),
  }),

  /** Свободно до следующей пары: крупная надпись + карточка «Далее». */
  FREE_UNTIL_NEXT: ({ data }) => ({
    split: true,
    content: (
      <>
        <FreeCard
          headline="Свободно до"
          time={data.freeUntil}
          sub="Можно занять аудиторию до начала следующей пары"
        />
        {data.nextLesson ? (
          <LessonCard lesson={data.nextLesson} variant="next" />
        ) : (
          <PlaceholderCard title="Следующая пара не найдена" />
        )}
      </>
    ),
  }),

  /** Занятий больше нет: надпись на всю ширину, блок «Далее» — заглушка. */
  NO_MORE_CLASSES: () => ({
    split: true,
    content: (
      <>
        <FreeCard headline="Свободно весь день" sub="Занятий по расписанию сегодня больше нет" />
        <PlaceholderCard title="Далее занятий нет" sub="Расписание на завтра — по QR-коду" />
      </>
    ),
  }),

  /** Нет связи с сервером: одна заглушка на всю ширину. */
  NO_DATA: () => ({
    split: false,
    content: (
      <PlaceholderCard
        title="Данные обновляются…"
        sub="Нет связи с сервером расписания. Актуальное расписание доступно по QR-коду."
        wide
      />
    ),
  }),
};

/**
 * Электронная табличка аудитории.
 * Один компонент на все состояния: по полю data.status выбирается
 * рендерер среднего блока, остальная вёрстка общая.
 */
export function DoorSign({
  data,
  frozenNow,
  logoSrc = DEFAULT_LOGO,
  qrSrc = DEFAULT_QR,
  className,
}: DoorSignProps) {
  const now = useClock(frozenNow);
  const status = getStatusView(data);
  const lessons = LESSONS_BY_STATUS[data.status]({ data, now });

  return (
    <div className={`${styles.board} ${className ?? ''}`}>
      <div className={styles.topline} aria-hidden="true" />
      <div className={styles.brandPattern} aria-hidden="true" />

      <SignHeader
        building={data.building}
        now={now}
        updatedAt={data.updatedAt}
        logoSrc={logoSrc}
      />

      <SignHero
        roomName={data.roomName}
        roomKind={data.roomKind}
        capacity={data.capacity}
        status={status}
      />

      <main className={`${styles.lessons} ${lessons.split ? '' : styles.lessonsSingle}`}>
        {lessons.content}
      </main>

      <SignFooter qrSrc={qrSrc} roomName={data.roomName} />
    </div>
  );
}

export default DoorSign;
