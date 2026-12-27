'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sync = import('../src/steam-sync.js');

function journal() {
  const manual = {
    name:'Manuale', quests:{6:'done', 8:'active'}, checks:{guide:true}, haul:{6:2},
    notes:{guide:'Ripassa da Junes'}, fusionLevels:{Izanagi:12},
    position:{routeId:'golden', stepId:'first'},
    overlayPlan:{schema:1,items:[{kind:'manual', text:'Compra le esche', done:false}]},
    playContext:{date:'05-20', route:'golden', ngPlus:true, adachiRank:1, marieRank:2,
      flags:{bookWitchDetectiveObtained:true, kanjiRescued:false}},
  };
  return {activeProfile:'manual', profiles:{manual}, endings:{bad1:true, bad2:true}};
}
function slot(changes = {}) {
  return {
    key:'a'.repeat(24), slot:5, account:1, modified:1000, seconds:3600, clears:1,
    date:'05-22', phase:3, level:25, adachiRank:2, marieRank:3, foxRank:2, margaretRank:4,
    inventory:{6:1}, quests:{1:'done', 5:'done', 6:'active'},
    flags:{kanjiRescued:true, riseRescued:false, voidQuestCompleted:false,
      naotoRescued:false, nanakoRescued:false, decemberDungeon:false},
    ...changes,
  };
}
const current = state => state.profiles[state.activeProfile];

test('first link creates a separate journal and copies compatible manual data without sharing it', async () => {
  const {steamBranch} = await sync;
  const state = journal(), before = structuredClone(state), save = slot();
  assert.equal(steamBranch(state, save), 'created');
  const b = current(state);
  assert.match(state.activeProfile, /^steam-/);
  assert.equal(b.name, 'Steam · 05');
  assert.equal(b.steam.following, true);
  assert.equal(b.steam.key, save.key);
  assert.equal(b.playContext.route, 'golden');
  assert.equal(b.playContext.ngPlus, true);
  assert.equal(b.playContext.date, '05-22');
  assert.equal(b.playContext.flags.bookWitchDetectiveObtained, true);
  assert.equal(b.playContext.flags.kanjiRescued, true);
  assert.deepEqual(b.quests, save.quests);
  for (const field of ['notes','checks','haul','overlayPlan','position','fusionLevels']) {
    assert.deepEqual(b[field], before.profiles.manual[field]);
    assert.notEqual(b[field], state.profiles.manual[field]);
  }
  b.overlayPlan.items[0].done = true;
  b.notes.guide = 'Altro';
  b.playContext.flags.bookWitchDetectiveObtained = false;
  b.quests[1] = 'active';
  b.steam.inventory[6] = 0;
  assert.deepEqual(state.profiles.manual, before.profiles.manual);
  assert.deepEqual(state.endings, before.endings);
  assert.deepEqual(save, slot());
});

test('applySnapshot refreshes only save-backed fields and separates the saved inventory from manual counts', async () => {
  const {applySnapshot} = await sync;
  const b = current(journal());
  applySnapshot(b, slot());
  b.playContext.flags.marieSearch = true;
  b.playContext.flags.threeNanakoVisitsCompleted = true;
  const before = structuredClone(b);
  const save = slot({date:'01-04', phase:5, modified:2000, seconds:40000, level:79,
    clears:2, adachiRank:9, marieRank:10, margaretRank:10, foxRank:8,
    flags:Object.fromEntries(Object.keys(slot().flags).map(k => [k,true])),
    inventory:{6:0, 67:2}, quests:{1:'done', 5:'done', 6:'done', 67:'active'}});
  applySnapshot(b, save);
  assert.equal(b.playContext.date, save.date);
  assert.equal(b.playContext.ngPlus, true);
  assert.equal(b.playContext.adachiRank, 9);
  assert.equal(b.playContext.marieRank, 10);
  for (const key of Object.keys(save.flags)) assert.equal(b.playContext.flags[key], true);
  assert.equal(b.playContext.flags.marieSearch, true);
  assert.equal(b.playContext.flags.threeNanakoVisitsCompleted, true);
  for (const field of ['name','notes','checks','haul','overlayPlan','position','fusionLevels'])
    assert.deepEqual(b[field], before[field]);
  for (const field of ['phase','level','foxRank','margaretRank','modified','seconds','clears','slot','key'])
    assert.equal(b.steam[field], save[field]);
  assert.deepEqual(b.quests, save.quests);
  assert.deepEqual(b.steam.inventory, save.inventory);
  save.flags.kanjiRescued = false;
  save.inventory[67] = 0;
  save.quests[67] = 'done';
  assert.equal(b.playContext.flags.kanjiRescued, true);
  assert.equal(b.steam.inventory[67], 2);
  assert.equal(b.quests[67], 'active');
});

test('a linked slot can be selected again from another branch and advances into January without duplicating', async () => {
  const {steamBranch, updateKind} = await sync;
  const state = journal();
  const dec = slot({date:'12-31', phase:5});
  steamBranch(state, dec);
  const id = state.activeProfile, b = current(state);
  assert.equal(updateKind(b, dec), 'same');
  assert.equal(updateKind(b, null), 'unavailable');
  assert.equal(updateKind(b, slot({key:'b'.repeat(24)})), 'unavailable');
  state.activeProfile = 'manual';
  assert.equal(steamBranch(state, dec), 'selected');
  assert.equal(state.activeProfile, id);
  state.activeProfile = 'manual';
  const jan = slot({date:'01-01', phase:1, modified:2000, seconds:3800,
    inventory:{6:0}, quests:{...dec.quests, 6:'done'}});
  assert.equal(updateKind(b, jan), 'newer');
  assert.equal(steamBranch(state, jan), 'selected');
  assert.equal(state.activeProfile, id);
  assert.equal(current(state).playContext.date, '01-01');
  assert.equal(current(state).quests[6], 'done');
  assert.equal(current(state).steam.inventory[6], 0);
  assert.equal(Object.keys(state.profiles).length, 2);
  assert.deepEqual(state.profiles.manual, journal().profiles.manual);
});

test('regressions never switch or overwrite the journal, even if a different branch is active', async () => {
  const {steamBranch, updateKind} = await sync;
  const state = journal(), save = slot();
  steamBranch(state, save);
  const linked = current(state);
  state.activeProfile = 'manual';
  const before = structuredClone(state);
  for (const changes of [
    {modified:999}, {clears:0}, {clears:2}, {seconds:3599}, {date:'05-21'},
    {quests:{...save.quests, 1:'active'}}, {quests:{5:'done',6:'active'}},
    {quests:{1:'done',5:'done'}}, {flags:{...save.flags, kanjiRescued:false}},
  ]) {
    const back = slot({modified:2000, ...changes});
    assert.equal(updateKind(linked, back), 'older', JSON.stringify(changes));
    assert.equal(steamBranch(state, back), 'older');
    assert.deepEqual(state, before);
  }
});

test('a later timestamp cannot hide a rank decrease, level loss or earlier phase on the same day', async () => {
  const {applySnapshot, updateKind} = await sync;
  const b = current(journal()), save = slot();
  applySnapshot(b, save);
  for (const field of ['adachiRank','marieRank','foxRank','margaretRank','level','phase']) {
    const changed = {modified:2000, seconds:4000};
    assert.equal(updateKind(b, slot({...changed, [field]:save[field]-1})), 'older', field);
    assert.equal(updateKind(b, slot({...changed, [field]:save[field]+1})), 'newer', field);
  }
  assert.equal(updateKind(b, slot({modified:2000, date:'05-23', phase:1})), 'newer');
});

test('each completed dungeon milestone separately protects against a rollback', async () => {
  const {applySnapshot, updateKind} = await sync;
  const b = current(journal());
  for (const key of Object.keys(slot().flags)) {
    const flags = {...slot().flags, [key]:true};
    applySnapshot(b, slot({flags}));
    const restored = slot({modified:2000, flags:{...flags, [key]:false}});
    assert.equal(updateKind(b, restored), 'older', key);
  }
});

test('a confirmed rollback follows a new branch and leaves the previous record frozen', async () => {
  const {steamBranch, updateKind} = await sync;
  const state = journal();
  steamBranch(state, slot());
  const previous = current(state);
  previous.notes.guide = 'Prima del rientro';
  previous.playContext.flags.hollowForest = true;
  previous.playContext.flags.marieSearch = true;
  const frozen = structuredClone(previous);
  frozen.steam.following = false;
  const back = slot({modified:2000, date:'05-18', quests:{1:'active'}, seconds:1000,
    inventory:{6:0}, flags:{...slot().flags, kanjiRescued:false}});
  assert.equal(steamBranch(state, back), 'older');
  assert.equal(steamBranch(state, back, true), 'created');
  const fresh = current(state);
  assert.equal(fresh.name, 'Steam · 05 (2)');
  assert.equal(fresh.steam.following, true);
  assert.equal(updateKind(previous, back), 'paused');
  assert.equal(updateKind(fresh, back), 'same');
  assert.equal(fresh.playContext.date, '05-18');
  assert.equal(fresh.playContext.flags.kanjiRescued, false);
  assert.equal(fresh.playContext.flags.hollowForest, null);
  assert.equal(fresh.playContext.flags.marieSearch, null);
  assert.equal(fresh.playContext.flags.bookWitchDetectiveObtained, null);
  assert.deepEqual(fresh.quests, {1:'active'});
  assert.deepEqual(fresh.haul, {});
  assert.deepEqual(fresh.checks, {});
  assert.deepEqual(fresh.overlayPlan.items, []);
  assert.equal(fresh.position, undefined);
  assert.deepEqual(fresh.notes, frozen.notes);
  fresh.notes.guide = 'Ripartenza';
  assert.deepEqual(previous, frozen);
  assert.equal(Object.values(state.profiles).filter(p => p.steam?.following).length, 1);
});

test('switching account with the same slot number isolates followers, inventory and flags', async () => {
  const {steamBranch} = await sync;
  const state = journal(), first = slot();
  steamBranch(state, first);
  const a = current(state), before = structuredClone(a);
  const second = slot({key:'b'.repeat(24), account:2, inventory:{6:0},
    flags:{...first.flags, kanjiRescued:false}, quests:{}});
  assert.equal(steamBranch(state, second), 'created');
  const b = current(state);
  assert.notEqual(b.name, a.name);
  assert.equal(b.playContext.flags.kanjiRescued, false);
  assert.equal(b.playContext.flags.bookWitchDetectiveObtained, null);
  assert.deepEqual(b.haul, {});
  assert.deepEqual(b.quests, {});
  assert.equal(b.steam.inventory[6], 0);
  assert.deepEqual(a, before);
  assert.equal(steamBranch(state, first), 'selected');
  assert.equal(current(state), a);
  assert.equal(b.steam.following, true);
});

test('an earlier date or incompatible clear status discards stale checklist progress but preserves notes', async () => {
  const {steamBranch} = await sync;
  for (const save of [slot({date:'05-19'}),slot({clears:0})]) {
    const state = journal(), before = structuredClone(current(state));
    steamBranch(state, save);
    const b = current(state);
    assert.deepEqual(b.notes, before.notes);
    assert.deepEqual(b.checks, {});
    assert.deepEqual(b.haul, {});
    assert.deepEqual(b.overlayPlan.items, []);
    assert.equal(b.playContext.flags.bookWitchDetectiveObtained, null);
    assert.equal(b.playContext.ngPlus, save.clears > 0);
    assert.deepEqual(state.profiles.manual, before);
  }
});

test('pausing is idempotent and following again cannot overwrite intervening manual edits', async () => {
  const {steamBranch, suspendSteam, updateKind} = await sync;
  const state = journal();
  assert.equal(suspendSteam(current(state)), false);
  steamBranch(state, slot());
  const b = current(state);
  assert.equal(suspendSteam(b), true);
  assert.equal(suspendSteam(b), false);
  b.quests[6] = 'done';
  b.playContext.date = '06-05';
  const paused = structuredClone(b);
  const later = slot({modified:2000, date:'05-24'});
  assert.equal(updateKind(b, later), 'paused');
  assert.equal(steamBranch(state, later), 'created');
  assert.deepEqual(b, paused);
  assert.equal(current(state).playContext.date, '05-24');
  assert.equal(current(state).quests[6], 'active');
});

test('manual changes to date, ranks, NG+ or any dungeon flag differ from route and book choices', async () => {
  const {contextChanged} = await sync;
  const before = current(journal()).playContext;
  for (const patch of [{date:null}, {adachiRank:2}, {marieRank:4}, {ngPlus:false}]) {
    assert.equal(contextChanged(before, {...before,...patch}), true);
  }
  for (const key of Object.keys(slot().flags)) {
    const checked = {...before, flags:{...before.flags, [key]:true}};
    const unchecked = {...before, flags:{...before.flags, [key]:false}};
    assert.equal(contextChanged(checked, unchecked), true, key);
    assert.equal(contextChanged(unchecked, checked), true, key);
  }
  assert.equal(contextChanged(before, structuredClone(before)), false);
  assert.equal(contextChanged(before, {...before, route:'true'}), false);
  assert.equal(contextChanged(before, {...before, flags:{...before.flags, bookWitchDetectiveObtained:false}}), false);
});
