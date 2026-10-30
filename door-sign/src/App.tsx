import { useState } from 'react';
import { API_URL, DATA_SOURCE, ROOM_ID } from './config';
import { useScheduleData } from './hooks/useScheduleData';
import { DoorSign } from './components/DoorSign/DoorSign';
import { StateSwitcher } from './components/StateSwitcher';
import { FIXTURE_NOW, FIXTURE_SCENARIOS } from './fixtures';

export default function App() {
  const [fixtureId, setFixtureId] = useState(FIXTURE_SCENARIOS[0].id);
  const isFixtures = DATA_SOURCE === 'fixtures';

  const { data } = useScheduleData(ROOM_ID, {
    source: DATA_SOURCE,
    baseUrl: API_URL,
    fixtureId,
  });

  return (
    <>
      {/* В режиме фикстур часы стоят на моменте, когда «сняты» данные, иначе прогресс-бар врёт. */}
      <DoorSign data={data} frozenNow={isFixtures ? FIXTURE_NOW : undefined} />
      {isFixtures && (
        <StateSwitcher scenarios={FIXTURE_SCENARIOS} value={fixtureId} onChange={setFixtureId} />
      )}
    </>
  );
}
