import styles from './StateSwitcher.module.css';
import type { FixtureScenario } from '../fixtures';

export interface StateSwitcherProps {
  scenarios: FixtureScenario[];
  value: string;
  onChange: (id: string) => void;
}

/** Переключатель фикстур. Показывается только в режиме VITE_DATA_SOURCE=fixtures. */
export function StateSwitcher({ scenarios, value, onChange }: StateSwitcherProps) {
  return (
    <div className={styles.switcher} role="group" aria-label="Состояние таблички (разработка)">
      {scenarios.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`${styles.button} ${s.id === value ? styles.active : ''}`}
          aria-pressed={s.id === value}
          onClick={() => onChange(s.id)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
