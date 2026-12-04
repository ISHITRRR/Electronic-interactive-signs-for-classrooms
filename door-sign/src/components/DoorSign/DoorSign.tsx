import { useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './DoorSign.module.css';
import type { ScheduleData } from '../../types/schedule';
import { useClock } from '../../hooks/useClock';
import { formatTime } from '../../utils/time';
import { currentOccupationEnd, getStatusView } from './statusConfig';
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
  freeAllDay?: boolean;
  scheduleImportedAt?: string;
  frozenNow?: Date | string;
  logoSrc?: string;
  qrSrc?: string;
  scheduleUrl?: string;
  className?: string;
}

const shortBreakMinutes = 40;

function intervalLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} ч` : '', rest ? `${rest} мин` : ''].filter(Boolean).join(' ');
}

function minutesUntilNext(data: ScheduleData, now: Date) {
  return data.freeUntil ? Math.ceil((Date.parse(data.freeUntil) - now.getTime()) / 60_000) : 0;
}

function renderLessons(data: ScheduleData, now: Date, shortBreak: boolean, freeAllDay: boolean): ReactNode {
  const next = data.nextLesson;
  const remainingNext = (data.nextLessons?.length ?? 1) - 1;
  switch (data.status) {
    case 'OCCUPIED': {
      const currentEnd = currentOccupationEnd(data.currentLessons);
      const gap = next ? Math.ceil((Date.parse(next.startTime) - currentEnd) / 60_000) : 0;
      const breakLabel = Number.isFinite(gap) && gap > 0
        ? `${gap <= shortBreakMinutes ? 'перерыв' : 'окно'} ${intervalLabel(gap)}`
        : undefined;
      return (
        <>
          {data.currentLessons.length > 0
            ? <CurrentLessons lessons={data.currentLessons} />
            : <PlaceholderCard title="Занятие не указано" sub="Данные расписания неполные" />}
          {next
            ? <LessonCard lesson={next} variant="next" breakLabel={breakLabel} remaining={remainingNext} />
            : <PlaceholderCard next title="Это последнее занятие" sub="дальше аудитория свободна до конца дня" />}
        </>
      );
    }
    case 'FREE_UNTIL_NEXT': {
      return (
        <>
          <FreeCard
            headline={shortBreak ? 'Перерыв до' : 'Свободно до'}
            time={data.freeUntil ? formatTime(data.freeUntil) : undefined}
            sub={shortBreak ? `Следующая пара через ${minutesUntilNext(data, now)} мин` : 'Можно занять аудиторию до начала следующей пары'}
          />
          {next ? <LessonCard lesson={next} variant="next" remaining={remainingNext} /> : <PlaceholderCard next title="Следующая пара не найдена" />}
        </>
      );
    }
    case 'NO_MORE_CLASSES':
      return (
        <>
          <FreeCard
            headline={freeAllDay ? 'Свободно весь день' : 'Свободно до конца дня'}
            sub={freeAllDay ? 'Занятий по расписанию сегодня нет' : 'Занятий по расписанию сегодня больше нет'}
          />
          <PlaceholderCard next title="Далее занятий нет" sub="расписание на завтра — по QR-коду" />
        </>
      );
    case 'NO_DATA':
      return (
        <PlaceholderCard
          wide
          title="Данные обновляются…"
          sub="Нет связи с сервером расписания. Актуальное расписание — по QR-коду"
        />
      );
  }
}

export function DoorSign({
  data,
  freeAllDay = false,
  scheduleImportedAt,
  frozenNow,
  logoSrc = DEFAULT_LOGO,
  qrSrc = DEFAULT_QR,
  scheduleUrl,
  className,
}: DoorSignProps) {
  const now = useClock(frozenNow);
  const status = getStatusView(data, freeAllDay);
  const stale = scheduleImportedAt !== undefined && now.getTime() - Date.parse(scheduleImportedAt) > 60 * 60_000;
  const minutes = minutesUntilNext(data, now);
  const shortBreak = data.status === 'FREE_UNTIL_NEXT' && minutes > 0 && minutes <= shortBreakMinutes;

  const board = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = board.current;
    if (!el) return;
    let active = true;

    const fit = () => {
      if (!active) return;
      const teacher = el.querySelector<HTMLElement>('[data-teacher]');
      const teacherText = teacher?.firstElementChild as HTMLElement | null;
      if (teacher && teacherText) {
        teacher.removeAttribute('data-scroll');
        if (teacherText.scrollHeight > teacherText.clientHeight + 1 && typeof teacherText.animate === 'function') {
          teacher.setAttribute('data-scroll', '');
          const distance = teacherText.scrollWidth - teacher.clientWidth;
          teacher.style.setProperty('--scroll-distance', `${-distance}px`);
          teacher.style.setProperty('--scroll-time', `${Math.max(5, distance / 55)}s`);
        }
      }

      const current = el.querySelector<HTMLElement>('[aria-label="Текущее занятие"]');
      if (!current) return;
      const title = current.querySelector<HTMLElement>('h2');
      const program = current.querySelector<HTMLElement>('[data-program]');
      const value = program?.lastElementChild;
      current.removeAttribute('data-tight');
      title?.style.removeProperty('-webkit-line-clamp');

      const fits = () => current.scrollHeight <= current.clientHeight + 1;
      if (program && value) {
        program.hidden = false;
        program.hidden = !fits() || value.scrollWidth > value.clientWidth + 1;
      }
      if (fits()) return;
      current.setAttribute('data-tight', '');
      for (const lines of [2, 1]) {
        if (fits()) break;
        title?.style.setProperty('-webkit-line-clamp', String(lines));
      }
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    fit();
    void document.fonts.ready.then(fit);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [data]);

  return (
    <div ref={board} className={`${styles.board} ${className ?? ''}`}>
      <div className={styles.topline} aria-hidden="true" />
      <div className={styles.brandPattern} aria-hidden="true" />
      <SignHeader
        building={data.building}
        now={now}
        updatedAt={data.status === 'NO_DATA' ? undefined : stale ? scheduleImportedAt : data.updatedAt}
        stale={stale && data.status !== 'NO_DATA'}
        logoSrc={logoSrc}
      />
      <SignHero roomName={data.roomName} roomKind={data.roomKind} capacity={data.capacity} status={status} />
      <SignFooter roomName={data.roomName} scheduleUrl={scheduleUrl ?? data.scheduleUrl} qrSrc={qrSrc} />
      <main className={`${styles.lessons} ${data.status === 'NO_DATA' ? styles.lessonsSingle : ''} ${data.status === 'FREE_UNTIL_NEXT' ? styles.freeNext : ''}`}>
        {renderLessons(data, now, shortBreak, freeAllDay)}
      </main>
    </div>
  );
}

export default DoorSign;
