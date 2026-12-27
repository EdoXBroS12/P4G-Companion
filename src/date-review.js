import {gameDay, matchesConditions, formatGameDate} from './play-context.js';
import {gameQuestTitle} from './game-terms.js';
import {crossedDeadlines} from './deadlines.js';

// A reminder is about the in-game day, never the system clock. These two
// calendar cards are superseded here by individual quest records.
const grouped = new Set(['quest-five-summer','twins-before-fog']);
export const questCode = id => 'Q'+String(id).padStart(2,'0');
export function storyDates(calendar,context,states) {
  return calendar.filter(r => ['hard_deadline','event','recommended'].includes(r.dateKind)
    && r.category!=='lunch' && !grouped.has(r.id) && matchesConditions(r,context,states))
    .flatMap(row => [row.eventDate,...(row.followUpDates||[])].map(date=>({date,row})))
    .filter(x=>gameDay(x.date)!==null).sort((a,b)=>gameDay(a.date)-gameDay(b.date));
}

export function reviewDates(quests,calendar,states,from,proposed,lang) {
  const a=gameDay(from), b=gameDay(proposed.date);
  if(a===null || b===null || b<=a) return [];
  const checks=new Map();
  function add(date,type,value) {
    if(!checks.has(date)) checks.set(date,{date,quests:[],events:[]});
    checks.get(date)[type].push(value);
  }
  for(const q of crossedDeadlines(quests,states,from,proposed.date,lang)) add(q.date,'quests',q);
  for(const {date,row} of storyDates(calendar,proposed,states)) {
    if(gameDay(date)>=a && gameDay(date)<b) add(date,'events',row);
  }
  return [...checks.values()].sort((x,y)=>gameDay(x.date)-gameDay(y.date));
}

export function dateReviewBody(groups,from,to,lang,esc) {
  const L=(it,en)=>lang==='en'?en:it, fmt=d=>formatGameDate(d,lang);
  const items=groups.map(g=>`<li><strong>${fmt(g.date)}</strong>
    ${g.quests.length?`<div><b>${L('Consegna consigliata','Suggested hand-in')}</b>${g.quests.map(q=>`<details><summary>${questCode(q.id)} · ${esc(gameQuestTitle(q.id,lang))}</summary><p>${esc(q.tip)}</p></details>`).join('')}</div>`:''}
    ${g.events.map(r=>`<div>${esc(r['title_'+lang])}</div>`).join('')}</li>`).join('');
  return `<section class="review-dates" data-no-translate>
    <div class="review-span">${fmt(from)} <span aria-hidden="true">→</span> ${fmt(to)}</div>
    <p>${L('Tra le due date ci sono promemoria da controllare. Se li hai già gestiti nel gioco, puoi proseguire.','Check these reminders between the two dates. If you already took care of them in the game, you can continue.')}</p>
    <ol>${items}</ol>
    <p class="review-help">${L('La conferma aggiorna il diario dell’app. Le spunte e il salvataggio del gioco restano invariati.','Confirming updates your journal in the app. Your checkmarks and game save stay as they are.')}</p>
    <div class="review-actions"><button class="btn primary" data-action="close-modal">${L('Torna indietro','Go back')}</button>
      <button class="btn" data-action="date-confirm">${L('Aggiorna al ','Set date to ')}${fmt(to)}</button></div>
  </section>`;
}
