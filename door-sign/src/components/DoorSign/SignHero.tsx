import styles from './DoorSign.module.css';
import type { StatusView } from './statusConfig';

const TONE_CLASS: Record<StatusView['tone'], string> = {
  busy: styles.statusBusy,
  free: styles.statusFree,
  idle: styles.statusIdle,
};

export interface SignHeroProps {
  roomName: string;
  roomKind?: string;
  capacity?: number;
  status: StatusView;
}

const seatForms = { one: 'место', few: 'места', many: 'мест', other: 'мест', zero: 'мест', two: 'места' };
const plural = new Intl.PluralRules('ru');

export function SignHero({ roomName, roomKind, capacity, status }: SignHeroProps) {
  const seats = capacity
    ? `${capacity} ${seatForms[plural.select(capacity)]}`
    : undefined;
  const meta = [roomKind, seats].filter(Boolean).join(' · ');

  return (
    <section className={styles.hero} aria-label="Аудитория и статус">
      <div className={styles.room}>
        <h1 className={styles.roomName}><small>АУД.</small><span>{roomName}</span></h1>
        {meta && <p className={styles.roomMeta}>{meta}</p>}
      </div>
      <div className={`${styles.status} ${TONE_CLASS[status.tone]}`} role="status">
        <span className={styles.statusDot} aria-hidden="true" />
        <div className={styles.statusBody}>
          <span className={styles.statusText}>{status.label}</span>
          <span className={styles.statusSub}>{status.sub}</span>
        </div>
      </div>
    </section>
  );
}
