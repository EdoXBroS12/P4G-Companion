const test = require('node:test');
const assert = require('node:assert/strict');
const calendar = require('../content/data/calendar_advice.json');
const {quests} = require('../content/data/quests.json');
const model = import('../src/play-context.js');

test('a Golden player in May sees the missable book before June and December targets', async () => {
  const {relevantAdvice} = await model;
  const ctx = {date:'05-22', route:'golden', marieRank:2, flags:{}};
  const rows = relevantAdvice(calendar,ctx);
  assert.deepEqual(rows.slice(0,2).map(row => [row.id,row.eventIn]), [
    ['book-witch-detective',7], ['kanji-rescue',13]
  ]);
  assert.equal(rows.find(row => row.id === 'marie-before-december-boss').agendaGroup,'planning');
  assert.equal(rows.some(row => row.id === 'adachi-rank-six'),false);
});

test('a multi-day reminder follows its next actionable day', async () => {
  const {relevantAdvice} = await model;
  for (const [id,date,next] of [
    ['book-polyland','07-14','07-15'], ['book-polyland','07-15','07-15'],
    ['book-polyland','07-16','07-17'], ['hospital-visits','11-21','11-22'],
    ['hospital-visits','11-23','11-23'], ['hospital-visits','11-24','11-24']
  ]) {
    const row = relevantAdvice(calendar,{date,route:'any'}).find(row => row.id === id);
    assert.equal(row.focusDate,next);
    assert.equal(row.agendaGroup,'upcoming');
  }
});

test('passing an unlock date keeps a reminder actionable without showing it as upcoming', async () => {
  const {relevantAdvice} = await model;
  const list = date => relevantAdvice(calendar,{date,route:'any'});
  const q = date => list(date).find(row => row.id === 'quest-sixty-nine');
  assert.equal(q('01-23').agendaGroup,'upcoming');
  assert.equal(q('01-24').agendaGroup,'ongoing');
  assert.equal(q('01-24').eventIn,-1);
  assert.equal(q('02-06'),undefined);
  assert.equal(list('12-19').find(row => row.id === 'january-margaret-search').agendaGroup,'upcoming');
});

test('marking a rescue survives reloading; undo and sibling journals keep independent state', async () => {
  const {ensurePlayContext,setCalendarCompletion,relevantAdvice} = await model;
  const profile = {quests:{4:'active'}};
  Object.assign(ensurePlayContext(profile),{date:'05-29',route:'golden'});
  const sibling = structuredClone(profile);
  const kanji = calendar.find(row => row.id === 'kanji-rescue');
  const visible = branch => relevantAdvice(calendar,ensurePlayContext(branch),branch.quests).some(row => row.id === kanji.id);
  assert.equal(setCalendarCompletion(profile,kanji,true),true);
  const restored = JSON.parse(JSON.stringify(profile));
  assert.equal(visible(restored),false);
  assert.equal(visible(sibling),true);
  assert.equal(setCalendarCompletion(restored,kanji,false),true);
  assert.equal(visible(restored),true);
  assert.deepEqual(restored.quests,{4:'active'});
  assert.equal(setCalendarCompletion(restored,calendar[0],true),false);
  assert.equal(restored.playContext.flags.decemberDungeon,null);
});

test('campaign forks expose the hospital save for all seven routes and reserve later forks', async () => {
  const {ensurePlayContext,PLAY_ROUTES,relevantAdvice} = await model;
  for (const route of PLAY_ROUTES.filter(id => id !== 'any')) {
    const ctx = ensurePlayContext({playContext:{route,date:'12-01'}});
    assert.equal(ctx.route,route);
    const ids = relevantAdvice(calendar,ctx).map(row => row.id);
    assert.ok(ids.includes('december-three-save'));
    assert.equal(ids.includes('december-five-save'),!['bad1','bad2'].includes(route));
  }
});

test('suggested turn-ins stay on the correct side of the date boundary in the journal', async () => {
  const {questTargets} = await model;
  const list = (date,states={}) => questTargets(quests,states,date);
  assert.deepEqual(list('07-11').upcoming.map(row => row.q.id),[5]);
  assert.deepEqual(list('07-25').upcoming.map(row => row.q.id),[5]);
  assert.deepEqual(list('07-26').upcoming,[]);
  assert.deepEqual(list('07-26').past.map(row => row.q.id),[5]);
  assert.deepEqual(list('07-26',{5:'done'}).past,[]);
  assert.deepEqual(list('11-10').upcoming.map(row => row.q.id),[30,35,36,43,52,53]);
  assert.deepEqual(list(null),{upcoming:[],past:[]});
});
