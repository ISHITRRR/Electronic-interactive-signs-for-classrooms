import styles from './DoorSign.module.css';

export interface PlaceholderCardProps {
  title: string;
  sub?: string;
  wide?: boolean;
  next?: boolean;
}

export function PlaceholderCard({ title, sub, wide = false, next = false }: PlaceholderCardProps) {
  return (
    <article className={`${styles.placeholder} ${wide ? styles.noDataCard : ''}`} role="note">
      {next && <span className={`${styles.chip} ${styles.chipNext}`}>Далее</span>}
      <p className={styles.placeholderTitle}>{title}</p>
      {sub && <p className={styles.placeholderSub}>{sub}</p>}
    </article>
  );
}
