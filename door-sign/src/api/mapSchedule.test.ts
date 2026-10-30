import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InvalidScheduleError, mapSchedule } from './mapSchedule';
import occupied from '../fixtures/occupied.json';
import occupiedParallel from '../fixtures/occupied-parallel.json';
import freeUntilNext from '../fixtures/free-until-next.json';
import noMoreClasses from '../fixtures/no-more-classes.json';

test('busy: одна текущая пара, следующая, «занято до»', () => {
  const data = mapSchedule(occupied);
  assert.equal(data.status, 'OCCUPIED');
  assert.equal(data.roomName, '313');
  assert.equal(data.roomKind, 'Учебная аудитория');
  assert.equal(data.capacity, 36);
  assert.equal(data.currentLessons.length, 1);
  assert.equal(data.currentLessons[0].discipline, 'Код ТПУ');
  assert.equal(data.currentLessons[0].type, 'практика');
  assert.equal(data.currentLessons[0].startTime, '2026-10-07T14:35:00+07:00');
  assert.deepEqual(data.nextLesson?.groups, ['8ПМ61', '8ПМ62']);
  assert.equal(data.busyUntil, '2026-10-07T18:05:00+07:00');
  assert.equal(data.freeUntil, undefined);
});

test('free_until_next: «свободно до» = начало следующей пары, busy_until игнорируется', () => {
  const data = mapSchedule(freeUntilNext);
  assert.equal(data.status, 'FREE_UNTIL_NEXT');
  assert.equal(data.currentLessons.length, 0);
  assert.equal(data.freeUntil, '2026-10-07T16:30:00+07:00');
  assert.equal(data.busyUntil, undefined);
});

test('no_more_classes: пар нет', () => {
  const data = mapSchedule(noMoreClasses);
  assert.equal(data.status, 'NO_MORE_CLASSES');
  assert.equal(data.currentLessons.length, 0);
  assert.equal(data.nextLesson, undefined);
  assert.equal(data.busyUntil, undefined);
});

test('будущий формат: current_lessons, building, schedule_url', () => {
  const data = mapSchedule(occupiedParallel);
  assert.equal(data.currentLessons.length, 2);
  assert.equal(data.currentLessons[1].discipline, 'Иностранный язык');
  assert.equal(data.building, 'Кибернетический центр');
  assert.equal(data.scheduleUrl, 'https://example.invalid/schedule/313');
});

test('current_lessons важнее current_lesson', () => {
  const raw = structuredClone(occupied) as Record<string, unknown>;
  raw.current_lessons = [];
  raw.status = 'free_until_next';
  assert.equal(mapSchedule(raw).currentLessons.length, 0);
});

test('пустые строки и null превращаются в отсутствие значения', () => {
  const raw = structuredClone(occupied);
  raw.current_lesson.program = '   ';
  (raw.current_lesson as Record<string, unknown>).teacher = null;
  (raw.current_lesson as Record<string, unknown>).kind = '';
  const lesson = mapSchedule(raw).currentLessons[0];
  assert.equal(lesson.program, undefined);
  assert.equal(lesson.teacher, undefined);
  assert.equal(lesson.type, undefined);
});

test('группы строкой через запятую тоже понимаются', () => {
  const raw = structuredClone(occupied) as { current_lesson: Record<string, unknown> };
  raw.current_lesson.groups = '8ПМ61, 8ПМ62';
  assert.deepEqual(mapSchedule(raw).currentLessons[0].groups, ['8ПМ61', '8ПМ62']);
});

test('нулевое или отсутствующее число мест не показывается', () => {
  const raw = structuredClone(occupied) as { auditorium: Record<string, unknown> };
  raw.auditorium.seats = 0;
  assert.equal(mapSchedule(raw).capacity, undefined);
});

test('ошибки: всё, что нельзя честно показать, — исключение', () => {
  const bad: Array<[string, unknown]> = [
    ['не объект', 'hello'],
    ['null', null],
    ['неизвестный статус', { ...occupied, status: 'maintenance' }],
    ['нет аудитории', { ...occupied, auditorium: undefined }],
    ['нет номера', { ...occupied, auditorium: { id: 1, number: '' } }],
    ['busy без пары', { ...occupied, current_lesson: null }],
    ['битая дата', { ...occupied, current_lesson: { ...occupied.current_lesson, start: 'вчера' } }],
    ['пара без названия', { ...occupied, current_lesson: { ...occupied.current_lesson, title: '' } }],
  ];
  for (const [name, raw] of bad) {
    assert.throws(() => mapSchedule(raw), InvalidScheduleError, name);
  }
});

test('одна лекция, записанная на каждую группу отдельно, склеивается в одну пару', () => {
  const raw = structuredClone(occupiedParallel) as { current_lessons: Array<Record<string, unknown>> };
  const lecture = raw.current_lessons[0];
  raw.current_lessons = ['8ВМ61', '8ВМ62', '8ВМ63', '8ВМ64', '8ВМ65'].map((g) => ({
    ...lecture,
    groups: [g],
  }));
  const lessons = mapSchedule(raw).currentLessons;
  assert.equal(lessons.length, 1);
  assert.deepEqual(lessons[0].groups, ['8ВМ61', '8ВМ62', '8ВМ63', '8ВМ64', '8ВМ65']);
  assert.equal(lessons[0].program, '09.04.01 Информатика и вычислительная техника');
});

test('склейка: разные программы у групп сохраняются обе, повторы групп убираются', () => {
  const raw = structuredClone(occupiedParallel) as { current_lessons: Array<Record<string, unknown>> };
  const lecture = raw.current_lessons[0];
  raw.current_lessons = [
    { ...lecture, groups: ['8ВМ61'], program: 'Программа А' },
    { ...lecture, groups: ['8ВМ61', '8ПМ61'], program: 'Программа Б' },
  ];
  const [lesson] = mapSchedule(raw).currentLessons;
  assert.deepEqual(lesson.groups, ['8ВМ61', '8ПМ61']);
  assert.equal(lesson.program, 'Программа А; Программа Б');
});

test('склейка не трогает действительно разные пары', () => {
  assert.equal(mapSchedule(occupiedParallel).currentLessons.length, 2);
});
