const test = require('node:test');
const assert = require('node:assert/strict');
const catalogue = require('../content/data/quests.json').quests;
const dictionary = require('../src/locales/quests.en.json');

test('all 69 journal titles resolve from either original guide spelling', async () => {
  const {gameQuestTitle, localizedTerm} = await import('../src/game-terms.js');
  for (const q of catalogue) {
    const key = 'Q' + String(q.id).padStart(2, '0') + ' · ';
    for (const language of ['it', 'en']) {
      const expected = gameQuestTitle(q.id, language);
      assert.ok(expected);
      assert.equal(localizedTerm(q.name_en, language), expected);
      assert.equal(localizedTerm(key + q.name_it, language), key + expected);
    }
  }
  assert.equal(gameQuestTitle(4, 'it'), 'Ottieni una Statua di angelo');
  assert.equal(gameQuestTitle(41, 'en'), 'What Was That in the Movie?');
  assert.equal(localizedTerm('Trumpeter · Mind Charge', 'it'), 'Trombettiere · Concentrazione');
});

test('all quiz answers survive full guide translation, a second render and highlighting', async () => {
  const {questAnswers} = await import('../src/quest-answer-data.js');
  const {highlightQuestAnswers} = await import('../src/quest-answers.js');
  const {localizeGuideText} = await import('../src/game-terms.js');
  const {createI18n} = await import('../src/i18n.js');
  const i18n = createI18n(localizeGuideText);
  i18n.setDictionary(dictionary);
  for (const [id, rows] of Object.entries(questAnswers)) {
    const objective = catalogue.find(q => q.id === Number(id)).objective;
    for (const language of ['it', 'en']) {
      const translated = localizeGuideText(i18n.tFor(objective, language), language);
      assert.equal(localizeGuideText(translated, language), translated, id + ' ' + language);
      const html = highlightQuestAnswers(translated, id, language, String);
      const labels = Array.from(html.matchAll(/<strong[^>]*>([^<]*)<\/strong>/g), m => m[1]);
      assert.deepEqual(labels, rows.map(row => row[language === 'it' ? 1 : 0]), id + ' ' + language);
    }
  }
  assert.deepEqual(questAnswers[64], [['Uruguay', 'Francia', 2]]);
  assert.deepEqual(questAnswers[55].at(-1), ['"Need."', '"Pizza."', 2]);
});
