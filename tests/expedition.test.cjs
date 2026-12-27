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

async function preview(ui,branch) {
  const {normalizeCollection} = await collection;
  const {expeditionModel,tripRows} = await explorer;
  const rows = normalizeCollection(catalogue,{states:branch.quests});
  return tripRows(expeditionModel(rows,ui),branch);
}

test('a run follows suggested stops, excludes completed requests and only preselects unpinned active targets', async () => {
  const branch = {quests:{4:'active',5:'done',6:'active',31:'active',37:'active'},
    overlayPlan:{items:[{kind:'quest',ref:'6'}]},haul:{31:6},playContext:{date:'06-14'}};
  const snapshot = structuredClone(branch);
  const ui = {expeditionDungeon:'castle',expeditionStatus:'all'};
  const rows = await preview(ui,branch);
  assert.deepEqual(rows.map(t=>[t.stop,t.q.id]),[[3,37],[4,17],[5,16],[5,31],[6,6],[7,4]]);
  assert.deepEqual(rows.filter(t=>t.checked).map(t=>t.q.id),[4]);
  assert.equal(rows.find(t=>t.q.id===6).disabled,true);
  assert.equal(rows.find(t=>t.q.id===37).later,true);
  const it = await view('it',ui,branch);
  assert.match(it,/Raccolti 6\/6/);
  assert.match(it,/Prima accetta la quest/);
  assert.match(it,/Prepara il giro/);
  assert.doesNotMatch(it,/name="trip-quest" value="5"/);
  assert.deepEqual(snapshot,branch);
});

test('trip preview honours floor and status filters, coal conflict and disputed spawns', async () => {
  const ui = {expeditionDungeon:'lab',expeditionFloor:4};
  const branch = {quests:{47:'active',51:'active'}};
  const rows = await preview(ui,branch);
  assert.deepEqual(rows.map(t=>t.q.id),[46,47,51]);
  assert.deepEqual(rows.filter(t=>t.checked).map(t=>t.q.id),[51]);
  assert.equal(rows.find(t=>t.q.id===47).disabled,true);
  const en = await view('en',ui,branch);
  assert.match(en,/name="trip-quest" value="47" disabled/);
  assert.match(en,/name="trip-quest" value="51" checked/);
  assert.match(en,/Plan a run/);
  assert.doesNotMatch(await view('en',{...ui,expeditionStatus:'done'},branch),/class="ex-trip"/);
  const [disputed] = await preview({expeditionDungeon:'heaven',expeditionFloor:7,expeditionStatus:'active'},{quests:{57:'active'}});
  assert.equal(disputed.checked,false);
  assert.equal(disputed.uncertain,true);
});

test('live trip selection clears the incompatible goal, enforces capacity and preserves floor order', async () => {
  const {selectedTrip,refreshTrip} = await explorer;
  const count = {}, limit = {}, action = {};
  const fields = [48,46,47,51].map(id=>({value:String(id),checked:false,closest:()=>panel}));
  const panel = {
    dataset:{free:'2'},
    querySelectorAll:() => fields.filter(n=>n.checked && !n.disabled),
    querySelector:selector => ({
      '[data-trip-count]':count, '[data-trip-limit]':limit, '[data-action="trip-add"]':action,
      'input[value="47"]':fields[2], 'input[value="51"]':fields[3],
    })[selector],
  };
  const toggle = i => {fields[i].checked=!fields[i].checked;refreshTrip(fields[i]);};
  toggle(2); toggle(0); toggle(3);
  assert.deepEqual(selectedTrip(panel),[48,51]);
  assert.equal(action.disabled,false);
  assert.equal(count.textContent,'2');
  toggle(1);
  assert.equal(action.disabled,true);
  assert.equal(limit.hidden,false);
  toggle(2); toggle(0);
  assert.equal(limit.hidden,true);
  assert.deepEqual(selectedTrip(panel),[46,47]);
  toggle(1); toggle(2);
  assert.equal(action.disabled,true);
});
