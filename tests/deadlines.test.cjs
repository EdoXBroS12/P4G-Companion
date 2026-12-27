const test = require('node:test');
const assert = require('node:assert/strict');
const catalogue = require('../content/data/quests.json');
const {quests} = catalogue;
const api = import('../src/deadlines.js');
const ids = rows => rows.map(row => row.id);
const twins = [30, 35, 36, 43, 52, 53];

test('deadline rows distinguish planning dates from availability for the seven tracked requests', async () => {
  const {deadlineRows} = await api;
  const rows = deadlineRows(catalogue, {}, '07-24');
  assert.deepEqual(ids(rows), [5,...twins]);
  assert.equal(rows[0].opened, '05-02');
  assert.equal(rows[0].date, '07-25');
  assert.equal(rows[0].days, 1);
  assert.ok(rows.slice(1).every(row => row.date === '11-16'));
  assert.ok(rows.every(row => row.state === 'todo'));
  assert.deepEqual(ids(deadlineRows([...quests].reverse(), {}, '07-24')), ids(rows));
  for (const date of [null, undefined, '02-30', '12-99']) {
    assert.ok(deadlineRows(quests,{},date).every(r=>r.days===null));
  }
});

test('both branches of the twin chain use each unfinished dependency once and respect diary boundaries', async () => {
  const {deadlineRows} = await api;
  const a = Object.freeze({30:'done',35:'active',52:'unknown'});
  const rows = deadlineRows(quests, a, '11-10');
  assert.deepEqual(rows.map(r=>r.prerequisites),[[],[],[30],[35],[30],[36],[43,52]]);
  assert.deepEqual(rows.at(-1).blockers,[35,36,43,52]);
  assert.equal(rows[2].state,'active');
  assert.deepEqual(deadlineRows(quests,{},'11-10').at(-1).blockers,[30,35,36,43,52]);
  assert.deepEqual(deadlineRows(quests,{52:'done',43:'done'},'11-10').at(-1).blockers,[]);
  assert.deepEqual(deadlineRows(quests,{53:'done'},'11-10').at(-1).blockers,[]);
});

test('crossing includes the day being left and excludes the destination, previous dates and completed requests', async () => {
  const {crossedDeadlines} = await api;
  const cross = (a,b,states={}) => ids(crossedDeadlines(quests,states,a,b));
  assert.deepEqual(cross('05-02','07-25'),[]);
  assert.deepEqual(cross('07-25','07-26'),[5]);
  assert.deepEqual(cross('07-25','07-26',{5:'done'}),[]);
  assert.deepEqual(cross('07-25','11-16'),[5]);
  assert.deepEqual(cross('11-16','11-17',{30:'done',35:'active'}),twins.slice(1));
  assert.deepEqual(cross('07-26','02-01'),twins);
  assert.deepEqual(cross('05-02','03-20'),[5,...twins]);
  for(const [a,b] of [[null,'01-01'],['06-01',null],['06-01','06-01'],['02-01','11-01'],['02-30','12-01']]) {
    assert.deepEqual(cross(a,b),[]);
  }
});

test('localised advice names the Q53 stat and keeps overdue items checkable', async () => {
  const {deadlineRows} = await api;
  const it = deadlineRows(quests,{},'11-17','it');
  const en = deadlineRows(quests,{},'11-17','en');
  assert.ok(it.every((r,i) => r.tip && en[i].tip && r.tip !== en[i].tip && r.state === 'todo'));
  assert.equal(it.at(-1).days,-1);
  assert.match(it.at(-1).tip,/Dialettica 5 \(Coinvolgente\)/);
  assert.match(en.at(-1).tip,/Expression 5 \(Enthralling\)/);
  assert.match(it[0].tip,/Statua di demone/);
  assert.match(en[0].tip,/Demon Statue/);
});
