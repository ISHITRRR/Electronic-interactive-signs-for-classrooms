import { useState } from 'react';
import { API_URL, DATA_SOURCE, ROOM_ID, SCHEDULE_URL_TEMPLATE } from './config';
import { useScheduleData } from './hooks/useScheduleData';
import { DoorSign } from './components/DoorSign/DoorSign';
import { StateSwitcher } from './components/StateSwitcher';
import { FIXTURE_NOW, FIXTURE_SCENARIOS } from './fixtures';
import { resolveScheduleUrl } from './utils/scheduleLink';

export default function App() {
  const [fixtureId, setFixtureId] = useState(FIXTURE_SCENARIOS[0].id);
  const isFixtures = DATA_SOURCE === 'fixtures';

  const { data } = useScheduleData(ROOM_ID, {
    source: DATA_SOURCE,
    baseUrl: API_URL,
    fixtureId,
  });

  // Ссылка для QR: из ответа сервера, иначе по шаблону из .env.local.
  const scheduleUrl = resolveScheduleUrl(data, ROOM_ID, SCHEDULE_URL_TEMPLATE);

  return (
    <>
      {/* В режиме фикстур часы стоят на моменте, когда «сняты» данные, иначе прогресс-бар врёт. */}
      <DoorSign
        data={data}
        scheduleUrl={scheduleUrl}
        frozenNow={isFixtures ? FIXTURE_NOW : undefined}
      />
      {isFixtures && (
        <StateSwitcher scenarios={FIXTURE_SCENARIOS} value={fixtureId} onChange={setFixtureId} />
      )}
    </>
  );
}
