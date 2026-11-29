import { useEffect, useState } from 'react';
import { API_URL, DATA_SOURCE, ROOM_ID, SCHEDULE_URL_TEMPLATE } from './config';
import { useScheduleData } from './hooks/useScheduleData';
import { DoorSign } from './components/DoorSign/DoorSign';
import { StateSwitcher } from './components/StateSwitcher';
import { FIXTURE_NOW, FIXTURE_SCENARIOS } from './fixtures';
import { resolveScheduleUrl } from './utils/scheduleLink';
import { resolveRoomId } from './utils/roomId';
import { pageTitle } from './utils/pageTitle';

// Аудитория: ?room= в адресе страницы, иначе VITE_ROOM_ID. Адрес табличке
// задают один раз при установке, поэтому читаем его при загрузке страницы.
const roomId = resolveRoomId(window.location.search, ROOM_ID);

export default function App() {
  const [fixtureId, setFixtureId] = useState(FIXTURE_SCENARIOS[0].id);
  const isFixtures = DATA_SOURCE === 'fixtures';
  const fixture = isFixtures ? FIXTURE_SCENARIOS.find(s => s.id === fixtureId) : undefined;

  const { data } = useScheduleData(roomId, {
    source: DATA_SOURCE,
    baseUrl: API_URL,
    fixtureId,
  });

  // Ссылка для QR: из ответа сервера, иначе по шаблону из .env.local.
  const scheduleUrl = roomId ? resolveScheduleUrl(data, roomId, SCHEDULE_URL_TEMPLATE) : undefined;

  // В режиме фикстур аудитория берётся из самой фикстуры.
  const titleRoom = isFixtures ? data.roomName : roomId;
  useEffect(() => {
    document.title = pageTitle(data, titleRoom);
  }, [data, titleRoom]);

  return (
    <>
      {/* В режиме фикстур часы стоят на моменте, когда «сняты» данные, иначе прогресс-бар врёт. */}
      <DoorSign
        data={data}
        scheduleUrl={scheduleUrl}
        frozenNow={isFixtures ? fixture?.now ?? FIXTURE_NOW : undefined}
        freeAllDay={fixture?.freeAllDay}
        scheduleImportedAt={fixture?.scheduleImportedAt}
      />
      {isFixtures && (
        <StateSwitcher scenarios={FIXTURE_SCENARIOS} value={fixtureId} onChange={setFixtureId} />
      )}
    </>
  );
}
