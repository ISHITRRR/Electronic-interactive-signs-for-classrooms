import styles from './DoorSign.module.css';
import { formatDate, formatTime } from '../../utils/time';

export interface SignHeaderProps {
  /** Корпус / подразделение. Не пришло с сервера — строка и разделитель скрываются. */
  building?: string;
  /** Текущее время. */
  now: Date;
  /** Момент, на который сервер посчитал статус (ISO). */
  updatedAt?: string;
  logoSrc: string;
}

/** Шапка: логотип ТПУ, корпус, часы и отметка обновления. */
export function SignHeader({ building, now, updatedAt, logoSrc }: SignHeaderProps) {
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
        {building && (
          <>
            <span className={styles.identityDivider} aria-hidden="true" />
            <p className={styles.eyebrow}>{building}</p>
          </>
        )}
      </div>

      <div className={styles.clock} aria-live="off">
        <div className={styles.clockTime}>{formatTime(now)}</div>
        <div className={styles.clockDate}>{formatDate(now)}</div>
        {updatedAt && <div className={styles.clockUpdated}>обновлено {formatTime(updatedAt)}</div>}
      </div>
    </header>
  );
}
