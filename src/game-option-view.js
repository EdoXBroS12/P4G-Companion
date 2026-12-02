import { getGameChoice } from './game-dialogue.js';

export function optionInGame(block, language, escape, className = 'en') {
  if (!block.en) return '';
  const exact = getGameChoice(block.en, language);
  if (exact === null) {
    const note = language === 'it' ? 'Indicazione della guida' : 'Guide wording';
    const hint = language === 'it' ? block.it : block.en;
    return hint ? `<p class="option-hint">${note} · ${escape(hint)}</p>` : '';
  }
  return `<p class="${className}" lang="${language}" data-no-translate>${escape(exact)}</p>`;
}
