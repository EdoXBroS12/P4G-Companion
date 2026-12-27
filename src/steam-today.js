import {gameDay, formatGameDate, questDate, relevantAdvice} from './play-context.js';
import {questCode} from './date-review.js';
import {deadlineRows} from './deadlines.js';
import {gameQuestTitle} from './game-terms.js';
import {questLinks} from './collection-model.js';

const byDate = (a,b) => a.day-b.day || a.id-b.id;

// A date is an invitation to check the NPC. It cannot establish attendance,
// whether a player accepted a request, or whether the hand-in is still possible.
export function steamPriorities(catalogue,calendar,context,states={},lang='it') {
  const today=gameDay(context?.date);
  if(today===null) return null;
  const lastDay=calendar.find(row=>row.id==='last-ordinary-free-time')?.eventDate;
  const afterFreeTime=gameDay(lastDay)!==null && today>gameDay(lastDay);
  const targets=deadlineRows(catalogue,states,context.date,lang).filter(row=>row.state!=='done');
  const current=targets.filter(t=>t.days>=0 && gameDay(t.opened)<=today)
    .sort((a,b)=>a.days-b.days || Number(b.state==='active')-Number(a.state==='active') ||
      a.blockers.length-b.blockers.length || a.id-b.id);
  const target=current[0];
  const nextTarget=targets.find(t=>t.days>=0 && gameDay(t.opened)>today);
  const past=targets.filter(t=>t.days<0);
  const active=[], check=[], prerequisites=[], future=[];
  for(const q of catalogue) {
    if(states[q.id]==='done' || target?.id===q.id || past.some(t=>t.id===q.id)) continue;
    const opened=questDate(q.available_from);
    const day=gameDay(opened);
    const row={id:q.id,opened,day};
    if(states[q.id]==='active') {active.push(row);continue;}
    if(day!==null && day>today) {future.push(row);continue;}
    const missing=questLinks(catalogue,q.id).before.map(link=>link.quest.id).filter(id=>states[id]!=='done');
    if(day===null || missing.length || q.prerequisites?.some(text=>!/^Q\d+ completata$/.test(text))) {
      prerequisites.push({...row,missing});
    } else check.push(row);
  }
  // An old recommended date is a reminder, never evidence of expiry.
  const next=future.sort(byDate).filter(row=>row.day===future[0].day);
  const advice=relevantAdvice(calendar,context,states,14).filter(r=>r.eventIn>=0 && r.eventIn<=14
    && !['quest-five-summer','twins-before-fog'].includes(r.id));
  const deadline=advice.find(r=>r.dateKind==='hard_deadline');
  const agenda=advice.filter(r=>r!==deadline).slice(0,deadline?2:3).sort((a,b)=>a.eventIn-b.eventIn);
  return {afterFreeTime,target,nextTarget,past,deadline,agenda,active:active.sort(byDate),check:check.sort(byDate).reverse(),prerequisites,next};
}

export function steamToday(c,context,states={}) {
  const lang=c.i18n.getLanguage(), esc=c.rawEsc;
  const L=(it,en)=>lang==='en'?en:it;
  const date=d=>formatGameDate(d,lang);
  const model=steamPriorities(c.D.quests.quests,c.extras.calendar,context,states,lang);
  if(!model) return '';
  const {afterFreeTime,target,nextTarget,past,deadline,agenda,active,check,prerequisites,next}=model;
  const title=id=>esc(gameQuestTitle(id,lang));
  const link=(id,body,cls='st-row')=>`<button type="button" class="${cls}" data-action="steam-quest" data-id="${id}">${body}</button>`;
  const jump=(mode,text)=>`<button type="button" data-action="cutoff-show" data-mode="${mode}" class="st-more">${text} →</button>`;
  const compact=row=>link(row.id,`<b>${questCode(row.id)}</b> <span>${title(row.id)}</span>
    ${row.missing?.length?`<small>${L('Controlla','Check')} ${row.missing.map(questCode).join(' · ')}</small>`:''}<i aria-hidden="true">↗</i>`);
  const fold=(label,list)=>list.length?`<details><summary>${label} <b>${list.length}</b></summary>${list.map(compact).join('')}</details>`:'';
  const event=(row,hard=row.dateKind==='hard_deadline')=>`<button type="button" class="st-event ${hard?'st-hard':''}" data-action="calendar-detail" data-id="${esc(row.id)}">
    <small>${hard?L('Scadenza','Deadline'):row.dateKind==='recommended'?L('Consiglio','Planning target'):L('Promemoria','Reminder')} · ${date(row.focusDate)}</small>
    <span>${row.category==='lunch'?esc(row['dish_'+lang])+' · '+row.option+'. '+esc(row['answer_'+lang]):esc(row['title_'+lang].replace(/^(?:\d{1,2} \p{L}+|\p{L}+ \d{1,2}):\s+/u,''))} <i aria-hidden="true">↗</i></span></button>`;
  const lead=active[0] || check[0];
  function questAdvice(row) {
    const q=c.D.quests.quests.find(item=>item.id===row.id);
    const txt=value=>esc(c.i18n.t(value));
    const hunt=q.enemy && q.dungeon && q.item;
    const hint=hunt ? [q.item,q.enemy,q.dungeon,q.floors].filter(Boolean).map(txt).join(' · ')
      : txt(q.objective);
    const saved=c.profile?.().steam?.inventory?.[row.id];
    const bag=hunt && states[row.id]==='active' && Number.isInteger(saved) && saved>=0 && saved<=255
      ? `<small class="st-active">${L('Nello zaino al salvataggio','In bag when saved')} · ${saved}</small>`:'';
    return compact(row)+`<p>${hint}</p>`+bag+(hunt?`<p><b>${L('Richiedente','Quest giver')}</b> · ${txt(q.npc)} · ${txt(q.location)}</p>`:'');
  }
  function priority() {
    if(afterFreeTime) return `<p>${L('Il tempo libero ordinario è finito. Per recuperare le quest controlla un salvataggio precedente.','Regular free time has ended. Check an earlier save to revisit quests.')}</p>`;
    if(!target) {
      if(lead) return questAdvice(lead);
      return `<p>${L('Nessuna consegna consigliata da anticipare per ora.','No hand-in target needs attention right now.')}</p>`;
    }
    const tip=target.state==='active' ? target.tip.replace(/^(?:Accetta |Accept |Start in )[^.]+\. /,'') : target.tip;
    const before=target.state!=='active' && target.blockers.length;
    return `<div class="st-by">${L('Consegna consigliata entro il ','Suggested hand-in by ')}<strong>${date(target.date)}</strong></div>
      ${link(target.id,`<b>${questCode(target.id)}</b><span>${title(target.id)}</span><i aria-hidden="true">↗</i>`,'st-row st-lead')}
      ${target.state==='active'?`<small class="st-active">${L('In corso','Active')}</small>`:''}
      ${before?`<p>${L('Prima controlla','Check first')} ${target.blockers.map(questCode).join(' · ')}</p>`:`<p>${esc(tip)}</p>`}`;
  }
  const opening=!afterFreeTime && next.length && next[0].day-gameDay(context.date)<=14
    ? link(next[0].id,`<small>${L('Verifica dal ','Check from ')}${date(next[0].opened)}</small><span>${questCode(next[0].id)} · ${title(next[0].id)} ↗</span>`,'st-event'):'';
  const taskTitle=afterFreeTime?L('Tempo libero','Free time'):target?L('Quest da anticipare','Plan this quest'):active.length?L('Riprendi una quest','Resume a quest'):L('Da verificare','To check');
  return `<section class="steam-today" data-no-translate>
    <div class="st-heading"><h2>${L('Cosa fare adesso','What to do now')}</h2><strong>${date(context.date)}</strong></div>
    <div class="st-grid">
      <article><h3>${taskTitle}</h3>${priority()}
        ${!target && nextTarget && !afterFreeTime?link(nextTarget.id,`<b>${questCode(nextTarget.id)}</b> <span><strong>${title(nextTarget.id)}</strong><br>${L('Verifica dal ','Check from ')}${date(nextTarget.opened)} · ${L('consegna consigliata entro il ','suggested hand-in by ')}${date(nextTarget.date)}</span>`,'st-row st-next'):''}
        ${jump('quests',L('Scadenze e prerequisiti','Deadlines and prerequisites'))}</article>
      <article><h3>${L('Da oggi ai prossimi 14 giorni','Today and the next 14 days')}</h3>
        ${deadline?event(deadline,true):''}${agenda.map(row=>event(row)).join('')}
        ${opening}
        ${!opening&&!deadline&&!agenda.length?`<p>${L('Nessun promemoria in questo intervallo.','No reminders for this period.')}</p>`:''}
        ${jump('story',L('Tutti gli eventi','All events'))}</article>
    </div>
    ${afterFreeTime?'':`<div class="st-list">
      <p>${L('La data indica quando iniziare a cercare il personaggio. Meteo, storia e requisiti possono rinviare la quest.','Dates tell you when to start looking for each quest giver. Weather, story progress and requirements can delay a quest.')}</p>
      ${fold(L('In corso','Active'),target?active:active.slice(1))}
      ${fold(L('Data consigliata superata · ricontrolla il personaggio','Past target · check the quest giver again'),past)}
      ${fold(L('Altre quest da verificare','Other quests to check'),target||active.length?check:check.slice(1))}
      ${fold(L('Controlla prima i requisiti','Check prerequisites first'),prerequisites)}
      ${next.length>(opening?1:0)?fold(L('Nuove richieste dal ','New requests from ')+date(next[0].opened),opening?next.slice(1):next):''}
    </div>`}
  </section>`;
}
