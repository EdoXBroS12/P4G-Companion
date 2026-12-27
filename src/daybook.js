import {deadlineBanner} from './deadline-view.js';
import {ENDING_CARDS, ROUTE_ORDER} from './content-map.js';
import {routeGuideSteps} from './journey-model.js';
import {ensurePlayContext, formatGameDate, gameDay, questDate, relevantAdvice} from './play-context.js';
import {calendarPinControl} from './overlay-plan.js';
import {gameQuestTitle} from './game-terms.js';

const start = Date.UTC(2011,3,1);
const dayLength = 86400000;
const last = gameDay('03-31');
const dateKey = n => new Date(start + n * dayLength).toISOString().slice(5,10);

export function weekFor(date, language) {
  const offset = gameDay(date);
  if (offset === null) return [];
  const first = Math.max(0, Math.min(last - 6, offset - 2));
  const weekday = new Intl.DateTimeFormat(language === 'it' ? 'it-IT' : 'en-GB', {weekday:'short',timeZone:'UTC'});
  return Array.from({length:7}, (_,i) => {
    const n = first+i;
    return {date:dateKey(n), name:weekday.format(start+n*dayLength), day:Number(dateKey(n).slice(3))};
  });
}

export function previewDate(date, change) {
  const day = gameDay(date);
  if (day === null || !Number.isInteger(change)) return null;
  return dateKey(Math.max(0,Math.min(last,day+change)));
}

export function daySummary(calendar, quests, context, states, date) {
  const advice = relevantAdvice(calendar,{...context,date},states);
  const onDate = advice.filter(row => row.eventIn === 0);
  const opening = quests.filter(q => questDate(q.available_from) === date && !['active','done'].includes(states[q.id]));
  return {onDate, opening, next:advice.find(row => row.eventIn !== 0)};
}

export function daybook(c) {
  const {ui, D, profile, extras, i18n, rawEsc, btn, e} = c;
  const journal = profile();
  const context = ensurePlayContext(journal);
  const lang = i18n.getLanguage();
  const L = (it,en) => lang==='en'?en:it;
  const action = (label, name, attrs='', cls='small') => btn(e(label),name,attrs,cls);
  const go = (view,label) => action(label,'go',`data-view="${view}"`);
  const date = context.date;
  const cursor = date && gameDay(ui.previewDate)!==null ? ui.previewDate : date;
  const preview = cursor && cursor!==date;
  const items = journal.overlayPlan.items;
  const pending = items.filter(item => !item.done);
  const seen = c.state.endings;
  const path = c.state.settings.personalContext ? [...ROUTE_ORDER,'bad1','bad2'] : ['bad1','bad2',...ROUTE_ORDER];
  const next = path.map(id=>ENDING_CARDS.find(r=>r.id===id)).find(r=>!seen[r.id]);
  const reading = ENDING_CARDS.find(r=>r.id===journal.position?.routeId);
  const selected = ENDING_CARDS.find(r=>r.id===context.route);
  const target = selected || reading || next;
  const step = reading && target===reading ? routeGuideSteps[reading.id]?.find(s=>s.id===journal.position.stepId) : null;
  const dateName = key => formatGameDate(key,lang);
  const summary = key => daySummary(extras.calendar,D.quests.quests,context,journal.quests,key);
  const rank = n => n===null ? '—' : e('Rango')+' '+n;
  const stats = [['Adachi',rank(context.adachiRank)],['Marie',rank(context.marieRank)],['New Game+',context.ngPlus===null?'—':e(context.ngPlus?'Sì':'No')]];
  const hero = `<header class="hero broadcast-hero">
    <img alt="" src="../content/assets/team.png">
    <div class="broadcast-copy"><span>${date?L('DATA NEL GIOCO','IN-GAME DATE'):'PERSONA 4 GOLDEN'}</span>
    <h1>${date ? dateName(date) : L('La tua seconda run','Your second playthrough')}</h1>
    ${date?`<dl class="home-run-stats">${stats.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`
    :`<div class="home-run-empty"><p>${L('Imposta la data del gioco per vedere le prossime scadenze.','Set your in-game date to see upcoming deadlines.')}</p></div>`}
    ${action(date?'Aggiorna data e ranghi':'Imposta la data della partita','home-context','',date?'small':'primary')}</div>
  </header>`;

  function eventCard(row) {
    const tag = ({hard_deadline:L('Scadenza','Deadline'),recommended:L('Anticipo consigliato','Planning target'),
      availability:L('Disponibilità','Available'),event:L('Evento','Event')})[row.dateKind] || L('Da ricordare','Reminder');
    return `<div class="home-run-reminder day-event ${row.severity}">
      <div class="event-label">${row.agendaGroup==='ongoing'?L('In corso','Ongoing'):tag} · ${dateName(row.focusDate)}</div>
      ${row.category==='lunch'?`<strong data-no-translate>${rawEsc(row['dish_'+lang])}</strong>
        <p class="menu-prompt" data-no-translate>${row.option}. ${rawEsc(row['answer_'+lang])}</p>`:`<strong>${e(row['title_'+lang])}</strong>`}
      <div class="desk-actions">${action('Cosa fare','calendar-detail',`data-id="${row.id}"`)}
      ${calendarPinControl(row,items,action)}</div>
    </div>`;
  }

  function week() {
    const days = weekFor(cursor,lang);
    const move = (delta,text) => btn(delta<0?'‹':'›','day-shift',
      `data-offset="${delta}" aria-label="${text}" title="${text}" ${previewDate(cursor,delta)===cursor?'disabled':''}`,'day-shift');
    const strip = days.map(({date:key,day,name})=>{
      const {onDate,opening}=summary(key);
      const mark = onDate.length ? 'event' : opening.length ? 'opening' : '';
      const label = dateName(key) + (mark==='event'?L(' · Evento',' · Event'):mark?L(' · Nuove quest',' · New quests'):'');
      return `<button data-action="day-preview" data-date="${key}" aria-label="${label}" title="${label}" aria-pressed="${cursor===key}" ${key===date?'aria-current="date"':''}>
        <span>${name}</span><b>${day}</b><i class="${mark}"></i></button>`;
    }).join('');
    const {onDate,opening,next} = summary(cursor);
    const first = onDate[0] || next;
    return `<section class="day-panel day-week">
      <div class="day-heading"><h2>${preview?L('Anteprima','Preview'):L('Oggi a Inaba','Today in Inaba')}</h2>
      ${action('Apri agenda','mastery-tab','data-value="today"')}</div>
      <div class="week-strip">${move(-7,L('Settimana precedente','Previous week'))}${strip}${move(7,L('Settimana successiva','Next week'))}</div>
      <div class="week-key"><span>${L('Evento','Event')}</span><span>${L('Nuove quest','New quests')}</span></div>
      ${preview?`<div class="preview-band"><strong>${dateName(cursor)}</strong>
        <div class="desk-actions">${action(L('Usa questa data','Set as game date'),'day-apply','','primary small')}
        ${action(L('Torna a oggi','Back to today'),'day-today')}</div></div>`:''}
      ${!onDate.length?`<p class="day-hint">${L('Nessun evento in agenda per il','No event listed for')} ${dateName(cursor)}.${first?' '+L('Tieni a mente','Keep in mind'):''}</p>`:''}
      ${first ? eventCard(first) : ''}
      ${onDate.slice(1).map(row=>action(row['title_'+lang],'calendar-detail',`data-id="${row.id}"`,'day-mini')).join('')}
      ${opening.length?`<div class="day-open"><h3>${L('Quest da verificare dal','Check quests from')} ${dateName(cursor)}</h3>
        <p>${L('Controlla i requisiti prima di cercare il personaggio.','Check prerequisites before looking for the quest giver.')}</p>
        ${opening.map(q=>`<button data-action="day-quest" data-id="${q.id}"><b>Q${String(q.id).padStart(2,'0')}</b><span>${rawEsc(gameQuestTitle(q.id,lang))}</span><span aria-hidden="true">→</span></button>`).join('')}</div>`:''}
    </section>`;
  }

  const track = `<section class="day-panel day-route" style="--path:${target?.color||'#ffdf09'}">
    <img class="day-portrait" alt="" src="../content/assets/${target?.artFile||'team.png'}">
    <span class="day-overline">${e(step?'Riprendi la lettura':selected?'Il percorso scelto nel diario':'Scegli il tuo prossimo finale')}</span>
    <h2>${e(target?.title||'Tutti i finali segnati come visti')}</h2>
    ${target?`<p>${step?e(step.title):e(target.decisiveDate)+' · '+L('Parti dal salvataggio ','Start from save ')+target.startCheckpoint}</p>`:''}
    <div class="desk-actions">${target?action(step?'Riprendi il percorso':'Apri il percorso guidato','go',`data-view="ending:${target.id}"`,'small primary'):''}${go('roadmap','Vedi tutti i finali')}</div>
  </section>`;
  const plan = `<section class="day-panel day-plan"><div class="day-heading"><h2>${e('La tua sessione')}</h2>
    <span class="day-total">${items.length-pending.length}/${items.length}</span></div>
    ${items.length ? items.slice(0,3).map(item=>`<label class="day-task"><input type="checkbox" data-plan-check="${rawEsc(item.id)}" ${item.done?'checked':''}>
      <span data-no-translate>${rawEsc(c.displayGoal(item))}</span></label>`).join('') :
      `<p>${L('Scegli una quest o un promemoria da tenere in vista mentre giochi.','Pick a quest or reminder to keep on screen while you play.')}</p>`}
    <div class="desk-actions">${go('plan',items.length?L('Apri la lista','Open list'):'Prepara la sessione')}
      ${items.length?action('Overlay','compact'):''}</div></section>`;
  const shortcuts = [
    ['expedition', L('Piani dei dungeon','Dungeon floors'),L('Trova nemici e materiali','Find Shadows and materials')],
    ['lunches',L('Ricettario dei bento','Boxed lunch recipes'),L('Scegli la risposta in cucina','Find the cooking option')],
    ['margaret',L('Fusioni di Margaret','Margaret’s fusions'),L('Cerca la ricetta per rango','Find a recipe by rank')]];
  return `<div class="daybook home-run-card">${hero}${c.steamBadge?.()||''}${deadlineBanner(c,date)}
    <div class="day-columns">${date?week():track}<div class="day-stack">${date?track:''}${plan}</div></div>
    <div class="day-links">${shortcuts.map(([id,title,sub])=>`<button data-nav="${id}"><strong>${title}</strong><span>${sub}</span><b aria-hidden="true">↗</b></button>`).join('')}</div></div>`;
}
