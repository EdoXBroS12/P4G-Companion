import {localizedTerm} from './game-terms.js';

// Repeated materials only. Q67 also needs one Mondo Stone, from a separate trade.
// Source comparisons are recorded in content/sources/haul.md.
const goals = new Map([
  [31, ['Golden Cloth', 6, 'sell']],
  [34, ['Thick Hide', 5, 'sell']],
  [40, ['Fashionable Dish', 3, 'keep']],
  [46, ['Proof of Passion', 3, 'keep']],
  [47, ['Power Rock', 8, 'sell']],
  [63, ['Golden Chains', 3, 'keep']],
  [66, ['Bloody Hide', 8, 'sell']],
  [67, ['Magatsu Xandrite', 8, 'trade']],
]);
const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const idOf = value => typeof value === 'string' && /^\d{2}$/.test(value) ? Number(value) : value;
const readCount = (source,id,total) => {
  const count = record(source) && Object.hasOwn(source,id) ? source[id] : 0;
  return Number.isSafeInteger(count) ? Math.min(total, Math.max(0,count)) : 0;
};

// A counter records the number set aside or sold for a particular request.
// Reaching a quantity never means that the quest or its session item was done.
export function ensureHaul(branch) {
  if (!record(branch)) throw new TypeError('A diary branch is required');
  const clean = {};
  for (const [id,[,total]] of goals) {
    const count = readCount(branch.haul,id,total);
    if (count > 0) clean[id] = count;
  }
  branch.haul = clean;
  return clean;
}

export function haulProgress(branch,questId) {
  const id = idOf(questId);
  const goal = goals.get(id);
  if (!goal) return null;
  const total = goal[1];
  return {count:readCount(branch?.haul,id,total),total};
}

export function changeHaul(branch,questId,delta) {
  const step = delta === '1' ? 1 : delta === '-1' ? -1 : delta;
  const id = idOf(questId);
  const progress = haulProgress(branch,id);
  if (!record(branch) || !progress || (step !== 1 && step !== -1)) return false;
  const next = progress.count + step;
  if (next < 0 || next > progress.total) return false;
  const values = ensureHaul(branch);
  if (next === 0) delete values[id];
  else values[id] = next;
  return true;
}

export function haulView(questId,branch,lang,compact=false) {
  const id = idOf(questId);
  const progress = haulProgress(branch,id);
  if (!progress) return '';
  const {count,total} = progress;
  const [name,,kind] = goals.get(id);
  const en = lang === 'en';
  const label = localizedTerm(name,lang);
  const hint = kind === 'trade'
    ? (en ? 'Also need 1 ' : 'Serve anche 1 ') + localizedTerm('Mondo Stone',lang)
    : kind === 'sell'
      ? (en ? 'Sell to Daidara' : 'Vendi a Daidara')
      : (en ? 'Keep for the quest' : 'Conserva per la quest');
  const meter = Array.from({length:total},(_,n)=>'<i'+(n<count?' class="collected"':'')+'></i>').join('');
  const button = (step,sign,description,disabled) =>
    `<button type="button" data-action="haul-change" data-id="${id}" data-delta="${step}" aria-label="${description} · ${label} · Q${id}"${disabled?' disabled':''}>${sign}</button>`;
  return `<div class="haul-counter${compact?' haul-mini':''}${count===total?' haul-full':''}" data-no-translate data-haul="${id}" role="group" aria-label="Q${id} · ${label}">
    <div class="haul-copy"><strong>${label}</strong><span>${hint}</span></div>
    <div class="haul-controls">
      ${button(-1,'−',en?'Remove one':'Togli uno',count===0)}
      <output aria-live="polite" aria-atomic="true" aria-label="${label}">${count} / ${total}</output>
      ${button(1,'+',en?'Add one':'Aggiungi uno',count===total)}
    </div>
    <div class="haul-track" aria-hidden="true">${meter}</div>
  </div>`;
}
