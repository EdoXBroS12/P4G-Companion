const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const ROOT = path.resolve(__dirname, '..');
const sourceFile = path.join(ROOT, 'content/data/quests.json');
const guideFile = path.join(ROOT, 'content/data/guide_content.json');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const catalogue = read(sourceFile), sections = read(guideFile);
const dictionary = read(path.join(ROOT, 'src/locales/quests.en.json'));
const apiPromise = import(pathToFileURL(path.join(ROOT, 'src/collection-model.js')).href);
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const originalHashes = [digest(sourceFile), digest(guideFile)];
const freeze = value => { if (value && typeof value === 'object') { Object.freeze(value); Object.values(value).forEach(freeze); } return value; };
freeze(catalogue); freeze(sections);
const t = s => ({ 'Accetta prima la quest': 'Accept the quest first', 'Dettagli nella scheda': 'Details in the guide', ...dictionary }[s] || s);

test('quest links retain both prerequisites, reverse links, and source uncertainty', async () => {
  const { questLinks } = await apiPromise;
  const links = id => questLinks(catalogue.quests, id);
  assert.deepEqual(links(53).before.map(link => link.quest.id), [43, 52]);
  assert.ok(links(43).after.some(link => link.quest.id === 53));
  assert.ok(links(52).after.some(link => link.quest.id === 53));
  assert.deepEqual(links(13).before.map(link => link.quest.id), [12, 20]);
  assert.match(links(69).before[0].note, /prudenza/);
  assert.equal(links(69).before[0].note, catalogue.quests[68].prerequisites[0]);
});

test('all 69 normalized rows preserve canonical fields and never infer accepted quests from completion or date', async () => {
  const api = await apiPromise, states = freeze({ 4: 'active', 5: 'done', 6: 'invalid' });
  const rows = api.normalizeCollection(catalogue, { states, sections, t });
  assert.equal(rows.length, 69);
  for (let i = 0; i < rows.length; i++) {
    for (const [key, value] of Object.entries(catalogue.quests[i])) assert.deepEqual(rows[i][key], value, `Q${i + 1}.${key}`);
    assert.equal(rows[i].status, i === 3 ? 'active' : i === 4 ? 'done' : 'todo');
  }
  rows[3].notes.push('Local display mutation');
  assert.equal(catalogue.quests[3].notes.includes('Local display mutation'), false);
  assert.deepEqual([digest(sourceFile), digest(guideFile)], originalHashes);
});

test('dungeon groups cover each quest once and retain non-dungeon and unspecified TV collection separately', async () => {
  const api = await apiPromise, rows = api.normalizeCollection(catalogue);
  const groups = api.groupByDungeon(rows);
  assert.equal(groups.length, 10);
  assert.equal(groups.at(-1).key, api.NO_DUNGEON_KEY);
  assert.equal(groups.at(-1).count, 33);
  assert.deepEqual(groups.flatMap(g => g.rows.map(q => q.id)).sort((a, b) => a - b), Array.from({ length: 69 }, (_, i) => i + 1));
  assert.deepEqual(groups.find(g => g.label === 'Steamy Bathhouse').rows.map(q => q.id), [23, 24, 26, 28, 29, 34]);
  const unspecified = groups.find(g => g.rows.some(q => q.id === 67));
  assert.deepEqual(unspecified.rows.map(q => q.id), [67]);
  assert.equal(unspecified.rows[0].floors, null);
  assert.equal(rows.filter(q => q.collectionKind === 'shadow').length, 34);
  assert.deepEqual(rows.filter(q => q.collectionKind === 'exploration').map(q => q.id), [3, 37]);
});

test('search matches exact quest numbers, original names, translated objectives and notes, with accents/apostrophes normalized', async () => {
  const api = await apiPromise, rows = api.normalizeCollection(catalogue, { t, sections });
  for (const query of ['4', '04', 'q4', 'Q04', 'q 04']) assert.deepEqual(api.searchCollection(rows, query).map(q => q.id), [4]);
  assert.deepEqual(api.searchCollection(rows, 'Golden Chains').map(q => q.id), [63]);
  assert.ok(api.searchCollection(rows, "YUKIKO'S CASTLE").some(q => q.id === 4));
  assert.equal(api.normalizeSearch('  ÉMA • Yukiko’s  '), "ema yukiko s");
  const translated = api.normalizeCollection([{ ...catalogue.quests[3], objective: 'testo obiettivo', notes: ['nota verificata'] }], { t: value => ({ 'testo obiettivo': 'verified special instruction', 'nota verificata': 'distinct translated caution' }[value] || value) });
  assert.deepEqual(api.searchCollection(translated, 'special instruction').map(q => q.id), [4]);
  assert.deepEqual(api.searchCollection(translated, 'translated caution').map(q => q.id), [4]);
  assert.equal(api.searchCollection(rows, 'https rpgsite').length, 0, 'URLs are not quest gameplay search fields');
  assert.equal(api.searchCollection(rows, 'not a material xyz').length, 0);
});

test('active, todo and pending reflect only the selected branch and retain the other branch unchanged', async () => {
  const api = await apiPromise;
  const common = api.normalizeCollection(catalogue, { states: { 4: 'active', 5: 'done' } });
  const golden = api.normalizeCollection(catalogue, { states: { 4: 'done', 5: 'active' } });
  assert.deepEqual(api.filterByStatus(common, 'active').map(q => q.id), [4]);
  assert.deepEqual(api.filterByStatus(golden, 'active').map(q => q.id), [5]);
  assert.equal(api.filterByStatus(common, 'todo').length, 67);
  assert.equal(api.filterByStatus(common, 'pending').length, 68);
  assert.throws(() => api.filterByStatus(common, 'accepted'), /status/);
});

test('acceptance advice is evidence-based and ordinary advance materials do not inherit a false requirement', async () => {
  const api = await apiPromise, rows = api.normalizeCollection(catalogue);
  const byId = id => rows.find(q => q.id === id);
  assert.equal(byId(4).acceptanceAdvice, true);
  assert.match(byId(4).acceptanceEvidence[0], /in genere/);
  assert.equal(byId(33).acceptanceAdvice, false);
  assert.equal(byId(62).acceptanceAdvice, false);
  assert.equal(byId(62).allowsAdvanceCollection, true);
  assert.equal(byId(63).allowsAdvanceCollection, true);
  assert.equal(byId(66).allowsAdvanceCollection, true);
  assert.equal(byId(67).allowsAdvanceCollection, true);
  assert.equal(byId(4).allowsAdvanceCollection, false);
});

test('date filtering uses the planner callback and never hides a request because of a conservative deadline', async () => {
  const api = await apiPromise, rows = api.normalizeCollection(catalogue);
  const selected = rows.filter(q => [4, 5, 7, 62].includes(q.id));
  const seen = [];
  const available = (q, date) => { seen.push([q.id, date]); return q.id === 7 ? null : q.id !== 62; };
  assert.deepEqual(api.filterByDate(selected, '22/05', available).map(q => q.id), [4, 5, 7]);
  assert.equal(seen.length, selected.length);
  assert.ok(seen.every(([, date]) => date === '22/05'));
  assert.deepEqual(api.filterByDate(selected, '22/05', available, { includeUnknown: false }).map(q => q.id), [4, 5]);
  assert.deepEqual(api.filterByDate(selected, '22/05', available, { includeAdvance: true }).map(q => q.id), [4, 5, 7, 62]);
  assert.deepEqual(api.filterByDate(selected, '31/01', () => true).map(q => q.id), [4, 5, 7, 62], 'Do not interpret Q5 deadline as irreversible expiry');
  assert.deepEqual(api.filterByDate(selected, null), selected);
  assert.throws(() => api.filterByDate(selected, '22/05'), /callback/);
});

test('exchange chains, quantities, conflict warnings and preparation support remain verbatim', async () => {
  const api = await apiPromise, rows = api.normalizeCollection(catalogue, { sections });
  const byId = id => rows.find(q => q.id === id);
  assert.equal(byId(34).item, 'Thick Hide ×5 → Hard Boots');
  assert.equal(byId(66).item, 'Bloody Hide ×8 → Vidar’s Boots → Animal Slippers');
  assert.match(byId(47).notes[0], /CONFLITTO CON Q51/);
  assert.match(byId(51).notes[1], /Power Rock per Q47/);
  assert.deepEqual(byId(47).supportNotes, [{ sectionId: 'material_reserve', label: 'Power Rock ×8', text: 'Q47 • Invincible Mini. Raccogliere prima di accettare Q51, oppure dopo averla consegnata.' }]);
  assert.equal(byId(4).supportNotes.length, 0);
});

test('overlay goals stay within 140 UTF-16 characters, preserve complete material chains and link back to the exact quest', async () => {
  const api = await apiPromise;
  for (const translate of [undefined, t]) {
    const rows = api.normalizeCollection(catalogue, { t: translate });
    for (const q of rows) {
      const goal = api.makeCollectionGoal(q, translate);
      assert.equal(goal.kind, 'quest'); assert.equal(goal.ref, String(q.id));
      assert.ok(goal.text.length <= 140 && goal.text.length > 0, `Q${q.id}: ${goal.text}`);
      assert.ok(goal.text.isWellFormed());
      assert.ok(goal.text.startsWith('Q' + String(q.id).padStart(2, '0')));
    }
  }
  const rows = api.normalizeCollection(catalogue);
  const q4 = rows.find(q => q.id === 4);
  assert.match(api.makeCollectionGoal(q4).text, /Accetta prima la quest/);
  assert.doesNotMatch(api.makeCollectionGoal({ ...q4, status: 'active' }).text, /Accetta prima/);
  const q67 = rows.find(q => q.id === 67);
  const longGoal = api.makeCollectionGoal(q67).text;
  assert.ok(longGoal.includes(q67.item), 'Keep both materials, quantities and the final exchange together');
  assert.match(longGoal, /Dettagli nella scheda/);
  const synthetic = { ...q4, item: '😀'.repeat(100), enemy: null, dungeon: null, floors: null };
  assert.equal(api.makeCollectionGoal(synthetic).text, 'Q04 · Accetta prima la quest · Dettagli nella scheda');
  assert.equal(api.makeCollectionGoal({ id: 70 }), null);
  assert.deepEqual([digest(sourceFile), digest(guideFile)], originalHashes);
});
