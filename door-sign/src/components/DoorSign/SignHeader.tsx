import styles from './DoorSign.module.css';
import { formatDate, formatTime } from '../../utils/time';

export interface SignHeaderProps {
  /** Подразделение: «Кибернетический центр». */
  building: string;
  /** Текущее время устройства. */
  now: Date;
  /** Момент последней синхронизации с сервером (ISO 8601). */
  updatedAt: string;
  logoSrc: string;
}

/** Шапка: логотип ТПУ, подразделение, часы и отметка синхронизации. */
export function SignHeader({ building, now, updatedAt, logoSrc }: SignHeaderProps) {
  const updatedLabel = formatTime(new Date(updatedAt));

  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <img
          className={styles.identityLogo}
          src={logoSrc}
          alt="Томский политехнический университет"
          width={1069}
          height={277}
        />
        <span className={styles.identityDivider} aria-hidden="true" />
        <p className={styles.eyebrow}>{building}</p>
      </div>

      <div className={styles.clock} aria-live="off">
        <div className={styles.clockTime}>{formatTime(now)}</div>
        <div className={styles.clockDate}>{formatDate(now)}</div>
        <div className={styles.clockUpdated}>обновлено {updatedLabel}</div>
      </div>
    </header>
  );
}
