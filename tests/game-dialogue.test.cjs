const test = require('node:test');
const assert = require('node:assert/strict');
const guide = require('../content/data/guide_content.json');
const api = import('../src/game-dialogue.js');

test('every dedicated choice in the ending and Social Link guide resolves in both languages', async () => {
  const {getGameChoice} = await api;
  const {menuFiles} = await import('../src/game-dialogue-data.js');
  const verified = Object.values(menuFiles).flat();
  for (const section of guide) {
    for (const block of section.blocks.filter(row => row.en)) {
      for (const language of ['it','en']) assert.ok(getGameChoice(block.en, language), section.id + ': ' + block.en);
      const position = /opzione (\d+)/i.exec(block.label)?.[1];
      if (position) {
        assert.ok(verified.some(row => row[1] === Number(position) && row[2] === getGameChoice(block.en, 'en')),
          section.id + ': ' + block.label + ' / ' + block.en);
      }
    }
  }
  assert.equal(getGameChoice("We're missing something.", 'it'), '"Qualcosa non torna."');
  assert.equal(getGameChoice("We're missing something...", 'it'), '"Ci sfugge qualcosa..."');
  assert.equal(getGameChoice('I want to talk to you', 'en'), '"I want to talk to you."');
  assert.equal(getGameChoice('Set fire to the letter', 'it'), 'Dai fuoco alla lettera');
  assert.equal(getGameChoice('No', 'it'), 'No');
  assert.equal(getGameChoice('No.', 'it'), '"No."');
  assert.equal(getGameChoice("Because you're my friend.", 'it'), '"Perché sei mia amica."');
  assert.equal(getGameChoice('unverified', 'it'), null);
});

test('guide prose preserves menu punctuation and removes old parallel glosses', async () => {
  const {localizeGameChoices} = await api;
  assert.equal(localizeGameChoices('Don’t tell friends, protect Adachi → Protect Adachi.', 'it'),
    'Non dire niente e proteggi Adachi → Proteggi Adachi.');
  assert.equal(localizeGameChoices('Go see him alone (Vai a incontrarlo da solo).', 'it'), "Vai all'incontro da solo.");
  assert.equal(localizeGameChoices('prova There is something…', 'it'), "prova Sì, qualcosa c'è...");
  assert.equal(localizeGameChoices("Scegli I'm allergic to math.", 'it'), 'Scegli Sono allergico ai numeri.');
  assert.equal(localizeGameChoices('Yesterday, Nobody and November', 'it'), 'Yesterday, Nobody and November');
  assert.equal(localizeGameChoices('Yes (Sì) / Confermato (Sì)', 'it'), 'Sì / Confermato (Sì)');
});
