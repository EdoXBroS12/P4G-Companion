const test=require('node:test');
const assert=require('node:assert/strict');
const catalogue=require('../content/data/quests.json');
const calendar=require('../content/data/calendar_advice.json');
const moduleReady=import('../src/steam-today.js');

async function view(lang,context,states) {
  const {steamToday}=await moduleReady;
  const {createI18n}=await import('../src/i18n.js');
  const {localizeGuideText}=await import('../src/game-terms.js');
  const dictionary=createI18n();
  dictionary.setDictionary(require('../src/locales/quests.en.json'));
  const i18n={getLanguage:()=>lang,t:value=>localizeGuideText(dictionary.tFor(value,lang),lang)};
  return steamToday({D:{quests:catalogue},extras:{calendar},i18n,rawEsc:String},context,states);
}

test('date preview distinguishes the first suggested hand-in, story deadline and next openings',async()=>{
  const {steamPriorities}=await moduleReady;
  const state={date:'05-22',route:'any'};
  const model=steamPriorities(catalogue.quests,calendar,state);
  assert.equal(model.target.id,5);
  assert.equal(model.target.date,'07-25');
  assert.equal(model.deadline.id,'kanji-rescue');
  assert.deepEqual(model.next.map(q=>q.id),[18]);
  assert.ok(model.agenda.some(q=>q.id==='book-witch-detective'));
  assert.ok(model.prerequisites.some(q=>q.id===8 && q.missing.includes(7)));
  const html=await view('it',state);
  assert.match(html,/Consegna consigliata entro il <strong>25 luglio/);
  assert.match(html,/Scadenza · 4 giugno/);
  assert.match(html,/data-action="steam-quest" data-id="5"/);
  assert.equal(await view('it',{date:'02-31'}),'');
});

test('a completed first target gives way to the active quest, translated drop, return trip and next planning target',async()=>{
  const context={date:'05-22',route:'any',flags:{kanjiRescued:true}};
  const states={5:'done',6:'active',7:'done',16:'done'};
  const before=structuredClone({context,states});
  const it=await view('it',context,states);
  assert.doesNotMatch(it,/Q05|kanji-rescue/);
  assert.match(it,/Q06.*Filo litz ×1.*Bilancia del calore.*Castello di Yukiko.*6–7F.*Edificio laboratori/s);
  assert.match(it,/Q30.*9 giugno.*16 novembre/s);
  const en=await view('en',context,states);
  assert.match(en,/Q06.*Ritz Wire ×1.*Heat Balance.*Yukiko's Castle.*6–7F.*Practice Building/s);
  assert.doesNotMatch(en,/Q05|kanji-rescue/);
  assert.match(en,/Q30.*9 June.*16 November/s);
  assert.equal((en.match(/data-action="steam-quest" data-id="6"/g)||[]).length,1);
  assert.deepEqual({context,states},before);
});

test('rank filters, twins, uncertain prerequisites and end of free time respect the selected branch',async()=>{
  const {steamPriorities}=await moduleReady;
  const states={30:'done',35:'done',36:'done',43:'active',52:'active'};
  const context={date:'10-31',route:'complice',adachiRank:6};
  const info=steamPriorities(catalogue.quests,calendar,context,states);
  assert.equal(info.deadline,undefined);
  assert.equal(info.target.id,43);
  assert.deepEqual(info.prerequisites.find(q=>q.id===53).missing,[43,52]);
  assert.deepEqual(info.active.map(q=>q.id),[52]);
  assert.deepEqual(info.past.map(q=>q.id),[5]);
  assert.match(await view('en',{...context,adachiRank:5},states),/adachi-rank-six/);
  const later=steamPriorities(catalogue.quests,calendar,{date:'01-24',route:'golden'},{49:'done'});
  assert.ok(later.prerequisites.some(q=>q.id===69));
  const html=await view('en',{date:'03-20',route:'golden'},states);
  assert.match(html,/Regular free time has ended/);
  assert.match(html,/march-final-investigation/);
  assert.doesNotMatch(html,/data-action="steam-quest"/);
});
