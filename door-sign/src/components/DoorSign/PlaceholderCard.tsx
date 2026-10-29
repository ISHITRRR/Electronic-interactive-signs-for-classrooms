import styles from './DoorSign.module.css';

export interface PlaceholderCardProps {
  title: string;
  sub?: string;
  /** Крупная заглушка на всю ширину ряда (состояние NO_DATA). */
  wide?: boolean;
}

/** Заглушка на месте карточки занятия. */
export function PlaceholderCard({ title, sub, wide = false }: PlaceholderCardProps) {
  return (
    <article className={`${styles.placeholder} ${wide ? styles.noDataCard : ''}`} role="note">
      <p className={`${styles.placeholderTitle} ${wide ? styles.noDataTitle : ''}`}>{title}</p>
      {sub && <p className={styles.placeholderSub}>{sub}</p>}
    </article>
  );
}
