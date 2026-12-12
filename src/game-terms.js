import {questTitles, termPairs} from './game-term-data.js';
import {placePairs} from './game-places.js';
import {localizeGameChoices} from './game-dialogue.js';
import {localizeQuestInstructions} from './quest-answers.js';

const byTitle = new Map();
for (const row of questTitles) {
  for (const name of row) byTitle.set(name, row);
}

// These descriptive directions identify the destination when the guide uses
// an unofficial alias. They are editorial prose, separate from game labels.
const terms = new Map([
  ...termPairs,
  ['Fashionable Dishes','Piatti alla moda'],
  ['Twisted Shopping District','area commerciale nel Mondo della TV'],
  ['Junes Department Store','Junes'],
  ['Classroom Building 3F','terzo piano dell’Edificio principale'],
]);
const correctedEnglish = new Map();
for (const [alias,it,en] of placePairs) {
  terms.set(alias,it);
  if (alias !== en) correctedEnglish.set(alias,en);
}
for (const [it,en,,alias] of questTitles) {
  terms.set(en,it);
  terms.set(alias,it);
  if (en !== alias) correctedEnglish.set(alias,en);
}

// Match complete official names first on initial and repeated passes. In
// particular, the dungeon Heaven and the skill Heaven's Blade are different.
for (const [en,it] of termPairs) {
  if (!correctedEnglish.has(en)) correctedEnglish.set(en,en);
  if (!terms.has(it)) terms.set(it,it);
}
for (const [,it,en] of placePairs) {
  if (!correctedEnglish.has(en)) correctedEnglish.set(en,en);
  if (!terms.has(it)) terms.set(it,it);
}
for (const [it,en] of questTitles) {
  terms.set(it,it);
  correctedEnglish.set(en,en);
}
for (const dictionary of [terms,correctedEnglish]) {
  for (const [key,label] of [...dictionary]) {
    const curly = key.replaceAll("'",'’');
    if (!dictionary.has(curly)) dictionary.set(curly,label);
  }
}

const routeLabels = new Map([
  ['Bad Ending 1','Finale negativo 1'],['Bad Ending 2','Finale negativo 2'],['Bad Ending 3','Finale negativo 3'],
  ['Normal / Good Ending','Finale normale'],['Normal/Good Ending','Finale normale'],['Normal Ending','Finale normale'],
  ['Accomplice Ending','Finale del complice'],['True Ending','Vero finale'],['Golden Ending','Finale Golden'],
]);
const patternFor = values => new RegExp(
  '(?<![\\p{L}\\p{N}_])(?:' + [...values].sort((a,b)=>b.length-a.length)
    .map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')(?![\\p{L}\\p{N}_])', 'gu');
const embeddedIT = patternFor(terms.keys()), embeddedEN = patternFor(correctedEnglish.keys());
export function gameQuestTitle(id, language) {
  return questTitles[Number(id)-1]?.[language==='en'?1:0] ?? null;
}
export function localizedTerm(value, language) {
  const text = String(value ?? ''), index = language==='en'?1:0;
  if (byTitle.has(text)) return byTitle.get(text)[index];
  const numbered = /^(Q\d{1,2}\s*[·•|–-]\s*)(.+)$/s.exec(text);
  if (numbered && byTitle.has(numbered[2])) return numbered[1]+byTitle.get(numbered[2])[index];
  if (index===1) return text.replace(embeddedEN, match=>correctedEnglish.get(match));
  return text.replace(embeddedIT, match=>terms.get(match));
}

// Prose has its own layer. An article depends on the Italian location or
// speaker, whereas a stand-alone map entry or dialogue option has no article.
const italianPhrases = new Map([
  ['Sempre North','Sempre nella zona nord'],
  ['banchina del fiume Samegawa: entrambe','Sulla banchina del fiume Samegawa fai entrambe le domande'],
  ['B deve essere già salvato prima di completare questi colloqui','Crea il salvataggio B prima di completare questi colloqui'],
  ['il 23 con Chie nello Area commerciale, zona nord e il 24 con Rise al Edificio principale 1P',
    'il 23 con Chie in «Area commerciale, zona nord» e il 24 con Rise in «Edificio principale 1P»'],
  ['al area commerciale nel Mondo della TV','all’area commerciale nel Mondo della TV'],
  ['al Uomo', 'all’Uomo'], ['dal Uomo', 'dall’Uomo'],
  ['al banchina del fiume Samegawa','alla banchina del fiume Samegawa'],
  ['del banchina del fiume Samegawa','della banchina del fiume Samegawa'],
  ['al riva del fiume Samegawa','alla riva del fiume Samegawa'],
  ['al Riva del fiume','alla Riva del fiume'],
  ['nello Area commerciale','nell’Area commerciale'], ['nel Area commerciale','nell’Area commerciale'],
  ['a Area commerciale','nell’Area commerciale'], ['dal Area commerciale','dall’Area commerciale'],
  ['del Area commerciale','dell’Area commerciale'], ['al Area commerciale','all’Area commerciale'],
  ['al Area ristorazione','all’Area ristorazione'], ['nel Area ristorazione','nell’Area ristorazione'],
  ['al area ristorazione del Junes','all’area ristorazione del Junes'],
  ['nel area ristorazione del Junes','nell’area ristorazione del Junes'],
  ['nel Edificio principale','nell’Edificio principale'], ['al Edificio principale','nell’Edificio principale'],
  ['al Edificio laboratori','nell’Edificio laboratori'], ['allo Pub Shiroku','al Pub Shiroku'],
  ['Il Volpe','La Volpe'], ['il Volpe','la Volpe'],
  ['a spiaggia di Shichiri','alla spiaggia di Shichiri'], ['a Castello di Yukiko','al Castello di Yukiko'],
  ['di Castello di Yukiko','del Castello di Yukiko'], ['di Sauna bollente','della Sauna bollente'],
  ['a Strip club Marukyu','allo Strip club Marukyu'], ['Completa Strip club Marukyu','Completa lo Strip club Marukyu'],
  ['Completa laboratorio segreto','Completa il laboratorio segreto'], ['Completa Paradiso','Completa il Paradiso'],
  ['raggiungi Paradiso','raggiungi il Paradiso'], ['a Paradiso','in Paradiso'],
  ['esplorare Foresta Vacua','esplorare la Foresta Vacua'], ['in Foresta Vacua','nella Foresta Vacua'],
  ['per Foresta Vacua','per la Foresta Vacua'], ['di Foresta Vacua','della Foresta Vacua'],
  ['accesso a Foresta Vacua','accesso alla Foresta Vacua'], ['con Foresta Vacua','con la Foresta Vacua'],
  ['Con Foresta Vacua','Con la Foresta Vacua'], ['Completa Foresta Vacua','Completa la Foresta Vacua'],
  ['completa Foresta Vacua','completa la Foresta Vacua'],
]);

const routePattern = patternFor(routeLabels.keys()), phrasePattern = patternFor(italianPhrases.keys());
export function localizeGuideText(value,language) {
  const localized = localizedTerm(localizeGameChoices(localizeQuestInstructions(value,language),language),language);
  if (language !== 'it') return localized;
  return localized.replace(routePattern, match=>routeLabels.get(match))
    .replace(phrasePattern, match=>italianPhrases.get(match));
}
