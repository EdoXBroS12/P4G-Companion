/**
 * Read-only collection views over the verified quest catalogue. No game state,
 * quantities, floors, deadlines or drop rates are inferred here.
 *
 * normalizeCollection(catalogue, {states, t, sections}) keeps every canonical
 * field and adds display/search/grouping metadata. `states` is the current
 * diary's quests map. Unknown/missing states remain `todo`, never accepted.
 *
 * filterByDate(rows, date, availableFrom, options) deliberately delegates date
 * interpretation: availableFrom(row, date) returns true / false / null. A true
 * result means the calendar permits checking the request, not that its NPC or
 * prerequisite is available. `deadline` is never treated as an expiry here.
 */

export const NO_DUNGEON_KEY = 'no-dungeon';
export const COLLECTION_GOAL_LIMIT = 140;
export const COLLECTION_LABELS = Object.freeze({
  noDungeon: 'Fuori dai dungeon / nessun dungeon indicato',
  acceptFirst: 'Accetta prima la quest',
  details: 'Dettagli nella scheda',
});

const identity = text => text;
const text = value => typeof value === 'string' ? value : '';
const tidy = value => text(value).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/gu, ' ').trim();
const translate = (value, t) => {
  if (typeof value !== 'string') return value;
  const translated = t(value);
  return typeof translated === 'string' ? translated : value;
};
const translateValue = (value, t) => Array.isArray(value)
  ? value.map(entry => translateValue(entry, t)) : translate(value, t);
const clone = value => Array.isArray(value) ? value.map(clone)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, clone(entry)])) : value;
const flatten = value => Array.isArray(value) ? value.flatMap(flatten) : typeof value === 'string' ? [value] : [];
const validId = id => Number.isInteger(id) && id >= 1 && id <= 69;

/** Accent/case/apostrophe-insensitive matching, without changing displayed names. */
export function normalizeSearch(value) {
  return tidy(value).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[’‘`]/gu, "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const gameplayFields = ['name_it', 'name_en', 'item', 'material', 'enemy', 'dungeon', 'floors',
  'npc', 'location', 'objective', 'available_from', 'availability_note', 'prerequisites',
  'deadline', 'deadline_note', 'reward', 'recoverability', 'notes'];

function acceptanceEvidence(q) {
  return [...flatten(q.notes), ...flatten(q.objective)].filter(value =>
    /accetta prima (?:la richiesta|la quest)/iu.test(value));
}

function advanceEvidence(q) {
  // Only explicit positive instructions in the existing row. A missing warning
  // does not prove that a material can drop before the request is accepted.
  return [...flatten(q.notes), ...flatten(q.objective)].filter(value =>
    /raccolta anticipata consentita|non serve aspettare la quest|puoi (?:conservarlo già|preparare .+ prima di gennaio)|raccoglile già durante|accumula .+ prima di gennaio/iu.test(value));
}

function supportFor(q, sections) {
  const id = new RegExp('\\bQ0?' + q.id + '\\b', 'u');
  return (Array.isArray(sections) ? sections : [])
    .filter(section => section?.id === 'material_reserve')
    .flatMap(section => (section.blocks || []).filter(block => id.test(text(block.text)))
      .map(block => ({ sectionId: section.id, label: text(block.label), text: text(block.text) })));
}

export function normalizeQuest(q, { states = {}, t = identity, sections = [] } = {}) {
  if (!q || !validId(q.id)) throw new TypeError('A verified quest with an ID from 1 to 69 is required');
  const copy = clone(q);
  const display = Object.fromEntries(gameplayFields.filter(key => key in q).map(key => [key, translateValue(q[key], t)]));
  const evidence = acceptanceEvidence(q), advanceCollectionEvidence = advanceEvidence(q);
  const supportNotes = supportFor(q, sections);
  const dungeonKey = tidy(q.dungeon) ? normalizeSearch(q.dungeon).replace(/ /gu, '-') : NO_DUNGEON_KEY;
  const status = ['todo', 'active', 'done'].includes(states[q.id]) ? states[q.id] : 'todo';
  const searchText = normalizeSearch([
    String(q.id), 'Q' + String(q.id).padStart(2, '0'),
    ...gameplayFields.flatMap(key => [...flatten(q[key]), ...flatten(display[key])]),
    ...supportNotes.flatMap(note => [note.label, note.text, translate(note.label, t), translate(note.text, t)]),
  ].join(' '));
  return {
    ...copy, display, dungeonKey, status, searchText,
    dungeonLabel: tidy(q.dungeon) ? display.dungeon : translate(COLLECTION_LABELS.noDungeon, t),
    collectionKind: tidy(q.enemy) ? 'shadow' : tidy(q.dungeon) ? 'exploration' : tidy(q.item) ? 'outside-dungeon' : 'no-item',
    // Advice is conservative: the source says dedicated drops *generally* need
    // acceptance, so do not promote this flag to a universal drop requirement.
    acceptanceAdvice: evidence.length > 0,
    acceptanceEvidence: evidence,
    advanceCollectionEvidence,
    allowsAdvanceCollection: advanceCollectionEvidence.length > 0,
    supportNotes,
  };
}

export function normalizeCollection(catalogue, options = {}) {
  const quests = Array.isArray(catalogue) ? catalogue : catalogue?.quests;
  return (Array.isArray(quests) ? quests : []).map(q => normalizeQuest(q, options));
}

export function searchCollection(rows, query = '') {
  const needle = normalizeSearch(query), terms = needle.split(' ').filter(Boolean);
  if (!terms.length) return [...rows];
  const numericId = /^(?:q\s*0*|0*)(\d{1,2})$/u.exec(needle);
  if (numericId) return rows.filter(q => q.id === Number(numericId[1]));
  return rows.filter(q => terms.every(term => q.searchText.includes(term)));
}

/** Link only quest numbers cited in the catalogue's prerequisite notes.
 * The note stays attached to the link, including any disagreement between sources. */
export function questLinks(catalogue, id) {
  const before = [], after = [];
  const byId = new Map(catalogue.map(q => [q.id, q]));
  for (const quest of catalogue) {
    for (const note of quest.prerequisites || []) {
      for (const match of note.matchAll(/\bQ0*(\d{1,2})\b/gi)) {
        const cited = byId.get(Number(match[1]));
        if (!cited || cited.id === quest.id) continue;
        if (quest.id === id) before.push({ quest: cited, note });
        if (cited.id === id) after.push({ quest, note });
      }
    }
  }
  return { before, after };
}

/** pending includes active + todo; todo alone never pretends that a quest is accepted. */
export function filterByStatus(rows, status = 'all') {
  if (status === 'all') return [...rows];
  if (status === 'pending') return rows.filter(q => q.status !== 'done');
  if (!['active', 'todo', 'done'].includes(status)) throw new TypeError('Unknown quest status filter');
  return rows.filter(q => q.status === status);
}

export function groupByDungeon(rows) {
  const groups = new Map();
  for (const q of rows) {
    if (!groups.has(q.dungeonKey)) groups.set(q.dungeonKey, { key: q.dungeonKey, label: q.dungeonLabel, rows: [], count: 0 });
    const group = groups.get(q.dungeonKey);
    group.rows.push(q);
    group.count++;
  }
  // Catalogue order is preserved within groups; the non-dungeon group is last.
  return [...groups.values()].sort((a, b) => Number(a.key === NO_DUNGEON_KEY) - Number(b.key === NO_DUNGEON_KEY));
}

export function filterByDate(rows, date, availableFrom, { includeUnknown = true, includeAdvance = false } = {}) {
  if (date === null || date === undefined || date === '') return [...rows];
  if (typeof availableFrom !== 'function') throw new TypeError('Pass the planner availableFrom callback; no date parser is duplicated here');
  return rows.filter(q => {
    const result = availableFrom(q, date);
    if (result === true) return true;
    if (result === false) return includeAdvance && q.allowsAdvanceCollection === true;
    return includeUnknown;
  });
}

/**
 * A short linked reminder, not a replacement for the complete quest instructions.
 * Whole field values only: never cut an item quantity, exchange chain or floor
 * qualification in half to fit the overlay. Omitted fields trigger a guide cue.
 */
export function makeCollectionGoal(q, t = identity) {
  if (!q || !validId(q.id)) return null;
  const tr = value => tidy(translate(text(value), t));
  const prefix = 'Q' + String(q.id).padStart(2, '0');
  const advice = (q.acceptanceAdvice ?? acceptanceEvidence(q).length > 0) && q.status !== 'active' && q.status !== 'done';
  const detail = tr(COLLECTION_LABELS.details);
  const lead = [prefix, ...(advice ? [tr(COLLECTION_LABELS.acceptFirst)] : [])];
  const fields = [tr(q.item || q.material || q.name_it || q.name_en), tr(q.enemy), tr(q.dungeon), tr(q.floors)].filter(Boolean);
  const join = parts => parts.filter(Boolean).join(' · ');
  let result = join([...lead, ...fields]);
  if (result.length > COLLECTION_GOAL_LIMIT) {
    const parts = [...lead];
    for (const field of fields) {
      if (join([...parts, field, detail]).length <= COLLECTION_GOAL_LIMIT) parts.push(field);
    }
    result = join([...parts, detail]);
  }
  // An excessively verbose supplied translator cannot create an invalid plan.
  if (result.length > COLLECTION_GOAL_LIMIT) result = prefix;
  return { kind: 'quest', ref: String(q.id), text: result };
}
