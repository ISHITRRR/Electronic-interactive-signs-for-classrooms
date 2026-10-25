import styles from './DoorSign.module.css';

export interface FreeCardProps {
  /** Текст до подставляемого времени: «Свободно до». */
  headline: string;
  /** Время начала следующей пары — выделяется цветом. Необязательно. */
  time?: string;
  /** Пояснение под заголовком. */
  sub?: string;
}

/** Блок «Свободно …» — занимает место карточки «Сейчас». */
export function FreeCard({ headline, time, sub }: FreeCardProps) {
  return (
    <article className={styles.freeCard} aria-label="Аудитория свободна">
      <p className={styles.freeHeadline}>
        {headline}
        {time && (
          <>
            {' '}
            <span className={styles.freeTime}>{time}</span>
          </>
        )}
      </p>
      {sub && <p className={styles.freeSub}>{sub}</p>}
    </article>
  );
}
