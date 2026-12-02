import { menuFiles } from './game-dialogue-data.js';

const unquote = text => text.replace(/^"(.*)"$/, '$1');
const normalise = text => text.trim().replace(/[‘’]/g, "'").replace(/…/g, '...');
const choices = new Map();
for (const rows of Object.values(menuFiles)) {
  for (const [, , en, it] of rows) {
    choices.set(normalise(unquote(en)), { en, it });
  }
}

// Older guide records omit the final stop from these two Samegawa options.
for (const key of ['I want to talk to you', 'It might be important']) {
  choices.set(key, choices.get(key + '.'));
}

/** Returns the selected language's menu text, including punctuation and speech
 * quotes where the game displays them. Unverified guide prose returns null. */
export function getGameChoice(english, language) {
  if (typeof english !== 'string' || (language !== 'it' && language !== 'en')) return null;
  return choices.get(normalise(unquote(english.trim())))?.[language] ?? null;
}

const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fragments = [...choices.keys()]
  .sort((a,b) => b.length - a.length)
  .map(key => escapeRegex(key).replaceAll("'", "['’‘]").replaceAll('\\.\\.\\.', '(?:\\.\\.\\.|…)'));
const embedded = new RegExp('(?<![\\p{L}\\p{N}_])(?:' + fragments.join('|') + ')(?![\\p{L}\\p{N}_])', 'gu');

/** Localise embedded options in authored guide text, after the interface
 * translation. Never apply this to user notes, names or manual session goals. */
export function localizeGameChoices(text, language) {
  if (typeof text !== 'string' || (language !== 'it' && language !== 'en')) return text;
  let source = text;
  if (language === 'it') {
    // Older instructions supplied a rough Italian gloss alongside the English
    // option. Keep the menu position but avoid showing two competing wordings.
    source = source.replace(/ \((?:Che cosa stai facendo\?|Stai bene\?|Cerchi di scappare, eh\?), ([123])\)/g, ' ($1)')
      .replace(/ \((?:Vai a incontrarlo da solo|Per augurarti buon anno)\)/g, '')
      .replace(/\bYes \(Sì\)/g, 'Yes')
      .replace(/ \(C['’]è qualcosa, prima opzione\)/g, ' (prima opzione)');
  }
  return source.replace(embedded, match => unquote(getGameChoice(match, language) ?? match));
}
