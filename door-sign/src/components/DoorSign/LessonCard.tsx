import styles from './DoorSign.module.css';
import type { Lesson } from '../../types/schedule';
import { formatRange } from '../../utils/time';
import { Groups } from './Groups';
import { lessonsWord } from './lessonStack';

const specialKind = /экзамен|консультац|пересдач|мероприят/i;
const regularKind = /^(лекция|практика|лабораторная работа|семинар)$/i;

export function Kind({ type, specialOnly = false }: { type?: string; specialOnly?: boolean }) {
  if (!type) return null;
  const parts = type.split(/\s*[·;+/,]\s*/);
  const special = parts.find(part => specialKind.test(part));
  const regular = parts.find(part => regularKind.test(part));
  const labels = parts.length === 2 && special && regular ? [special, regular] : [type];
  const visible = specialOnly ? labels.filter(label => specialKind.test(label)) : labels;
  if (!visible.length) return null;

  return (
    <span className={styles.kinds}>
      {visible.map(label => (
        <span key={label} className={`${styles.kind} ${specialKind.test(label) ? styles.specialKind : ''}`}>{label}</span>
      ))}
    </span>
  );
}

interface LessonCardProps {
  lesson: Lesson;
  variant: 'current' | 'next';
  breakLabel?: string;
  remaining?: number;
}

export function LessonCard({ lesson, variant, breakLabel, remaining = 0 }: LessonCardProps) {
  const range = formatRange(lesson.startTime, lesson.endTime);
  const title = <h2 className={styles.lessonDiscipline} title={lesson.discipline}>{lesson.discipline}</h2>;
  const hasGroups = lesson.groups.length > 0;

  if (variant === 'next') {
    return (
      <div>
        <article className={`${styles.lesson} ${styles.lessonNext}`} aria-label="Следующее занятие">
          <div className={styles.nextTiming}>
            <span className={styles.nextLabel}>Далее</span>
            <span className={styles.lessonTime}>{range}</span>
            {breakLabel && <span className={styles.breakLabel}>{breakLabel}</span>}
          </div>
          <div className={styles.nextContent}>
            <div className={styles.nextDetails}>
              {title}
              {(lesson.teacher || hasGroups) && (
                <div className={styles.nextMeta}>
                  {lesson.teacher && (
                    <span className={styles.nextTeacher} title={lesson.teacher}>{lesson.teacher}{hasGroups ? ' ·' : ''}</span>
                  )}
                  {hasGroups && <Groups groups={lesson.groups} />}
                </div>
              )}
              {remaining > 0 && <p className={styles.nextMore}>и ещё {remaining} {lessonsWord(remaining)}</p>}
            </div>
            <Kind type={lesson.type} specialOnly />
          </div>
        </article>
      </div>
    );
  }

  const teacherLabel = /мероприят/i.test(lesson.type ?? '') ? 'Лектор' : 'Преподаватель';
  const program = [lesson.program, lesson.level].filter(Boolean).join(' · ');

  return (
    <article className={`${styles.lesson} ${styles.lessonCurrent}`} aria-label="Текущее занятие">
      <div className={styles.lessonHead}>
        <span className={`${styles.chip} ${styles.chipNow}`}>Сейчас</span>
        <Kind type={lesson.type} />
        <span className={styles.lessonTime}>{range}</span>
      </div>
      {title}
      <div className={styles.lessonRows}>
        {lesson.teacher && (
          <div className={styles.row}>
            <span className={styles.rowLabel}>{teacherLabel}</span>
            <span className={`${styles.rowValue} ${styles.teacher}`} data-teacher title={lesson.teacher}>
              <span className={styles.teacherText}>{lesson.teacher}</span>
            </span>
          </div>
        )}
        {hasGroups && (
          <div className={styles.row}><span className={styles.rowLabel}>Группы</span><Groups groups={lesson.groups} /></div>
        )}
        {program && (
          <div data-program className={styles.row}>
            <span className={styles.rowLabel}>{lesson.program ? 'Программа' : 'Уровень'}</span>
            <span className={`${styles.rowValue} ${styles.programValue}`} title={program}>{program}</span>
          </div>
        )}
      </div>
    </article>
  );
}
