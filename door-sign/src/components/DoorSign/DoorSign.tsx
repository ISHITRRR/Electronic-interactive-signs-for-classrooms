import type { ReactNode } from 'react';
import styles from './DoorSign.module.css';
import type { RoomStatus, ScheduleData } from '../../types/schedule';
import { useClock } from '../../hooks/useClock';
import { formatTime } from '../../utils/time';
import { getStatusView } from './statusConfig';
import { SignHeader } from './SignHeader';
import { SignHero } from './SignHero';
import { CurrentLessons } from './CurrentLessons';
import { LessonCard } from './LessonCard';
import { FreeCard } from './FreeCard';
import { PlaceholderCard } from './PlaceholderCard';
import { SignFooter } from './SignFooter';

const DEFAULT_LOGO = '/assets/tpu-logo.png';
const DEFAULT_QR = '/assets/room-qr.png';

export interface DoorSignProps {
  data: ScheduleData;
  /** Фиксированное время — для фикстур, скриншотов и тестов. По умолчанию часы идут. */
  frozenNow?: Date | string;
  logoSrc?: string;
  /** Картинка-заглушка QR, пока нет ссылки на расписание. */
  qrSrc?: string;
  /** Ссылка для QR. Не задана — берётся data.scheduleUrl из ответа сервера. */
  scheduleUrl?: string;
  className?: string;
}

interface RenderContext {
  data: ScheduleData;
  now: Date;
}

interface LessonsLayout {
  content: ReactNode;
  /** true — две колонки (1.15fr / 0.85fr), false — одна на всю ширину. */
  split: boolean;
}

function NextLesson({ data, fallback }: { data: ScheduleData; fallback: ReactNode }) {
  return data.nextLesson ? <LessonCard lesson={data.nextLesson} variant="next" /> : <>{fallback}</>;
}

/**
 * Состояние -> средний блок таблички. Шапка, номер аудитории и подвал
 * общие, меняется только ряд занятий.
 */
const LESSONS_BY_STATUS: Record<RoomStatus, (ctx: RenderContext) => LessonsLayout> = {
  OCCUPIED: ({ data, now }) => ({
    split: true,
    content: (
      <>
        {data.currentLessons.length > 0 ? (
          <CurrentLessons lessons={data.currentLessons} now={now} />
        ) : (
          <PlaceholderCard title="Занятие не указано" sub="Данные расписания неполные" />
        )}
        <NextLesson
          data={data}
          fallback={<PlaceholderCard title="Это последняя пара" sub="Дальше аудитория свободна" />}
        />
      </>
    ),
  }),

  FREE_UNTIL_NEXT: ({ data }) => ({
    split: true,
    content: (
      <>
        <FreeCard
          headline="Свободно до"
          time={data.freeUntil ? formatTime(data.freeUntil) : undefined}
          sub="Можно занять аудиторию до начала следующей пары"
        />
        <NextLesson data={data} fallback={<PlaceholderCard title="Следующая пара не найдена" />} />
      </>
    ),
  }),

  NO_MORE_CLASSES: () => ({
    split: true,
    content: (
      <>
        <FreeCard headline="Свободно до конца дня" sub="Занятий по расписанию сегодня больше нет" />
        <PlaceholderCard title="Далее занятий нет" sub="Расписание на завтра — по QR-коду" />
      </>
    ),
  }),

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

/** Электронная табличка аудитории: один компонент на все состояния. */
export function DoorSign({
  data,
  frozenNow,
  logoSrc = DEFAULT_LOGO,
  qrSrc = DEFAULT_QR,
  scheduleUrl,
  className,
}: DoorSignProps) {
  const now = useClock(frozenNow);
  const status = getStatusView(data);
  const lessons = LESSONS_BY_STATUS[data.status]({ data, now });

  return (
    <div className={`${styles.board} ${className ?? ''}`}>
      <div className={styles.topline} aria-hidden="true" />
      <div className={styles.brandPattern} aria-hidden="true" />

      <SignHeader building={data.building} now={now} updatedAt={data.updatedAt} logoSrc={logoSrc} />

      <SignHero
        roomName={data.roomName}
        roomKind={data.roomKind}
        capacity={data.capacity}
        status={status}
      />

      <main className={`${styles.lessons} ${lessons.split ? '' : styles.lessonsSingle}`}>
        {lessons.content}
      </main>

      <SignFooter
        roomName={data.roomName}
        scheduleUrl={scheduleUrl ?? data.scheduleUrl}
        qrSrc={qrSrc}
      />
    </div>
  );
}

export default DoorSign;
