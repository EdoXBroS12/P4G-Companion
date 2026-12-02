const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dictionary = import('../src/game-places.js');

test('each field label has a unique alias and paired local-game provenance', async () => {
  const {placePairs} = await dictionary;
  const aliases = new Set();
  const notes = fs.readFileSync(path.join(__dirname, '../content/sources/places-verification.md'), 'utf8');
  for (const [alias,it,en] of placePairs) {
    assert.ok(!aliases.has(alias), 'Duplicate alias '+alias);
    aliases.add(alias);
    assert.ok(![alias,it,en].some(s => !s || s.includes('�')), alias);
    assert.ok(notes.includes('| '+it+' | '+en+' | '), alias);
  }
});

test('the 5 December investigation distinguishes both streets and identifies every witness', async () => {
  const {placePairs} = await dictionary;
  const get = alias => placePairs.find(r => r[0] === alias)?.slice(1);
  assert.deepEqual(get('Shopping District North'), ['Area commerciale, zona nord', 'Shopping District North']);
  assert.deepEqual(get('Shopping District South'), ['Area commerciale, zona sud', 'Shopping District South']);
  const expected = new Map([
    ['Businessman', "Uomo d'affari"], ['Shopping Woman', 'Donna che fa shopping'],
    ['Loud Old Man', 'Vecchio esuberante'], ['Gas-masked Man', 'Uomo con maschera antigas'],
    ['Female Student', 'Studentessa'], ['Kind Man', 'Uomo gentile'],
    ['Elderly Person', 'Anziano'], ['Middle-aged Woman', 'Donna di mezza età'],
  ]);
  for (const [alias,it] of expected) assert.equal(get(alias)[0],it,alias);
  assert.deepEqual(get('Classroom Building 1F'), ['Edificio principale 1P', 'Classroom Building, 1F']);
  assert.deepEqual(get('Inaba Municipal Hospital'), ['Ospedale municipale di Inaba','Inaba Municipal Hospital']);
});

test('recognition uses the Italian game spelling for dungeons, stores and speakers', async () => {
  const {placePairs} = await dictionary;
  const labels = new Map(placePairs.map(([a,it,en]) => [a,[it,en]]));
  assert.deepEqual(labels.get('Void Quest'), ['M15510N3 Z3R0', 'Void Quest']);
  assert.deepEqual(labels.get('Hollow Forest'), ['Foresta Vacua', 'Hollow Forest']);
  assert.deepEqual(labels.get('Yukiko’s Castle'), labels.get("Yukiko's Castle"));
  assert.deepEqual(labels.get('Ms. Nakayama'), ['Prof. Nakayama', 'Mrs. Nakayama']);
  assert.deepEqual(labels.get('Konishi Liquors'), ['Konishi Alcolici', 'Konishi Liquor Store']);
});

test('both languages use verified field labels in authored guide text without partial matches', async () => {
  const {localizedTerm,localizeGuideText} = await import('../src/game-terms.js');
  const {placePairs} = await dictionary;
  for (const [alias,it,en] of placePairs) {
    for (const [lang,expected] of [['it',it],['en',en]]) {
      const first=localizedTerm('— '+alias+' —',lang);
      assert.equal(first,'— '+expected+' —',alias+' '+lang);
      assert.equal(localizedTerm(first,lang),first,alias+' repeats in '+lang);
    }
  }
  assert.equal(localizedTerm('Heaven’s Giant • Heaven’s Blade • Heaven','it'),
    'Gigante celeste • Lama celeste • Paradiso');
  assert.equal(localizeGuideText('Torna al Twisted Shopping District; Konishi Liquors.','it'),
    'Torna all’area commerciale nel Mondo della TV; Konishi Alcolici.');
  assert.equal(localizeGuideText('Classroom Building 3F','it'), 'terzo piano dell’Edificio principale');
});

test('Italian guide sentences use the right articles and identify the 5 December witnesses', async () => {
  const {localizeGuideText:format} = await import('../src/game-terms.js');
  const {investigation_dec5:investigation} = require('../content/data/endings_research.json');
  const lines=investigation.steps.map(s => format(s,'it'));
  assert.match(lines[0],/parla all’Uomo d'affari/);
  assert.match(lines[1],/Sempre nella zona nord.+al Vecchio esuberante e all’Uomo con maschera antigas/);
  assert.match(lines[2],/Sulla banchina del fiume Samegawa fai entrambe le domande all’Uomo gentile e all'Anziano/);
  assert.match(lines[3],/Crea il salvataggio B prima di completare questi colloqui/);
  for (const s of lines) assert.equal(format(s,'it'),s);
  assert.equal(format('Chie nello Shopping District North, Rise nel Classroom Building 1F.','it'),
    'Chie nell’Area commerciale, zona nord, Rise nell’Edificio principale 1P.');
});

test('game menus, quest titles, skill and Shadow names survive the full guide text formatter verbatim', async () => {
  const {localizeGuideText:format} = await import('../src/game-terms.js');
  const {termPairs,questTitles} = await import('../src/game-term-data.js');
  const {menuFiles} = await import('../src/game-dialogue-data.js');
  const {questAnswers} = await import('../src/quest-answer-data.js');
  const fields = [
    ...termPairs, ...questTitles.map(([it,en]) => [en,it]),
    ...Object.values(menuFiles).flat().map(row => row.slice(2)), ...Object.values(questAnswers).flat(),
  ];
  for (const [en,it] of fields) {
    assert.equal(format(en,'en'),en);
    assert.equal(format(it,'it'),it);
  }
});
