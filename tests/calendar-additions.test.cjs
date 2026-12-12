const test = require('node:test');
const assert = require('node:assert/strict');
const calendar = require('../content/data/calendar_advice.json');
const guide = require('../content/data/guide_content.json');
const {adachi} = require('../content/data/preparation.json');
const model = import('../src/play-context.js');

test('calendar links resolve and each reminder has one stable journal ID', async () => {
  const {gameDay} = await model;
  assert.equal(new Set(calendar.map(row => row.id)).size, calendar.length);
  const sections = new Set(guide.map(section => section.id));
  for (const row of calendar) {
    assert.match(row.id, /^[\w-]{1,100}$/);
    if (row.sectionId) assert.ok(sections.has(row.sectionId), row.id);
    const dates = [row.from, row.eventDate, ...(row.followUpDates || []), row.to].map(gameDay);
    assert.ok(dates.every(Number.isInteger), row.id);
    assert.deepEqual(dates, dates.toSorted((a, b) => a - b), row.id);
    for (const lang of ['it', 'en']) {
      assert.ok(row['body_' + lang].trim(), row.id);
      assert.ok(row['title_' + lang].trim(), row.id);
    }
    assert.ok(row.urls.length >= 2 && row.urls.every(url => url.startsWith('https://')), row.id);
  }
});

test('the 23 dated lunches use the confirmed menu slots and perfect outcomes in each edition', async () => {
  const {gameDay, relevantAdvice} = await model;
  const dates = [
    '04-25','05-12','05-24','05-31','06-12','06-29','07-06','07-12','07-14',
    '09-04','09-11','09-21','09-26','09-29','10-02','10-12','10-25','11-01',
    '01-11','01-16','01-23','01-26','02-01',
  ];
  const lunches = calendar.filter(row => row.category === 'lunch').sort((a,b) => gameDay(a.eventDate)-gameDay(b.eventDate));
  assert.deepEqual(lunches.map(row => row.eventDate), dates);
  assert.deepEqual(lunches.map(row => row.option), [2,3,1,2,3,3,2,3,3,3,2,2,1,3,1,3,1,1,3,1,3,2,3]);
  assert.equal(new Set(lunches.map(row => row.menu)).size, dates.length);
  for (const row of lunches) {
    assert.equal(row.from, row.eventDate);
    assert.equal(row.to, row.eventDate);
    assert.ok(row.guests.length > 0);
    assert.equal(row.id, 'lunch-' + row.eventDate);
    const onDay = relevantAdvice(calendar, {date: row.eventDate, route: 'golden'}, {}, 0);
    assert.ok(onDay.some(event => event.id === row.id && event.eventIn === 0), row.id);
    for (const lang of ['it', 'en']) {
      assert.ok(row['title_' + lang].includes(row['dish_' + lang]));
      assert.ok(row['title_' + lang].includes(row.option + '. ' + row['answer_' + lang]));
      assert.ok(row['body_' + lang].includes(row['result_' + lang]));
    }
  }
  const rolls = lunches.find(row => row.eventDate === '11-01');
  assert.equal(rolls.answer_en, 'Mix and cool simultaneously');
  assert.equal(rolls.answer_it, 'Mescolare e raffreddare insieme');
  assert.equal(rolls.result_it, 'Bento con California roll regale');
  assert.equal(lunches.filter(row => gameDay(row.eventDate) >= gameDay('01-11')).length, 5);
});

test('social link reminders follow the reviewed schedule and disappear at the relevant rank', async () => {
  const {relevantAdvice} = await model;
  const meetings = calendar.find(row => row.id === 'adachi-meetings');
  const cutoff = calendar.find(row => row.id === 'adachi-rank-six');
  const pad = n => String(n).padStart(2, '0');
  const schedule = Object.values(adachi.availability).flatMap((days, index) => days.map(day => pad(index+5) + '-' + pad(day)));
  assert.deepEqual([meetings.eventDate, ...meetings.followUpDates, cutoff.eventDate], schedule);
  assert.deepEqual(meetings.nightOnlyDates, ['06-15', '08-23', '09-01', '10-06']);
  const adachiDay = adachiRank => relevantAdvice(calendar, {date:'05-22', route:'complice', adachiRank}).find(row => row.id === meetings.id);
  assert.equal(adachiDay(1).focusDate, '05-23');
  assert.equal(adachiDay(6), undefined);
  const marieDay = marieRank => relevantAdvice(calendar, {date:'07-24', route:'golden', marieRank}).find(row => row.id === 'marie-rise-unlock');
  assert.equal(marieDay(4).eventIn, 0);
  assert.equal(marieDay(5), undefined);
});

test('the optional Margaret path distinguishes the December planning target from the March event', async () => {
  const {relevantAdvice} = await model;
  const reminders = (date, route, ngPlus, flags = {}) => relevantAdvice(calendar, {date, route, ngPlus, flags}).filter(row => row.category === 'ngplus');
  assert.deepEqual(reminders('12-22', 'true', true).map(x => x.dateKind), ['recommended']);
  assert.deepEqual(reminders('12-22', 'true', true, {decemberDungeon: true}), []);
  assert.deepEqual(reminders('03-20', 'golden', true).map(x => x.dateKind), ['event']);
  assert.deepEqual(reminders('03-20', 'golden', false), []);
  assert.deepEqual(reminders('03-20', 'normal', true), []);
});
