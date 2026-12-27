const test=require('node:test');
const assert=require('node:assert/strict');
const {quests}=require('../content/data/quests.json');
const calendar=require('../content/data/calendar_advice.json');
const dates=import('../src/date-review.js');
const run=import('../src/run-plan.js');
const view=import('../src/deadline-view.js');

test('only unfinished checks in [old day, new day) trigger review, including January',async()=>{
  const {reviewDates}=await dates;
  const check=(start,date,states={},ctx={})=>reviewDates(quests,calendar,states,start,{date,route:'any',...ctx},'en');
  for(const a of [null,'','invalid','07-26','11-01']) assert.deepEqual(check(a,'07-26'),[]);
  assert.deepEqual(check('07-24','07-25'),[]);
  assert.deepEqual(check('07-25','07-26',{5:'done'}),[]);
  assert.deepEqual(check('07-25','07-26')[0].quests.map(r=>r.id),[5]);
  const crossed=check('11-16','11-17',{30:'done'});
  assert.deepEqual(crossed[0].quests.map(r=>r.id),[35,36,43,52,53]);
  assert.equal(crossed[0].events.length,0);
  assert.deepEqual(check('12-24','01-03',{}, {route:'golden'}).map(x=>x.date),['12-24','01-02']);
  assert.deepEqual(check('06-04','06-05',{}, {flags:{kanjiRescued:true}}),[]);
  assert.deepEqual(check('11-01','11-02',{}, {route:'complice',adachiRank:6}),[]);
  assert.equal(check('11-01','11-02',{}, {route:'complice',adachiRank:5})[0].events[0].id,'adachi-rank-six');
  assert.deepEqual(check('05-24','05-25'),[]);
});

test('each book follow-up and date review uses the correct language',async()=>{
  const {reviewDates,dateReviewBody}=await dates;
  const groups=reviewDates(quests,calendar,{},'07-16',{date:'07-18',route:'any'},'en');
  assert.deepEqual(groups.map(g=>g.date),['07-17']);
  for(const lang of ['en','it']){
    const html=dateReviewBody(groups,'07-16','07-18',lang,String);
    assert.ok(html.includes(groups[0].events[0]['title_'+lang]));
    assert.match(html,lang==='it'?/18 luglio/:/18 July/);
  }
});
test('a trip is atomic, respects order and keeps diary, custom entries and counter values',async()=>{
  const {addTrip}=await run;
  const branch={quests:{46:'active'},haul:{46:2},overlayPlan:{items:[{id:'one',text:'Hi',kind:'manual'}]}};
  assert.equal(addTrip(branch,quests,[46,47],x=>x).ok,true);
  const items=branch.overlayPlan.items;
  assert.deepEqual(items.map(i=>i.ref),['','46','47']);
  assert.deepEqual(items.slice(1).map(i=>i.labelMode),['materials','materials-first']);
  assert.equal(items[0].text,'Hi');
  assert.deepEqual(branch.quests,{46:'active'});
  assert.deepEqual(branch.haul,{46:2});
  const snapshot=structuredClone(branch);
  for(const ids of [[51,46],[47,51],[51,51],[51,1],[]]){
    assert.equal(addTrip(branch,quests,ids,x=>x).ok,false);
    assert.deepEqual(branch,snapshot);
  }
  branch.overlayPlan.items=Array.from({length:29},(_,i)=>({id:String(i),text:'plan '+i}));
  assert.equal(addTrip(branch,quests,[46,47],x=>x).reason,'limit');
  assert.equal(branch.overlayPlan.items.length,29);
});

test('the checklist and the active guide both cover the stat check for Q53',async()=>{
  const {deadlineAppendix}=await view;
  const guide=require('../content/data/guide_content.json');
  const q53=quests.find(q=>q.id===53);
  assert.match(q53.objective,/Dialettica 5/);
  assert.ok(guide.find(s=>s.id==='quest_53').blocks.some(b=>b.text===q53.objective));
  assert.match(require('../src/locales/quests.en.json')[q53.objective],/Expression 5/);
  for(const lang of ['en','it']){
    const html=deadlineAppendix(quests,lang,String);
    assert.equal((html.match(/<h3>/g)||[]).length,7);
    assert.match(html,lang==='en'?/Expression 5/:/Dialettica 5/);
    assert.match(html,/Q43 \+ Q52/);
  }
});
