const test = require('node:test');
const assert = require('node:assert/strict');
const catalogue = require('../content/data/quests.json');
const terms = import('../src/game-terms.js');
const collection = import('../src/collection-model.js');
const explorer = import('../src/expedition.js');

async function view(lang, ui, branch) {
  const {createI18n} = await import('../src/i18n.js');
  const {localizeGuideText} = await terms;
  const {expeditionView} = await explorer;
  const i18n = createI18n();
  i18n.setDictionary(require('../src/locales/quests.en.json'));
  return expeditionView({
    D:{quests:catalogue}, ui, profile:() => branch, rawEsc:String,
    btn:(label,action,attrs) => `<button data-action="${action}" ${attrs}>${label}</button>`,
    i18n:{getLanguage:() => lang, t:s => localizeGuideText(i18n.tFor(s,lang),lang)},
  });
}

test('every quest with a dungeon has one destination, other quests have none', async () => {
  const {expeditionForQuest,expeditionModel} = await explorer;
  const {normalizeCollection} = await collection;
  const data = normalizeCollection(catalogue);
  const {groups} = expeditionModel(data,{});
  const quests = groups.flatMap(group => group.rows.map(q => q.id));
  assert.deepEqual(quests.sort((a,b) => a-b), data.filter(q => q.dungeon).map(q => q.id));
  assert.equal(quests.length, 36);
  for (const q of data) {
    const key = expeditionForQuest(String(q.id));
    if (!q.dungeon) assert.equal(key, null);
    else assert.equal(key, groups.find(group => group.rows.includes(q)).key);
  }
  assert.equal(expeditionForQuest(67),'hands');
  assert.equal(expeditionForQuest('03'),'konishi');
});

test('floor coverage preserves gaps, chest tips, chapters, and conflicting evidence', async () => {
  const {expeditionFloors} = await explorer;
  const floors = id => expeditionFloors(catalogue.quests.find(q => q.id === id).floors);
  assert.deepEqual(floors(17).floors,[3,4,6]);
  assert.deepEqual(floors(33).floors,[5,6,7,8,10]);
  assert.deepEqual(floors(37).preferred,[3,4,6,7]);
  assert.deepEqual(floors(39).floors,[3,4]);
  assert.deepEqual(floors(47).preferred,[4,6]);
  assert.deepEqual(floors(57).uncertain,[7]);
  assert.deepEqual(floors(63).floors,[6]);
  assert.deepEqual(floors(67).floors,[]);
  assert.deepEqual(expeditionFloors('Check this after 12/24').floors,[]);
});

test('active quest opens its area and an empty filter never widens the result set', async () => {
  const {expeditionModel} = await explorer;
  const {normalizeCollection} = await collection;
  const rows = normalizeCollection(catalogue,{states:{47:'active',51:'done'}});
  const base = {expeditionFloor:'4'};
  const pending = expeditionModel(rows,base);
  assert.equal(pending.selected.key,'lab');
  assert.deepEqual(pending.visible.map(q => q.id),[46,47]);
  assert.deepEqual(expeditionModel(rows,{...base,expeditionStatus:'done'}).visible.map(q => q.id),[51]);
  assert.equal(expeditionModel(rows,{expeditionFloor:1,expeditionStatus:'active'}).visible.length,0);
  assert.equal(expeditionModel(rows,{expeditionDungeon:'unknown',expeditionFloor:'bad'}).floor,null);
});

test('both languages expose the quest conflict and disable duplicate pins without modifying the journal', async () => {
  const branch = {quests:{51:'active'}, overlayPlan:{items:[{kind:'quest',ref:'47'}]}};
  const prior = structuredClone(branch);
  const ui = {expeditionDungeon:'lab',expeditionFloor:'4'};
  const it = await view('it',ui,branch), en = await view('en',ui,branch);
  assert.match(it,/Consegna prima Q51/);
  assert.match(it,/Roccia del potere ×8/);
  assert.match(en,/Turn in Q51 first/);
  assert.match(en,/Power Rock ×8/);
  assert.match(en,/data-action="collection-pin" data-id="47" disabled/);
  assert.match(en,/data-action="expedition-quest" data-id="51"/);
  assert.match(en,/B4F/);
  assert.deepEqual(branch,prior);
  branch.quests[51] = 'done';
  assert.doesNotMatch(await view('it',ui,branch), /ex-warning/);
});

test('uncertainty stays visible and a later quest date is separate from early collection', async () => {
  const branch = {quests:{},playContext:{date:'12-22'}};
  const it = await view('it',{expeditionDungeon:'heaven',expeditionFloor:'7'},branch);
  assert.match(it,/Presenza incerta su questo piano/);
  const en = await view('en',{expeditionDungeon:'mandala'},branch);
  assert.match(en,/Can collect in advance/);
  assert.match(en,/Quest from 10 January/);
  assert.match(en,/Golden Chains ×3/);
  assert.match(en,/World 6/);
});
