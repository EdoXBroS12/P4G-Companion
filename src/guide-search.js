import {normalizeSearch} from './collection-model.js';
import {gameQuestTitle, localizeGuideText} from './game-terms.js';
import {getGameChoice} from './game-dialogue.js';
import {formatGameDate, gameDay, questDate} from './play-context.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const normalize = text => normalizeSearch(String(text ?? '').replace(/['’‘]/g, ''));
const spoken = text => String(text ?? '').toLowerCase().replace(/[“”"«»]/g, '').replace(/[’‘]/g, "'").replace(/…/g, '...').trim();
const pair = (it, en) => ({it, en});
const pad = number => String(number).padStart(2, '0');
const labels = {
  quest: pair('Quest', 'Quests'),
  calendar: pair('Calendario', 'Calendar'),
  guide: pair('Guida e dialoghi', 'Guide and choices'),
  margaret: pair('Fusioni di Margaret', 'Margaret’s fusions'),
};
const dateLabels = {
  hard_deadline: pair('Scadenza', 'Deadline'),
  recommended: pair('Data consigliata', 'Suggested date'),
  event: pair('Evento', 'Event'),
  availability: pair('Disponibile dal', 'Available from'),
  lunch: pair('Bento', 'Boxed lunch'),
};

// The journal prints dates day-first in both languages. A fully spelled month
// also accepts the month-first form used by many English walkthroughs.
const months = new Map();
for (let month = 1; month <= 12; month++) {
  for (const language of ['it', 'en']) {
    const name = formatGameDate(pad(month) + '-01', language).replace(/^1\s+/, '');
    months.set(normalize(name), month);
  }
}
function searchDate(query) {
  const numeric = /^(\d{1,2})\s*\/\s*(\d{1,2})$/.exec(query);
  if (numeric) return pad(numeric[2]) + '-' + pad(numeric[1]);
  const words = normalize(query).split(' ');
  if (words.length !== 2) return null;
  const [day, month] = months.has(words[0]) ? words.reverse() : words;
  return months.has(month) && /^\d{1,2}$/.test(day) ? pad(months.get(month)) + '-' + pad(day) : null;
}

function field(value, weight, block, aliases = []) {
  const terms = [...new Set([value.it, value.en, ...aliases].filter(Boolean).map(normalize))];
  return {value, terms, weight, block};
}

/** Search both official localisations independently of display language.
 * The index holds only static guide data. Branch status is read when displaying a result. */
export function buildGuideIndex({D, extras, i18n}) {
  const translate = (text, language) => localizeGuideText(i18n.tFor(text, language), language);
  const both = text => pair(translate(text, 'it'), translate(text, 'en'));
  const joined = (values, separator = ' · ') => {
    const parts = values.filter(Boolean).map(both);
    return pair(parts.map(p => p.it).join(separator), parts.map(p => p.en).join(separator));
  };
  const rows = [];
  for (const q of D.quests.quests) {
    const title = pair(gameQuestTitle(q.id, 'it'), gameQuestTitle(q.id, 'en'));
    const hint = joined(q.item ? [q.item, q.enemy, q.dungeon] : [q.npc, q.location]);
    const fields = [field(title, 75, null, [q.name_it, q.name_en]), field(hint, 70)];
    for (const key of ['item','enemy','npc','location','dungeon','reward','floors','objective','prerequisites','notes']) {
      if (!q[key]) continue;
      const text = Array.isArray(q[key]) ? joined(q[key]) : both(q[key]);
      const priority = {item:80, enemy:80, notes:18}[key] ?? 46;
      fields.push({...field(text, priority), key});
    }
    rows.push({kind:'quest', id:q.id, title, hint, fields, from:questDate(q.available_from), due:questDate(q.deadline)});
  }
  for (const row of extras.calendar) {
    const text = key => pair(localizeGuideText(row[key + '_it'], 'it'), localizeGuideText(row[key + '_en'], 'en'));
    const title = text('title');
    const category = row.category === 'lunch' ? 'lunch' : row.dateKind;
    const fields = [field(title, 72), field(text('body'), 20)];
    if (category === 'lunch') {
      fields.push(field(text('dish'), 85), field(text('answer'), 75), field(text('result'), 75),
        field(pair('Bento', 'Boxed lunch'), 60));
    }
    rows.push({kind:'calendar', id:row.id, title, fields, date:row.eventDate, category});
  }
  for (const [kind, sections] of [['guide', D.guide], ['margaret', D.margaret]]) {
    for (const section of sections) {
      // Individual quest records already have their own searchable journal entries.
      if (/^(quest_\d+|indice_.+|copertina|inizio)$/.test(section.id)) continue;
      const title = both(section.title);
      const fields = [field(title, 70)];
      const rank = /^rango_(\d+)$/.exec(section.id);
      const target = rank && D.fusion.targets.find(row => row.rank === Number(rank[1]));
      if (target) fields.push(field(both(target.skill), 82), field(both(target.name), 82));
      section.blocks.forEach((block, index) => {
        if (block.en) {
          fields.push(field(pair(getGameChoice(block.en, 'it'), getGameChoice(block.en, 'en')), 94, index));
        }
        if (block.label) fields.push(field(both(block.label), 48, index));
        if (block.text) fields.push(field(both(block.text), 22, index));
      });
      rows.push({kind, id:section.id, title, fields, hint:target ? both(target.skill) : null,
        date:searchDate(section.title.split('•')[0].trim())});
    }
  }
  return rows;
}

function matchText(row, needle, phrase) {
  let best;
  for (const part of row.fields) {
    for (const term of part.terms) {
      if (!term.includes(needle)) continue;
      let score = part.weight;
      if (term === needle) {
        score += 35;
        // The hospital has two English answers distinguished by a stop vs an ellipsis.
        if (spoken(part.value.it) === phrase || spoken(part.value.en) === phrase) score += 5;
      } else if (term.startsWith(needle)) score += 10;
      if (!best || score > best.score) best = {score, part};
    }
  }
  return best;
}

export function findGuideMatches(rows, query) {
  const raw = query.trim();
  const id = /^(?:q(?:uest)?\s*#?\s*|#)0*(\d{1,2})$/i.exec(raw);
  const needle = normalize(raw);
  if (!needle) return [];
  const date = searchDate(raw);
  const phrase = spoken(raw);
  if (date && gameDay(date) === null) return [];
  const hits = [];
  for (const row of rows) {
    if (id) {
      if (row.kind === 'quest' && row.id === Number(id[1])) hits.push({row, score:100});
    } else if (date) {
      if (row.date === date) hits.push({row, score:row.kind === 'calendar' ? 100 : 90});
      if (row.from === date) hits.push({row, score:65, date, category:'availability'});
      if (row.due === date) hits.push({row, score:80, date, category:'recommended'});
    } else {
      const match = matchText(row, needle, phrase);
      if (match) hits.push({row, ...match});
    }
  }
  return hits.sort((a,b) => b.score - a.score);
}

function preview(hit, language) {
  const {row, part} = hit;
  const date = hit.date || (row.kind === 'calendar' ? row.date : null);
  if (date) {
    const label = dateLabels[hit.category || row.category]?.[language];
    return [label, formatGameDate(date, language)].filter(Boolean).join(' · ');
  }
  if (part?.key === 'reward') return (language === 'it' ? 'Ricompensa · ' : 'Reward · ') + part.value[language];
  if (['objective','npc','location','floors'].includes(part?.key)) return part.value[language];
  if (row.hint) return row.hint[language];
  if (!part || part.value === row.title) return '';
  return part.value[language];
}

function resultButton(hit, language, states) {
  const {row, part} = hit;
  const quest = row.kind === 'quest';
  const section = quest ? 'quest_' + pad(row.id) : row.kind === 'margaret' ? 'margaret::' + row.id : row.id;
  const action = row.kind === 'guide' ? 'mastery-chapter' : 'chapter';
  const link = row.kind === 'calendar' ? 'data-action="calendar-detail" data-id="' + escape(row.id) + '"'
    : 'data-action="' + action + '" data-section="' + escape(section) + '"';
  const state = {active:pair('In corso','In progress'),done:pair('Completata','Completed')}[states[row.id]];
  const hint = preview(hit, language);
  return `<button type="button" class="search-result" ${link} data-search-block="${part?.block ?? ''}">
    <span class="guide-search-copy">
      <strong>${quest ? '<b>Q' + pad(row.id) + '</b> ' : ''}${escape(row.title[language])}</strong>
      ${hint ? '<small>' + escape(hint) + '</small>' : ''}
    </span>
    ${quest && state ? '<span class="guide-search-state">' + state[language] + '</span>' : ''}
    <span class="guide-search-arrow" aria-hidden="true">→</span>
  </button>`;
}

export function guideSearchResults(hits, language, states) {
  const groups = new Map();
  for (const hit of hits) {
    if (!groups.has(hit.row.kind)) groups.set(hit.row.kind, []);
    groups.get(hit.row.kind).push(hit);
  }
  const render = items => items.map(hit => resultButton(hit, language, states)).join('');
  return [...groups].map(([kind, items]) => {
    const count = items.length - 4;
    const more = language === 'it' ? 'Altri risultati' : 'More results';
    const rest = count > 0 ? `<details><summary>${more} (${count})</summary>${render(items.slice(4))}</details>` : '';
    return `<section class="guide-search-group group-${kind}">
      <h3>${labels[kind][language]} <span>${items.length}</span></h3>${render(items.slice(0,4))}${rest}
    </section>`;
  }).join('');
}

export function createGuideSearch(context) {
  const {i18n, profile, modal} = context;
  let index;
  return function search(query) {
    const language = i18n.getLanguage();
    const l = (it, en) => language === 'it' ? it : en;
    const title = l('Cerca nella guida', 'Search the guide');
    const hint = l('Prova Q04, Catene d’oro o 03/12 (giorno/mese).', 'Try Q04, Golden Chains or 03/12 (day/month).');
    modal(title, `<div class="guide-search-box" data-no-translate>
      <input id="guide-search-query" type="search" value="${escape(query)}" aria-label="${title}" placeholder="${hint}" autocomplete="off">
      <div class="guide-search-meta"><span role="status"></span><span>${l('GG/MM · ↑ ↓ Seleziona · Invio Apri', 'DD/MM · ↑ ↓ Select · Enter Open')}</span></div>
      <div class="search-results"></div>
    </div>`, 'guide-search-dialog');
    const box = document.querySelector('.guide-search-box');
    const input = box.querySelector('input');
    const results = box.querySelector('.search-results');
    function update() {
      index ??= buildGuideIndex(context);
      const hits = findGuideMatches(index, input.value);
      box.querySelector('[role=status]').textContent = hits.length === 1 ? l('1 risultato', '1 result') :
        hits.length + l(' risultati', ' results');
      results.innerHTML = hits.length ? guideSearchResults(hits, language, profile().quests) :
        `<p class="guide-search-empty">${hint}</p>`;
      results.scrollTop = 0;
    }
    input.addEventListener('input', () => {
      document.getElementById('global-search').value = input.value;
      update();
    });
    box.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Enter' && event.target === input) {
        event.preventDefault();
        results.querySelector('button')?.click();
      }
      if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      const controls = [input, ...Array.from(results.querySelectorAll('button, summary')).filter(el => el.getClientRects().length)];
      const current = controls.indexOf(event.target);
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      controls[(current + direction + controls.length) % controls.length].focus();
    });
    results.addEventListener('click', event => {
      const button = event.target.closest('[data-action="mastery-chapter"]');
      if (!button?.dataset.searchBlock) return;
      requestAnimationFrame(() => {
        const block = document.getElementById('modal').querySelector('.guide-grid')?.children[Number(button.dataset.searchBlock)];
        if (!block) return;
        if (block.tagName === 'DETAILS') block.open = true;
        block.classList.add('guide-search-highlight');
        block.scrollIntoView({block:'center'});
      });
    });
    update();
    queueMicrotask(() => { input.focus(); input.select(); });
  };
}
