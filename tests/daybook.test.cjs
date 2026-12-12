const test = require('node:test');
const assert = require('node:assert/strict');
const calendar = require('../content/data/calendar_advice.json');
const quests = require('../content/data/quests.json').quests;
const guide = require('../content/data/guide_content.json');
const byId = Object.fromEntries(guide.map(section=>[section.id,section]));

test('day previews cross the year and leap day without rolling into another run',async()=>{
  const {weekFor,previewDate,daySummary}=await import('../src/daybook.js');
  assert.equal(previewDate('12-31',1),'01-01');
  assert.equal(previewDate('02-28',1),'02-29');
  assert.equal(previewDate('03-31',1),'03-31');
  assert.equal(previewDate('04-01',-7),'04-01');
  assert.equal(weekFor('04-01','it')[0].name,'ven');
  assert.equal(weekFor('03-31','en').at(-1).date,'03-31');
  const context={date:'05-22',adachiRank:6,route:'golden'};
  const upcoming=daySummary(calendar,quests,context,{},'05-24');
  assert.equal(upcoming.onDate[0].id,'lunch-05-24');
  assert.equal(context.date,'05-22');
  const q=quests.find(q=>q.available_from==='23/05');
  assert.ok(daySummary(calendar,quests,context,{},'05-23').opening.includes(q));
  assert.ok(!daySummary(calendar,quests,context,{[q.id]:'active'},'05-23').opening.includes(q));
});

test('Adachi evening-only opportunities depend on the next rank',async()=>{
  const {daySummary}=await import('../src/daybook.js');
  for(const rank of [0,1,2,3,4,5,6,null]) {
    const {onDate}=daySummary(calendar,quests,{route:'complice',adachiRank:rank},{},'06-15');
    assert.equal(onDate.some(r=>r.id==='adachi-meetings'),[2,3,4,null].includes(rank));
  }
});

test('recipe checks are branch-specific and independent of the session list',async()=>{
  const {lunchList,lunchAppendix}=await import('../src/lunches.js');
  const a={checks:{},playContext:{date:'11-01'}},b=structuredClone(a);
  a.checks['lunch:lunch-11-01']=true;
  assert.equal(lunchList(calendar,a,'made').count,1);
  assert.equal(lunchList(calendar,b,'made').count,0);
  assert.equal(lunchList(calendar,b,'next').visible[0].id,'lunch-11-01');
  assert.ok(lunchList(calendar,a,'next').visible.every(r=>r.eventDate.startsWith('0')));
  assert.ok(lunchList(calendar,b,'all','Chie').visible.every(r=>r.guests.includes('Chie')));
  for(const lang of ['en','it']){
    const appendix=lunchAppendix(calendar,lang,String);
    for(const recipe of calendar.filter(r=>r.category==='lunch')){
      assert.ok(appendix.includes(recipe['answer_'+lang]));
      assert.ok(appendix.includes(recipe['result_'+lang]));
    }
  }
});

test('overlay preserves branch-specific menu positions, including repeated Adachi responses',async()=>{
  const {createClarityViews}=await import('../src/clarity-views.js');
  const {answerStrip,questStrip}=await import('../src/choice-overlay.js');
  const {ENDING_CARDS}=await import('../src/content-map.js');
  const {answerGroups}=createClarityViews({byId,state:{endings:{}}});
  for(const lang of ['it','en']){
    for(const route of ENDING_CARDS){
      const strips=answerGroups(route).map(group=>answerStrip(group,lang,String)).filter(Boolean);
      if (['bad1','bad2'].includes(route.id)) {assert.equal(strips.length,0);continue;}
      assert.deepEqual(strips[0].rows.map(r=>r.option),[3,1,3,2,3,2]);
      if(route.id==='complice') {
        assert.ok(strips[1].hint.includes(lang==='it'?'Incontra Adachi':'Go see Adachi'));
        assert.equal(strips[1].rows[1].text,strips[1].rows[2].text);
        assert.equal(strips[1].rows[5].text,lang==='it'?'Dai fuoco alla lettera':'Set fire to the letter');
      }
      if(['true','golden'].includes(route.id)) {
        assert.deepEqual(strips[1].rows.map(r=>r.option),[2,2,1,3]);
        assert.deepEqual(strips[2].rows.map(r=>r.option),[2,2,3,2,2,3]);
      }
    }
    assert.equal(questStrip(64,lang).rows[0].text,lang==='it'?'Francia':'Uruguay');
    assert.equal(questStrip(55,lang).rows.at(-1).option,2);
  }
});
