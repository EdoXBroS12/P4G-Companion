const test = require('node:test');
const assert = require('node:assert/strict');
const haul = import('../src/haul.js');
const {quests} = require('../content/data/quests.json');

test('every repeated dungeon material has the correct inventory label and quantity', async () => {
  const {haulProgress,haulView} = await haul;
  const ids = [];
  for (const q of quests) {
    const expected = q.dungeon && q.item?.match(/^(.+?) ×(\d+)/);
    if (!expected || Number(expected[2]) < 2) {
      assert.equal(haulProgress({},q.id),null);
      assert.equal(haulView(q.id,{},'en'),'');
      continue;
    }
    ids.push(q.id);
    assert.deepEqual(haulProgress({},q.id),{count:0,total:Number(expected[2])});
    const label = expected[1].replace('Fashionable Dishes','Fashionable Dish');
    assert.ok(haulView(q.id,{},'en').includes('<strong>'+label+'</strong>'));
    assert.ok(!haulView(q.id,{},'it').includes(label));
  }
  assert.deepEqual(ids,[31,34,40,46,47,63,66,67]);
});

test('legacy saves and imported counters normalize without inventing items or retaining arbitrary keys',async () => {
  const {ensureHaul,haulProgress,changeHaul} = await haul;
  for (const invalid of [null,undefined,[],4,'47']) assert.deepEqual(ensureHaul({haul:invalid}),{});
  const branch = {haul:JSON.parse('{"31":7,"34":-1,"40":1.5,"46":"2","47":2,"63":3,"67":false,"44":9,"__proto__":9}')};
  assert.deepEqual(ensureHaul(branch),{31:6,47:2,63:3});
  assert.equal(haulProgress(branch,'47').count,2);
  assert.deepEqual(ensureHaul(JSON.parse(JSON.stringify(branch))),branch.haul);
  for (const id of ['047','4.7','__proto__',47.1,[],67n,{},4]) assert.equal(changeHaul(branch,id,1),false);
  for (const step of [2,-2,null,undefined,true,'',NaN,Infinity,'1x']) assert.equal(changeHaul(branch,47,step),false);
  assert.deepEqual(branch.haul,{31:6,47:2,63:3});
});

test('manual counts survive a branch copy and do not check off quests or session items',async () => {
  const {changeHaul,haulProgress,haulView} = await haul;
  const branch = {quests:{40:'active'},overlayPlan:{items:[{kind:'quest',ref:'40',done:false}]}};
  assert.equal(changeHaul(branch,'40','-1'),false);
  assert.equal(changeHaul(branch,'40','1'),true);
  const fork = structuredClone(branch);
  for (let i=0;i<2;i++) assert.equal(changeHaul(fork,40,1),true);
  assert.equal(changeHaul(fork,40,1),false);
  assert.deepEqual(haulProgress(branch,40),{count:1,total:3});
  assert.deepEqual(haulProgress(fork,40),{count:3,total:3});
  assert.deepEqual(branch.quests,fork.quests);
  assert.deepEqual(branch.overlayPlan,fork.overlayPlan);
  const view = haulView('40',fork,'it',true);
  assert.match(view,/haul-mini haul-full/);
  assert.match(view,/data-haul="40"/);
  assert.match(view,/data-delta="1"[^>]+disabled/);
  assert.match(view,/data-no-translate/);
  assert.match(view,/Piatto alla moda/);
  assert.match(view,/3 \/ 3/);
  assert.equal(changeHaul(branch,40,-1),true);
  assert.deepEqual(branch.haul,{});
});

test('Daidara materials, retained drops and the extra trade item have distinct instructions',async () => {
  const {haulView} = await haul;
  for (const compact of [false,true]) {
    for (const id of [31,34,47,66]) {
      assert.match(haulView(id,{},'en',compact),/Sell to Daidara/);
      assert.match(haulView(id,{},'it',compact),/Vendi a Daidara/);
    }
    for (const id of [40,46,63]) {
      assert.match(haulView(id,{},'en',compact),/Keep for the quest/);
      assert.match(haulView(id,{},'it',compact),/Conserva per la quest/);
    }
    assert.match(haulView(67,{},'it',compact),/Serve anche 1 Pietra Mondo/);
    assert.match(haulView(67,{},'en',compact),/Also need 1 Mondo Stone/);
  }
});
