const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const data = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

async function setup() {
  const {createPlanLabels, journalName} = await import('../src/plan-language.js');
  const {createI18n} = await import('../src/i18n.js');
  const {makeCollectionGoal} = await import('../src/collection-model.js');
  const {routeGuideSteps} = await import('../src/journey-model.js');
  const {addPlanItem, ensurePlan, updatePlanItem} = await import('../src/overlay-plan.js');
  const i18n = createI18n();
  const dictionaries = fs.readdirSync(path.join(root, 'src/locales')).map(file => data('src/locales/' + file));
  i18n.setDictionary(Object.assign({}, ...dictionaries));
  const quests = data('content/data/quests.json').quests;
  const calendar = data('content/data/calendar_advice.json'), mastery = data('content/data/mastery_topics.json');
  const targets = data('content/Margaret_Fusioni/data/fusion_data.json').targets;
  const byId = Object.fromEntries(data('content/data/guide_content.json').map(section => [section.id, section]));
  const display = createPlanLabels({quests, calendar, mastery, targets, byId, steps:routeGuideSteps,
    tFor:i18n.tFor, term:value => value, questTitle:(id,language) => quests[id-1]['name_' + language]});
  return {display, calendar, mastery, quests, targets, steps:routeGuideSteps, tFor:i18n.tFor,
    addPlanItem, ensurePlan, updatePlanItem, journalName, makeCollectionGoal};
}

test('legacy IT and EN pins resolve separately by calendar event, chapter, mastery and route', async () => {
  const {display,calendar,mastery,steps,tFor} = await setup();
  const route = steps.golden.find(step => tFor(step.title,'en') !== step.title);
  const books = calendar.filter(row => row.sectionId === 'libri');
  assert.ok(books.length >= 2);
  const cases = [
    ...books.map(row => ['chapter',row.sectionId,row.title_it,row.title_en]),
    ...books.map(row => ['calendar',row.id,row.title_it,row.title_en]),
    ['mastery',mastery[0].id,mastery[0].title_it,mastery[0].title_en],
    ['route','golden@'+route.id,route.title,tFor(route.title,'en')],
    ['route','golden',route.title,tFor(route.title,'en')],
  ];
  for (const [kind,ref,it,en] of cases) for (const text of [it,en]) {
    const saved = {kind,ref,text};
    assert.equal(display(saved,'it'),it);
    assert.equal(display(saved,'en'),en);
    assert.deepEqual(saved,{kind,ref,text});
  }
});

test('old quest and material pins preserve their original goal and acceptance note in both languages', async () => {
  const {display,quests,makeCollectionGoal,tFor} = await setup();
  const quest = quests[3], prefix = 'Q04 · ';
  for (const lang of ['it','en']) {
    const legacy = {kind:'quest',ref:'4',text:prefix+tFor(quest.name_it,lang)};
    assert.equal(display(legacy,'it'),prefix+quest.name_it);
    assert.equal(display(legacy,'en'),prefix+quest.name_en);
    for (const status of ['active','todo']) {
      const make = language => makeCollectionGoal({...quest,status},value => tFor(value,language)).text;
      const collection = {...legacy,text:make(lang)};
      assert.equal(display(collection,'it'),make('it'));
      assert.equal(display(collection,'en'),make('en'));
    }
  }
});

test('editing a generated label takes precedence over any dictionary match, including after reload', async () => {
  const {display,calendar,addPlanItem,ensurePlan,updatePlanItem,journalName} = await setup();
  const event = calendar[0], diary = {};
  const {item} = addPlanItem(diary,{kind:'calendar',ref:event.id,labelMode:'title',text:'Original label'});
  assert.equal(display(item,'it'), event.title_it);
  assert.equal(display(item,'en'), event.title_en);
  updatePlanItem(diary,item.id,{text:event.title_it,done:true});
  const [reloaded] = ensurePlan(structuredClone(diary)).items;
  assert.equal(display(reloaded,'en'),event.title_it);
  assert.equal(reloaded.done,true);
  assert.equal(reloaded.ref,event.id);
  assert.equal(display({kind:'manual',text:event.title_it},'en'),event.title_it);
  assert.equal(display({kind:'calendar',ref:event.id,text:'My older note'},'it'),'My older note');
  assert.equal(journalName('comune','Comune · prima dei bivi','en'),'Shared · before the branches');
  assert.equal(journalName('ramo-3','Comune · prima dei bivi','en'),'Comune · prima dei bivi');
  assert.equal(journalName('comune','My notes','it'),'My notes');
});
