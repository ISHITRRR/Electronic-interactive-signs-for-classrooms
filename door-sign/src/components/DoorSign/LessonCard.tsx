import styles from './DoorSign.module.css';
import type { Lesson } from '../../types/schedule';
import { getLessonProgress } from '../../utils/time';

export interface LessonCardProps {
  lesson: Lesson;
  /** current — зелёная карточка «Сейчас» с прогрессом, next — серая «Далее». */
  variant: 'current' | 'next';
  /** Текущее время — нужно для расчёта прогресса пары. */
  now?: Date;
}

/** Карточка занятия: время, дисциплина и таблица реквизитов. */
export function LessonCard({ lesson, variant, now }: LessonCardProps) {
  const isCurrent = variant === 'current';
  const progress = isCurrent && now ? getLessonProgress(lesson.time, now) : null;

  const rows: Array<[string, string]> = [
    ['Преподаватель', lesson.teacher],
    ['Группы', lesson.groups],
    ['Программа', lesson.program],
    ['Уровень', lesson.level],
  ];

  return (
    <article
      className={`${styles.lesson} ${isCurrent ? styles.lessonCurrent : styles.lessonNext}`}
      aria-label={isCurrent ? 'Текущее занятие' : 'Следующее занятие'}
    >
      <div className={styles.lessonHead}>
        <span className={`${styles.chip} ${isCurrent ? styles.chipNow : styles.chipNext}`}>
          {isCurrent ? 'Сейчас' : 'Далее'}
        </span>
        <span className={styles.lessonTime}>{lesson.time}</span>
      </div>

      <h2 className={styles.lessonDiscipline}>
        {lesson.discipline}, {lesson.type}
      </h2>

      <div className={styles.lessonRows}>
        {rows.map(([label, value]) => (
          <div className={styles.row} key={label}>
            <span className={styles.rowLabel}>{label}</span>
            <span className={styles.rowValue}>{value}</span>
          </div>
        ))}
      </div>

      {progress && (
        <div className={styles.progress} aria-hidden="true">
          <div className={styles.progressTrack}>
            <span
              className={styles.progressFill}
              style={{ transform: `scaleX(${progress.ratio.toFixed(4)})` }}
            />
          </div>
          <div className={styles.progressMeta}>
            <span>{progress.startLabel}</span>
            <span className={styles.progressNote}>{progress.note}</span>
            <span>{progress.endLabel}</span>
          </div>
        </div>
      )}
    </article>
  );
}
