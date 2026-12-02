const test = require('node:test');
const assert = require('node:assert/strict');
const guide = require('../content/data/guide_content.json');
const {endingTextReference} = require('./ending-text-reference.cjs');
const byId = Object.fromEntries(guide.map(section => [section.id, section]));

async function answers(id, language) {
  const {createClarityViews} = await import('../src/clarity-views.js');
  const {ENDING_CARDS} = await import('../src/content-map.js');
  const view = createClarityViews({
    byId, ui: {tab: 'scelte'}, state: {endings:{}}, windowMode: {}, profile: () => ({checks:{}}),
    e: String, rawEsc: String, i18n: {getLanguage: () => language}, hero: () => '', tabbar: () => '', btn: () => '',
  });
  return view.routeView(ENDING_CARDS.find(card => card.id === id));
}
const options = html => Array.from(html.matchAll(/<p class="answer-option"[^>]*>([^<]+)<\/p>/g), match => match[1]);

for (const language of ['it','en']) {
  test(`Accomplice retains the hospital, visit and all interview choices in ${language}`, async () => {
    const game = await endingTextReference(language);
    assert.deepEqual(options(await answers('complice', language)), [
      ...game.hospital, game.visit, ...game.interview,
    ]);
  });
  test(`Golden and True preserve the exact January decisions and March prompts in ${language}`, async () => {
    const golden = options(await answers('golden',language)), standard = options(await answers('true',language));
    const {accept,decline,march} = await endingTextReference(language);
    assert.ok(golden.includes(accept) && !golden.includes(decline));
    assert.ok(standard.includes(decline) && !standard.includes(accept));
    assert.deepEqual(golden.slice(-march.length), march);
    assert.deepEqual(standard.slice(-march.length), march);
  });
}
