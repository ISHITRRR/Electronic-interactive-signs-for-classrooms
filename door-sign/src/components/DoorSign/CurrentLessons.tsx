import styles from './DoorSign.module.css';
import type { Lesson } from '../../types/schedule';
import { LessonCard } from './LessonCard';
import { lessonsWord, planLessonStack } from './lessonStack';

export interface CurrentLessonsProps {
  lessons: Lesson[];
  now: Date;
}

/**
 * Блок «Сейчас».
 * Одна пара — обычная карточка с прогрессом.
 * Несколько — плотный список: по две строки на пару, общее время в шапке.
 * Не помещается — первые и строка «и ещё N» со ссылкой на QR.
 */
export function CurrentLessons({ lessons, now }: CurrentLessonsProps) {
  if (lessons.length === 1) {
    return <LessonCard lesson={lessons[0]} variant="current" now={now} />;
  }

  const plan = planLessonStack(lessons);

  return (
    <section className={styles.lessonStack} aria-label="Текущие занятия">
      <div className={styles.lessonStackHead}>
        <span className={`${styles.chip} ${styles.chipNow}`}>Сейчас</span>
        <span className={styles.lessonStackCount}>
          {lessons.length} {lessonsWord(lessons.length)} одновременно
        </span>
        {plan.sharedRange && <span className={styles.lessonStackTime}>{plan.sharedRange}</span>}
      </div>

      <ul className={styles.stackList}>
        {plan.rows.map((row) => (
          <li key={row.key} className={styles.stackRow}>
            <span className={styles.stackRowTitle}>{row.title}</span>
            {row.meta && <span className={styles.stackRowMeta}>{row.meta}</span>}
          </li>
        ))}
        {plan.hiddenCount > 0 && (
          <li className={`${styles.stackRow} ${styles.stackRowMore}`}>
            <span className={styles.stackRowTitle}>
              и ещё {plan.hiddenCount} {lessonsWord(plan.hiddenCount)}
            </span>
            <span className={styles.stackRowMeta}>полное расписание — по QR-коду</span>
          </li>
        )}
      </ul>
    </section>
  );
}
