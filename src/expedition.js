import {filterByStatus, normalizeCollection} from './collection-model.js';
import {gameQuestTitle} from './game-terms.js';
import {MAX_PLAN_ITEMS} from './overlay-plan.js';
import {availableFrom, formatGameDate, questDate} from './play-context.js';

// Stable links for the journal and the quest detail page, independent of language.
// The final entry is cross-dungeon advice, not a location or a guaranteed drop.
const areas = [
  {key:'castle', ids:[4,5,6,16,17,31,37], color:'#ff8094'},
  {key:'bathhouse', ids:[23,24,26,28,29,34], color:'#74dfcb'},
  {key:'marukyu', ids:[27,33,35,40], color:'#f19cda'},
  {key:'void', ids:[36,39,44], color:'#a9dd7b'},
  {key:'lab', ids:[46,47,48,49,50,51,52], color:'#8bcaff'},
  {key:'heaven', ids:[56,57,58,59,66], color:'#e4caff'},
  {key:'mandala', ids:[62,63], color:'#ffa774'},
  {key:'konishi', ids:[3], color:'#ffdc60'},
  {key:'hands', ids:[67], color:'#ffdc60'},
];
const areaByQuest = new Map(areas.flatMap(area => area.ids.map(id => [id,area.key])));
export const expeditionForQuest = id => areaByQuest.get(Number(id)) ?? null;

// Parse only the numeric list in the reviewed floor field. Do not turn a tip
// after the semicolon, a summoned enemy or a contested floor into a range.
function floorNumbers(list) {
  const floors = new Set();
  for (const token of list.split(/,\s*|\s+e\s+|\//u)) {
    const match = /^B?(\d{1,2})F?(?:[–-]B?(\d{1,2})F?)?$/u.exec(token.trim());
    if (!match) return [];
    const first = Number(match[1]), last = Number(match[2] ?? match[1]);
    if (first < 1 || first > last) return [];
    for (let floor = first; floor <= last; floor++) floors.add(floor);
  }
  return [...floors].sort((a,b) => a-b);
}

export function expeditionFloors(value) {
  const [main, tip = ''] = (value || '').split('; ');
  const preferred = tip.startsWith('cerca ') ? floorNumbers(tip.slice(6)) : [];
  const [label, caveat] = main.split(' (');
  const possible = /^alcune fonti estendono al (\d{1,2}F)\)$/u.exec(caveat || '');
  const uncertain = possible ? floorNumbers(possible[1]) : [];
  const documented = floorNumbers(label.replace(/^(Capitoli|Mondo) /u, ''));
  const floors = [...new Set([...documented, ...preferred, ...uncertain])].sort((a,b) => a-b);
  return {floors, preferred, uncertain};
}

const filters = ['pending','active','todo','done','all'];
export function expeditionModel(rows, ui) {
  const groups = areas.map(area => ({
    ...area, rows:rows.filter(q => expeditionForQuest(q.id) === area.key),
  })).filter(area => area.rows.length);
  const selected = groups.find(g => g.key === ui.expeditionDungeon)
    || groups.find(g => g.rows.some(q => q.status === 'active'))
    || groups.find(g => g.rows.some(q => q.status !== 'done')) || groups[0];
  if (!selected) return null;
  const status = filters.includes(ui.expeditionStatus) ? ui.expeditionStatus : 'pending';
  const targets = selected.rows.map(q => ({...q, ...expeditionFloors(q.floors)}));
  const floors = [...new Set(targets.flatMap(q => q.floors))].sort((a,b) => a-b);
  const floor = floors.includes(Number(ui.expeditionFloor)) ? Number(ui.expeditionFloor) : null;
  const matching = filterByStatus(targets, status);
  const visible = matching.filter(q => floor === null || q.floors.includes(floor));
  // On a single floor, surface recommended encounters first and disputed ones last.
  const order = q => floor === null ? q.floors[0] ?? Infinity
    : Number(q.uncertain.includes(floor)) - Number(q.preferred.includes(floor));
  visible.sort((a,b) => order(a)-order(b) || a.id-b.id);
  return {groups, selected, status, floors, floor, matching, visible};
}

export function expeditionView({D,ui,profile,i18n,rawEsc,btn}) {
  const branch = profile();
  const lang = i18n.getLanguage();
  const l = (it,en) => lang === 'en' ? en : it;
  const esc = rawEsc;
  const rows = normalizeCollection(D.quests.quests.filter(q => q.dungeon), {states:branch.quests, t:i18n.t});
  const model = expeditionModel(rows,ui);
  if (!model) return `<p>${l('Nessuna area disponibile.','No areas available.')}</p>`;
  const {groups,selected,status,floors,floor,matching,visible} = model;
  const items = branch.overlayPlan?.items || [];
  const pinned = new Set(items.filter(item => item.kind === 'quest').map(item => item.ref));
  const areaName = group => {
    if (group.key === 'hands') return l('Mani dorate','Golden Hands');
    if (group.key === 'konishi') return i18n.t('Konishi Liquor Store');
    return group.rows[0].dungeonLabel;
  };
  const level = n => {
    if (selected.key === 'lab') return 'B' + n + 'F';
    if (selected.key === 'void') return l('Cap. ','Ch. ') + n;
    if (selected.key === 'mandala') return l('Mondo ','World ') + n;
    return n + 'F';
  };
  const statusText = {
    pending:l('Da fare','Pending'), active:l('In corso','Active'), todo:l('Da verificare','To check'),
    done:l('Completate','Completed'), all:l('Tutte','All'),
  };
  const selector = (action, value, pressed, label) =>
    `<button type="button" data-action="expedition-${action}" data-value="${value}" aria-pressed="${pressed}">${label}</button>`;
  const nav = groups.map(group => {
    const count = filterByStatus(group.rows,status).length;
    return selector('dungeon',group.key,selected.key === group.key,
      `<span style="--zone:${group.color}">${esc(areaName(group))}</span><b>${count}</b>`);
  }).join('');
  const floorChoices = floors.map(n => {
    const count = matching.filter(q => q.floors.includes(n)).length;
    return selector('floor',n,floor === n,`${level(n)} <b>${count}</b>`);
  }).join('');
  const floorNav = floors.length ? `
    <div class="ex-levels" role="group" aria-label="${l('Filtra per piano','Filter by floor')}">
      ${selector('floor','all',floor === null,l('Tutti','All') + ' <b>' + matching.length + '</b>')}
      ${floorChoices}
    </div>` : '';
  const statusNav = filters.map(key => selector('status', key, key === status, statusText[key])).join('');

  function conflictNotice() {
    if (!visible.some(q => q.id === 47 || q.id === 51)) return '';
    if (branch.quests[47] === 'done' || branch.quests[51] === 'done') return '';
    const advice = branch.quests[51] === 'active'
      ? l('Consegna prima Q51. Poi torna per le otto rocce di Q47.',
          'Turn in Q51 first, then return for the eight rocks needed for Q47.')
      : l('Raccogli le otto rocce di Q47 prima di accettare Q51. Se Q51 è già attiva, consegnala e poi torna qui.',
          'Collect the eight rocks for Q47 before accepting Q51. If Q51 is active, turn it in and come back.');
    return `<aside class="ex-warning"><strong>${l('Q47 e Q51 cambiano il bottino dello stesso nemico','Q47 and Q51 share a drop conflict')}</strong>
      <p>${advice}</p></aside>`;
  }

  function target(q) {
    const chosen = pinned.has(String(q.id));
    const full = items.length >= MAX_PLAN_ITEMS;
    const addLabel = chosen ? l('Nella sessione','In session') : full
      ? l('Sessione piena','Session full') : l('+ Sessione','+ Session');
    const pin = q.status === 'done' ? '' : btn(addLabel, 'collection-pin',
      `data-id="${q.id}" ${chosen || full ? 'disabled' : ''}`, 'small ex-pin');
    const open = btn(l('Apri quest','Open quest'),'expedition-quest',`data-id="${q.id}"`,'small');
    const item = (q.item || '').replaceAll('’',"'").replace('Fashionable Dishes ×3','Fashionable Dish ×3');
    const location = q.id === 3 ? l('Esamina il centro del negozio','Examine the middle of the store')
      : q.id === 37 ? l('Forziere dorato · porta una chiave','Golden chest · bring a key')
      : q.id === 67 ? l('Mani dorate','Golden Hands') : q.display.enemy;
    const hints = [];
    if (q.uncertain.includes(floor)) hints.push(l('Presenza incerta su questo piano','Unconfirmed on this floor'));
    if (q.preferred.includes(floor)) hints.push(l('Piano consigliato','Recommended floor'));
    if (q.id === 67) hints.push(l('Oggetto raro in più dungeon','Rare drop across several dungeons'));
    if ([33,40,62,63].includes(q.id) && q.status !== 'done') {
      hints.push(l('Conserva la quantità indicata prima di vendere a Daidara','Set this amount aside before selling to Daidara'));
    }
    if (q.status === 'todo') {
      if (q.allowsAdvanceCollection) hints.push(l('Raccolta anticipata possibile','Can collect in advance'));
      else if (q.acceptanceAdvice) hints.push(l('Accetta prima la quest','Accept the quest first'));
      if (availableFrom(q,branch.playContext?.date) === false) {
        const date = formatGameDate(questDate(q.available_from),lang);
        hints.push(l('Quest dal ','Quest from ') + date);
      }
    }
    const label = q.status === 'done' ? l('Completata','Completed') : statusText[q.status];
    return `<article id="expedition-quest-${q.id}" class="ex-target">
      <header><span>Q${String(q.id).padStart(2,'0')}</span>
        <h3>${esc(gameQuestTitle(q.id,lang))}</h3><span class="ex-state ex-${q.status}">${label}</span>
      </header>
      <dl>
        <div><dt>${l('Materiale e scambi','Material and trades')}</dt><dd>${esc(i18n.t(item))}</dd></div>
        <div><dt>${l('Dove cercare','Where to look')}</dt><dd>${esc(location)}</dd></div>
        ${q.display.floors ? `<div><dt>${l('Piani','Floors')}</dt><dd>${esc(q.display.floors)}</dd></div>` : ''}
      </dl>
      <footer><span>${esc(hints.join(' · '))}</span><div>${open}${pin}</div></footer>
    </article>`;
  }
  const empty = `<div class="ex-empty"><p>${l('Nessuna quest con questi filtri.','No quests match these filters.')}</p>
    ${floor !== null ? btn(l('Tutti i piani','All floors'),'expedition-floor','data-value="all"','small') : ''}
    ${status !== 'all' ? btn(l('Tutti gli stati','All statuses'),'expedition-status','data-value="all"','small') : ''}</div>`;
  return `<div class="expedition" data-no-translate>
    <header class="ex-hero">
      <div><h1>${l('Esplora i dungeon','Dungeon explorer')}</h1>
      <p>${l('Scegli un’area e un piano. Aggiungi alla sessione i materiali da raccogliere.',
        'Choose an area and a floor. Add the materials you need to your session.')}</p></div>
      <img src="../content/assets/teddie.png" alt="Teddie">
    </header>
    <div class="ex-tools">
      <div class="ex-tabs" role="group" aria-label="${l('Stato nel diario','Journal status')}">${statusNav}</div>
      <div class="ex-links">
        ${btn(l('Cerca materiali','Find materials'),'mastery-tab','data-value="collection"','small')}
        ${btn(l('Apri sessione','Open session'),'go','data-view="plan"','small')}
      </div>
    </div>
    <div class="ex-layout">
      <nav class="ex-zones" aria-label="${l('Aree','Areas')}">${nav}</nav>
      <section class="ex-detail" style="--zone:${selected.color}">
        <div class="ex-heading"><h2>${esc(areaName(selected))}</h2><span aria-live="polite">${visible.length} ${l('quest',visible.length === 1 ? 'quest' : 'quests')}</span></div>
        ${floorNav}${conflictNotice()}
        ${visible.map(target).join('') || empty}
      </section>
    </div>
  </div>`;
}
