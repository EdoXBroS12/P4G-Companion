const test = require('node:test');
const assert = require('node:assert/strict');
const guide = require('../content/data/guide_content.json');
const research = require('../content/data/endings_research.json');
const byId = Object.fromEntries(guide.map(section => [section.id, section]));

async function answers(id) {
  const {createClarityViews} = await import('../src/clarity-views.js');
  const {ENDING_CARDS} = await import('../src/content-map.js');
  const view = createClarityViews({
    byId, ui: {tab: 'scelte'}, state: {endings:{}}, windowMode: {}, profile: () => ({checks:{}}),
    e: String, rawEsc: String, i18n: {getLanguage: () => 'en'}, hero: () => '', tabbar: () => '', btn: () => '',
  });
  return view.routeView(ENDING_CARDS.find(card => card.id === id));
}
const options = html => Array.from(html.matchAll(/<p class="answer-option"[^>]*>([^<]+)<\/p>/g), match => match[1]);

test('Accomplice retains the hospital reasoning, the meeting and every interrogation response in order', async () => {
  const selected = options(await answers('complice'));
  assert.deepEqual(selected, [
    ...research.hospital_dec3.choices.map(choice => choice.en),
    research.accomplice.meeting.en,
    ...research.accomplice.choices.map(choice => choice.en),
  ]);
});

test('January and March answers keep the Golden and True branches separate', async () => {
  const golden = options(await answers('golden')), standard = options(await answers('true'));
  const accept = "I don't care about danger. I'll go.", decline = "I'm not going if it's dangerous!";
  assert.ok(golden.includes(accept) && !golden.includes(decline));
  assert.ok(standard.includes(decline) && !standard.includes(accept));
  const finale = byId.true.blocks.filter(block => block.en).map(block => block.en);
  assert.deepEqual(golden.slice(-finale.length), finale);
  assert.deepEqual(standard.slice(-finale.length), finale);
});
