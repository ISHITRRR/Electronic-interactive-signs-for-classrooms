import { useState } from 'react';
import type { RoomStatus } from './types/schedule';
import { useScheduleData } from './hooks/useScheduleData';
import { DoorSign } from './components/DoorSign/DoorSign';
import { StateSwitcher } from './components/StateSwitcher';

/** ID аудитории. В реальном устройстве приходит из конфигурации терминала. */
const ROOM_ID = '313';

/** В dev-сборке состояние задаётся переключателем, в прод-сборке — бэкендом. */
const IS_DEV = import.meta.env.DEV;

export default function App() {
  const [devStatus, setDevStatus] = useState<RoomStatus>('OCCUPIED');

  const { data } = useScheduleData(ROOM_ID, {
    forcedStatus: IS_DEV ? devStatus : undefined,
  });

  return (
    <>
      {/* frozenNow фиксирует 16:00 — время из макета. В проде убрать: часы должны идти. */}
      <DoorSign data={data} frozenNow={IS_DEV ? '2026-10-07T16:00:00+07:00' : undefined} />
      {IS_DEV && <StateSwitcher value={devStatus} onChange={setDevStatus} />}
    </>
  );
}
