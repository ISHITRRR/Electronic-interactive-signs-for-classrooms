import { useLayoutEffect, useRef, useState } from 'react';
import styles from './DoorSign.module.css';
import type { Lesson } from '../../types/schedule';
import { LessonCard, Kind } from './LessonCard';
import { Groups } from './Groups';
import { lessonsWord } from './lessonStack';
import { formatRange } from '../../utils/time';

function Stack({ lessons }: { lessons: Lesson[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [visible, setVisible] = useState(lessons.length);
  const ranges = lessons.map(lesson => formatRange(lesson.startTime, lesson.endTime));
  const shared = ranges.every(range => range === ranges[0]);
  const remaining = lessons.length - visible;

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-stack-row]'));
    const more = el.querySelector<HTMLElement>('[data-more]');
    if (!more) return;
    let active = true;

    const measure = () => {
      if (!active) return;
      rows.forEach(row => {
        row.hidden = false;
        row.removeAttribute('data-wrap');
      });
      more.hidden = false;
      const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
      const heights = rows.map(row => row.getBoundingClientRect().height);
      const allHeight = heights.reduce((sum, height) => sum + height, 0) + gap * (rows.length - 1);
      let count = rows.length;
      if (allHeight > el.clientHeight) {
        let used = more.getBoundingClientRect().height;
        count = 0;
        for (const height of heights) {
          used += gap + height;
          if (used > el.clientHeight) break;
          count++;
        }
      }
      rows.forEach((row, index) => { row.hidden = index >= count; });
      more.hidden = count === rows.length;

      const fits = () => el.scrollHeight <= el.clientHeight + 1;
      const shown = rows.slice(0, count);
      for (const row of shown) {
        row.setAttribute('data-wrap', '');
        if (!fits()) row.removeAttribute('data-wrap');
      }

      // Если список уже сокращён, полные названия могут занять место ещё одной строки.
      const last = shown.at(-1);
      const truncated = shown.filter(row => !row.hasAttribute('data-wrap'));
      if (count < rows.length && count > 1 && last && truncated.length > 0) {
        last.hidden = true;
        truncated.forEach(row => row.setAttribute('data-wrap', ''));
        if (fits()) {
          count--;
        } else {
          last.hidden = false;
          truncated.forEach(row => row.removeAttribute('data-wrap'));
        }
      }
      setVisible(count);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    void document.fonts.ready.then(measure);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [lessons]);

  return (
    <section className={styles.lessonStack} aria-label="Одновременные занятия">
      <div className={styles.lessonStackHead}>
        <span className={`${styles.chip} ${styles.chipNow}`}>Сейчас</span>
        <span className={styles.lessonStackCount}>{lessons.length} {lessonsWord(lessons.length)} одновременно</span>
        {shared && <span className={styles.lessonStackTime}>{ranges[0]}</span>}
      </div>
      <ul ref={list} className={styles.stackList}>
        {lessons.map((lesson, index) => (
          <li data-stack-row key={index} className={styles.stackRow}>
            <div className={styles.stackDetails}>
              <span className={styles.stackRowTitle} title={lesson.discipline}>{lesson.discipline}</span>
              {(lesson.teacher || lesson.groups.length > 0) && (
                <div className={styles.stackMeta}>
                  {lesson.teacher && (
                    <span className={styles.stackTeacher} title={lesson.teacher}>
                      {lesson.teacher}{lesson.groups.length > 0 ? ' ·' : ''}
                    </span>
                  )}
                  {lesson.groups.length > 0 && <Groups groups={lesson.groups} />}
                </div>
              )}
            </div>
            {(!shared || lesson.type) && (
              <div className={styles.stackAside}>
                {!shared && <strong className={styles.stackRowTime}>{ranges[index]}</strong>}
                <Kind type={lesson.type} />
              </div>
            )}
          </li>
        ))}
        <li data-more className={styles.stackMore}>
          и ещё {remaining} {lessonsWord(remaining)} <small>полное расписание — по QR-коду</small>
        </li>
      </ul>
    </section>
  );
}

export function CurrentLessons({ lessons }: { lessons: Lesson[] }) {
  return lessons.length === 1
    ? <LessonCard lesson={lessons[0]} variant="current" />
    : <Stack lessons={lessons} />;
}
