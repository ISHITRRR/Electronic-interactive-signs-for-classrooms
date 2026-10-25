import { useEffect, useState } from 'react';

/**
 * Часы таблички. Тикают раз в секунду и выравниваются по границе минуты,
 * чтобы время на всех табличках в коридоре менялось синхронно.
 *
 * frozenAt — фиксированный момент (для скриншотов, сторибука и тестов).
 */
export function useClock(frozenAt?: Date | string): Date {
  const frozen = frozenAt ? new Date(frozenAt) : null;
  const [now, setNow] = useState<Date>(() => frozen ?? new Date());

  useEffect(() => {
    if (frozen) {
      setNow(frozen);
      return;
    }

    const tick = () => setNow(new Date());
    tick();

    const msToNextSecond = 1000 - (Date.now() % 1000);
    let interval: number | undefined;
    const timeout = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, 1000);
    }, msToNextSecond);

    return () => {
      window.clearTimeout(timeout);
      if (interval) window.clearInterval(interval);
    };
    // Строка, а не объект Date — иначе эффект перезапускается на каждый рендер.
  }, [frozen?.toISOString()]);

  return now;
}
