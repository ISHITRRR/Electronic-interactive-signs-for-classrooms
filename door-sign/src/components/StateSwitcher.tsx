import styles from './StateSwitcher.module.css';
import type { RoomStatus } from '../types/schedule';
import { MOCK_STATES, STATE_LABELS } from '../mocks/scheduleMocks';

export interface StateSwitcherProps {
  value: RoomStatus;
  onChange: (status: RoomStatus) => void;
}

/**
 * Переключатель состояний для разработки и приёмки макета.
 * Рендерится только в dev-сборке (см. App.tsx).
 */
export function StateSwitcher({ value, onChange }: StateSwitcherProps) {
  return (
    <div className={styles.switcher} role="group" aria-label="Состояние таблички (разработка)">
      {MOCK_STATES.map((status) => (
        <button
          key={status}
          type="button"
          className={`${styles.button} ${status === value ? styles.active : ''}`}
          aria-pressed={status === value}
          onClick={() => onChange(status)}
        >
          {STATE_LABELS[status]}
        </button>
      ))}
    </div>
  );
}
