import { useLayoutEffect, useRef, useState } from 'react';
import styles from './DoorSign.module.css';

export function Groups({ groups }: { groups: string[] }) {
  const box = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(groups.length);
  const text = (n: number) => [
    groups.slice(0, n).join(', '),
    n < groups.length ? `и ещё ${groups.length - n} групп` : '',
  ].filter(Boolean).join(' · ');
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let active = true;
    const measure = () => {
      if (!active || !el.clientWidth) return;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;width:max-content';
      el.appendChild(probe);
      let n = groups.length;
      for (; n > 0; n--) { probe.textContent = text(n); if (probe.getBoundingClientRect().width <= el.clientWidth) break; }
      probe.remove(); setCount(n);
    };
    const observer = new ResizeObserver(measure); observer.observe(el); measure();
    void document.fonts.ready.then(measure);
    return () => { active = false; observer.disconnect(); };
  }, [groups]);
  return <span ref={box} className={styles.groupsLine} title={groups.join(', ')}>{text(count)}</span>;
}
