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
      <select aria-label="Тестовый сценарий" value={value} onChange={e => onChange(e.target.value)}>
        {scenarios.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
    </div>
  );
}
