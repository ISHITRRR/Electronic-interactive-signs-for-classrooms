const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

const origin = 'https://ro-rasp.tpu.ru';
const rooms = (process.env.TPU_ROOM_IDS || '408').split(',').map(value => value.trim());
const kcMode = process.env.TPU_KC === '1';
const kcName = 'Кибернетический центр';
let kcCatalog;
const directory = process.env.TPU_SNAPSHOT_DIR || '/schedule';
const halfHour = 30 * 60 * 1000;
const hour = 60 * 60 * 1000;
const tomsk = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tomsk', year: 'numeric', month: '2-digit', day: '2-digit' });

async function readRoom(page, id, cycle, today) {
  const url = `${origin}/pomeschenie_${id}/${cycle}/view.html`;
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if ([429, 500, 502, 503, 504].includes(response?.status())) {
    const error = new Error(`ТПУ вернул HTTP ${response.status()}`);
    error.stopCycle = true;
    throw error;
  }
  if (!response?.ok() || new URL(page.url()).origin !== origin) throw new Error('Страница недоступна');
  if (kcMode) {
    const heading = await page.locator('.panel-heading .panel-title').first().textContent({ timeout: 10000 });
    const room = heading?.trim().match(/^(.+)\s+-\s+(\S+)$/);
    if (room?.[1].trim() !== kcName) throw new Error('Аудитория вне Кибернетического центра или заголовок не распознан');
    await fs.mkdir(path.join(directory, 'rooms'), { recursive: true });
    await fs.writeFile(path.join(directory, 'rooms', `${id}.json`), JSON.stringify({
      id, building: kcName, room: room[2], schedule_url: url,
    }));
    console.log(`КЦ: ${room[2]} → ${id}`);
  }
  const table = page.locator('#raspisanie-table table.timetable').first();
  await table.waitFor({ timeout: 10000 });
  await page.waitForFunction(() => {
    const subjects = [...document.querySelectorAll('#raspisanie-table td.cell span[data-title]')];
    return subjects.every(subject => subject.title || subject.textContent.trim());
  }, null, { timeout: 12000 }).catch(error => {
    if (error.name !== 'TimeoutError') throw error;
    console.warn('Аудитория ' + id + ': не все названия загрузились');
  });
  const snapshot = await table.evaluate((element) => {
    const text = node => node?.textContent.trim() || '';
    const days = [...element.querySelectorAll('thead th')].slice(1).map(header => {
      const match = text(header).match(/^(\d{2})\.(\d{2})\.(\d{2})\b/);
      if (!match) throw new Error('Дата не распознана');
      return `20${match[3]}-${match[2]}-${match[1]}`;
    });
    const room = text(document.querySelector('.panel-heading .panel-title')).match(/^(.+)\s+-\s+(\S+)$/);
    if (!room || days.length < 6 || new Set(days).size !== days.length) throw new Error('Не распознаны заголовки таблицы');
    const rows = [...element.querySelectorAll('tbody tr')];
    if (!rows.length) throw new Error('Нет строк расписания');
    const lessons = rows.flatMap(row => {
      const cells = [...row.cells];
      const times = cells.shift()?.title.match(/^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})$/);
      if (!times || times[1] >= times[2] || cells.length !== days.length) throw new Error('Изменилась сетка расписания');
      return cells.flatMap((cell, index) => {
        const parts = [[]];
        for (const child of cell.children) {
          if (child.tagName === 'HR') parts.push([]);
          else parts.at(-1).push(child);
        }
        const entries = parts.filter(part => part.some(node => text(node))).map(part => {
          const subject = part.map(node => node.matches('span[data-title]') ? node : node.querySelector('span[data-title]')).find(Boolean);
          const kind = part.map(node => node.querySelector('b[title]')).find(Boolean);
          let title = subject?.title?.trim() || text(subject);
          if (kind) {
            const label = text(kind);
            // У события название стоит перед типом, а значки ВКС могут идти отдельным блоком.
            const block = part.find(node => node.contains(kind));
            const plain = text(block).replace(/\s+/g, ' ');
            const end = plain.indexOf('(' + label + ')');
            const event = end < 0 ? '' : plain.slice(0, end).trim();
            if (event && (!title || /^(КТ|РТ)$/i.test(label) && /рубежное тестирование/i.test(event))) {
              title = event;
            }
          }
          const links = part.flatMap(node => [...node.querySelectorAll('a[href]')]);
          const names = prefix => [...new Set(links.filter(link => link.getAttribute('href').startsWith(prefix)).map(text))];
          const teachers = names('/user_');
          const groups = names('/gruppa_');
          if (!title && !subject && (teachers.length || groups.length)) {
            const details = part.map(node => {
              const copy = node.cloneNode(true);
              copy.querySelectorAll('a, br, b[title]').forEach(element => element.remove());
              return text(copy);
            }).filter(Boolean).join(' ');
            title = details;
          }
          if (!title) title = 'Занятие не распознано';
          return {
            date: days[index].split('-').reverse().join('.'),
            number: null,
            time: `${times[1].replace(/^0/, '')}-${times[2]}`,
            subject: title,
            room: room[2],
            teacher: teachers.join(', '),
            kind: kind?.title.toLowerCase() || '',
            remote: /онлайн|вкс|дистанцион/i.test(
              part.flatMap(node => [node, ...node.querySelectorAll('[title]')])
                .map(node => node.title || '').join(' '),
            ),
            groups: groups.join(', '),
            subgroup: '',
          };
        });
        // ТПУ иногда повторяет только группу и второго преподавателя после <hr>.
        const result = [];
        for (const entry of entries) {
          const previous = result.at(-1);
          if (entry.subject === 'Занятие не распознано' && !entry.kind && entry.teacher &&
              entry.groups && previous?.groups === entry.groups &&
              previous.subject !== 'Занятие не распознано') {
            previous.teacher = [...new Set([previous.teacher, entry.teacher]
              .flatMap(value => value.split(', ')).filter(Boolean))].join(', ');
            previous.remote ||= entry.remote;
          } else {
            result.push(entry);
          }
        }
        return result;
      });
    });
    const sunday = new Date(`${days[0]}T00:00:00Z`);
    sunday.setUTCDate(sunday.getUTCDate() + 6);
    return {
      university: 'ТПУ', building: room[1].trim(), room: room[2],
      week: `${days[0]}..${days.at(-1)}`, source: 'ТПУ',
      first_day: days[0], last_day: sunday.toISOString().slice(0, 10), lessons,
    };
  });
  if (today < snapshot.first_day || today > snapshot.last_day || tomsk.format(new Date()) !== today) {
    throw new Error('Источник вернул расписание другой недели');
  }
  if (kcMode && snapshot.building !== kcName) throw new Error('Аудитория вне Кибернетического центра');
  const filename = path.join(directory, `${id}.json`);
  const staging = `${filename}.tmp`;
  await fs.writeFile(staging, JSON.stringify({ ...snapshot, updated_at: new Date().toISOString(), schedule_url: url }));
  await fs.rename(staging, filename);
  console.log(`Аудитория ${id}: загружено ${snapshot.lessons.length} занятий`);
}

async function getCycle(page, today) {
  for (const id of rooms) {
    try {
      const saved = JSON.parse(await fs.readFile(path.join(directory, `${id}.json`), 'utf8'));
      const cycle = saved.schedule_url?.match(/\/pomeschenie_\d+\/(\d{4}\/\d+)\/view\.html$/)?.[1];
      if (cycle && saved.first_day <= today && today <= saved.last_day) return cycle;
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
  }
  const response = await page.goto(`${origin}/site/campus.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if (!response?.ok()) throw new Error('Каталог корпусов недоступен');
  const roomWeek = await page.locator('a[href*="/sooruzhenie_"][href$="/view.html"]').first().getAttribute('href', { timeout: 10000 });
  const cycle = roomWeek?.match(/\/sooruzhenie_\d+\/(\d{4}\/\d+)\/view\.html$/)?.[1];
  if (!cycle) throw new Error('Учебная неделя не распознана');
  return cycle;
}

async function getKcRooms(page, cycle) {
  if (kcCatalog?.cycle === cycle) return kcCatalog.ids;
  const url = `${origin}/sooruzhenie_22/${cycle}/view.html`;
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if (!response?.ok() || new URL(page.url()).origin !== origin) throw new Error('Страница КЦ недоступна');
  await page.waitForFunction(() => [...document.querySelectorAll('a[href]')].some(link =>
    /^\/pomeschenie_\d+\//.test(new URL(link.href).pathname)
  ), null, { timeout: 10000 });
  const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(link => link.href));
  const ids = [...new Set(links.map(link => {
    const target = new URL(link);
    if (target.origin !== origin) return null;
    return target.pathname.match(/^\/pomeschenie_([1-9]\d{0,8})\/\d{4}\/\d+\/view\.html$/)?.[1];
  }).filter(Boolean))];
  if (!ids.length) throw new Error('На странице КЦ не найдены ссылки на аудитории');
  kcCatalog = { cycle, ids };
  console.log(`Кибернетический центр: найдено аудиторий — ${ids.length}`);
  return ids;
}

async function sync() {
  const browser = await chromium.launch(process.env.TPU_BROWSER_CHANNEL ? { channel: process.env.TPU_BROWSER_CHANNEL } : {});
  try {
    const page = await browser.newPage();
    let requests = 0;
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      const needed = url.origin === origin && (
        request.resourceType() === 'document' ||
        request.resourceType() === 'script' ||
        (request.resourceType() === 'xhr' && url.pathname === '/data/encrypt/decrypt.html')
      );
      if (!needed) return route.abort();
      requests++;
      return route.continue();
    });
    const today = tomsk.format(new Date());
    const cycle = await getCycle(page, today);
    let updated = 0;
    const roomIds = kcMode ? await getKcRooms(page, cycle) : rooms;
    for (const [index, id] of roomIds.entries()) {
      if (kcMode && index) await new Promise(resolve => setTimeout(resolve, 3000));
      try {
        await readRoom(page, id, cycle, today);
        updated++;
      } catch (error) {
        console.error(`Аудитория ${id}: ${error.message}`);
        if (error.stopCycle || error.name === 'TimeoutError') break;
      }
    }
    console.log(`Запросов к сайту ТПУ: ${requests}`);
    return updated === roomIds.length;
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!rooms.every(id => /^[1-9]\d{0,8}$/.test(id)) || new Set(rooms).size !== rooms.length || rooms.length > 3) {
    throw new Error('Укажите от 1 до 3 разных ID через запятую');
  }
  await fs.mkdir(directory, { recursive: true });
  if (process.argv.includes('--once')) {
    process.exitCode = (await sync()) ? 0 : 1;
    return;
  }
  while (true) {
    if (kcMode) await new Promise(resolve => setTimeout(resolve, hour - Date.now() % hour));
    try { await sync(); } catch (error) { console.error(error.message); }
    if (!kcMode) await new Promise(resolve => setTimeout(resolve, halfHour - Date.now() % halfHour));
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
