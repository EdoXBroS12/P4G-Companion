const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = {
  guide: require('../content/data/guide_content.json'),
  margaret: require('../content/Margaret_Fusioni/data/guide_content.json'),
  fusion: require('../content/Margaret_Fusioni/data/fusion_data.json'),
  quests: require('../content/data/quests.json'),
};
const extras = {calendar:require('../content/data/calendar_advice.json')};
const search = (async () => {
  const {createI18n} = await import('../src/i18n.js');
  const {buildGuideIndex, findGuideMatches, guideSearchResults} = await import('../src/guide-search.js');
  const i18n = createI18n();
  const localePath = path.join(__dirname, '../src/locales');
  i18n.setDictionary(Object.assign({}, ...fs.readdirSync(localePath)
    .filter(name => name.endsWith('.en.json')).map(name => require(path.join(localePath, name)))));
  const index = buildGuideIndex({D, extras, i18n});
  const find = text => findGuideMatches(index, text);
  return {find, html:(q, language, states = {}) => guideSearchResults(find(q), language, states)};
})();

test('an explicit quest number resolves just its own journal record, including legacy spellings', async () => {
  const {find, html} = await search;
  for (const q of D.quests.quests) {
    for (const key of ['Q' + q.id, 'Quest #' + String(q.id).padStart(2, '0')]) {
      assert.deepEqual(find(key).map(hit => hit.row.id), [q.id]);
    }
  }
  assert.deepEqual(find('Q70'), []);
  assert.match(html('q04', 'it'), /data-section="quest_04"/);
  assert.match(html('q04', 'it', {4:'done'}), /Completata/);
  assert.doesNotMatch(html('q04', 'it'), /Completata/);
  assert.match(html('q04', 'en', {4:'active'}), /In progress/);
});

test('cross-language item, enemy, quiz answer and Margaret queries lead to matching screens', async () => {
  const {find, html} = await search;
  for (const [needle, id] of [
    ['Cavaliere vendicatore',4], ['Avenger Knight',4], ['Statua di angelo',4], ['Angel Statue',4],
    ['Catene d’oro',63], ['Golden Chains',63], ['Francia',64], ['Uruguay',64], ['Pizza.',55],
    ['Concentrazione','rango_10'], ['Mind Charge','rango_10'], ['Tetrakarn','rango_09'],
  ]) assert.equal(find(needle)[0]?.row.id, id, needle);
  assert.match(html('Avenger Knight', 'it'), /Cavaliere vendicatore/);
  assert.match(html('Concentrazione', 'en'), /data-section="margaret::rango_10"/);
  assert.match(html('Mind Charge', 'it'), /Trombettiere/);
});

test('dialogue search distinguishes the two hospital choices by punctuation and links to the right step', async () => {
  const {find, html} = await search;
  for (const q of ['«Qualcosa non torna.»', 'Qualcosa non torna.', 'We’re missing something.']) {
    assert.deepEqual(find(q).map(hit => hit.row.id), ['03_dicembre']);
    assert.match(html(q, 'it'), /data-search-block="4"/);
  }
  assert.match(html("We're missing something...", 'it'), /Ci sfugge qualcosa\.\.\./);
  assert.match(html("We’re missing something…", 'en'), /data-search-block="7"/);
  assert.deepEqual(find('   '), []);
});

test('date lookup separates quest availability and advisory turn-ins, with events in both languages', async () => {
  const {find, html} = await search;
  const ids = query => find(query).map(hit => hit.row.id);
  assert.deepEqual(ids('03/12'), ids('December 3'));
  assert.deepEqual(ids('03/12'), ids('3 dicembre'));
  assert.ok(ids('3/12').includes('december-three-save'));
  assert.ok(ids('20 marzo').includes('march-final-investigation'));
  assert.deepEqual(ids('31/02'), []);
  assert.deepEqual(find('25/07').filter(h => h.row.kind === 'quest').map(h => [h.row.id, h.category]),
    [[5, 'recommended'], [38, 'availability']]);
  assert.match(html('25/07', 'it'), /Data consigliata · 25 luglio/);
  assert.match(html('25/07', 'en'), /Available from · 25 July/);
});

test('all lunch dishes, answers, and dates lead to the bilingual calendar detail', async () => {
  const {find, html} = await search;
  const lunches = extras.calendar.filter(row => row.category === 'lunch');
  assert.ok(lunches.length > 0);
  for (const row of lunches) {
    for (const key of ['answer_en','answer_it','dish_it','dish_en','result_en','result_it']) {
      assert.ok(find(row[key]).some(hit => hit.row.id === row.id), row.id + ' ' + key);
    }
    const date = row.eventDate.split('-').reverse().join('/');
    assert.ok(find(date).some(hit => hit.row.id === row.id), date);
  }
  assert.match(html('Ginger pork','it'), /data-action="calendar-detail" data-id="lunch-04-25"/);
  assert.match(html('Maiale allo zenzero','en'), /Score it with a knife/);
});
