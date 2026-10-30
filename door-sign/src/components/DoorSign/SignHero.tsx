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

/** Номер аудитории, её характеристики и цветная плашка статуса. */
export function SignHero({ roomName, roomKind, capacity, status }: SignHeroProps) {
  const meta = [roomKind, capacity ? `Мест: ${capacity}` : undefined].filter(
    (part): part is string => Boolean(part),
  );

  return (
    <section className={styles.hero} aria-label="Аудитория и статус">
      <div className={styles.room}>
        <h1 className={styles.roomName}>АУД. {roomName}</h1>
        {meta.length > 0 && (
          <p className={styles.roomMeta}>
            {meta.map((part, i) => (
              <span key={part} style={{ display: 'contents' }}>
                {i > 0 && <span className={styles.dot} aria-hidden="true" />}
                <span>{part}</span>
              </span>
            ))}
          </p>
        )}
      </div>

      <div
        className={`${styles.status} ${TONE_CLASS[status.tone]}`}
        role="status"
        aria-label={`Статус аудитории: ${status.label.toLowerCase()}`}
      >
        <span className={styles.statusDot} aria-hidden="true" />
        <div className={styles.statusBody}>
          <span className={styles.statusText}>{status.label}</span>
          <span className={styles.statusSub}>{status.sub}</span>
        </div>
      </div>
    </section>
  );
}
