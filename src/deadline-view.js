import {gameDay,formatGameDate,ensurePlayContext} from './play-context.js';
import {gameQuestTitle} from './game-terms.js';
import {deadlineRows} from './deadlines.js';
import {questCode,storyDates} from './date-review.js';

const tr = lang => (it,en) => lang==='en'?en:it;

function distance(days,lang) {
  const L=tr(lang);
  if(days===null) return '';
  if(days<0) return L('Data superata · verifica','Date passed · check');
  if(days===0) return L('Oggi','Today');
  if(days===1) return L('Domani','Tomorrow');
  return L('Tra '+days+' giorni','In '+days+' days');
}

export function deadlineHint(c,id) {
  const branch=c.profile(), lang=c.i18n.getLanguage(), L=tr(lang);
  const quests=c.D.quests.quests;
  const quest=quests.find(q=>q.id===Number(id));
  if(!quest?.deadline || branch.quests[id]==='done') return '';
  const row=deadlineRows(quests,branch.quests,branch.playContext?.date,lang).find(q=>q.id===quest.id);
  if(!row) return '';
  const date=formatGameDate(row.date,lang);
  const summary=row.days!==null && row.days<0?L('Ricontrolla il personaggio','Check the quest giver again'):
      L('Consegna consigliata · ','Suggested hand-in · ')+date;
  const before=row.blockers.length && row.state!=='active' ? L('Prima completa ','First complete ')+row.blockers.map(questCode).join(' · ')+' · ' : '';
  return `<details class="deadline-hint" data-no-translate><summary>${summary}</summary><p>${before}${c.rawEsc(row.tip)}</p></details>`;
}

export function deadlineBanner(c,date) {
  if(!date) return '';
  const lang=c.i18n.getLanguage(), L=tr(lang), states=c.profile().quests;
  const rows=deadlineRows(c.D.quests.quests,states,date,lang).filter(r=>r.state!=='done' && r.days!==null && r.days>=0 && r.days<=14);
  if(!rows.length) return '';
  return `<button type="button" class="cutoff-banner" data-no-translate data-action="cutoff-show" data-mode="quests">
    <strong>${formatGameDate(rows[0].date,lang)}</strong>
    <span>${L('Consegna consigliata','Suggested hand-in')} · ${rows.map(r=>questCode(r.id)).join(' · ')}</span>
    <b>${L('Vedi requisiti','View requirements')} →</b></button>`;
}

export function deadlineView(c) {
  const {ui,profile,D,extras,rawEsc:esc,i18n}=c;
  const lang=i18n.getLanguage(), L=tr(lang);
  const branch=profile(), ctx=ensurePlayContext(branch), today=gameDay(ctx.date);
  const rows=deadlineRows(D.quests.quests,branch.quests,ctx.date,lang);
  const fmt=d=>formatGameDate(d,lang);
  const done=rows.filter(q=>q.state==='done').length;
  const isStory=ui.deadlineMode==='story';
  const open=(id,body,cls='cutoff-open')=>`<button type="button" class="${cls}" data-action="cutoff-quest" data-id="${id}" aria-label="${questCode(id)} · ${esc(gameQuestTitle(id,lang))}">${body}</button>`;
  function pin(kind,ref) {
    const current=branch.overlayPlan.items.find(i=>i.kind===kind && i.ref===String(ref));
    return current ? `<button class="btn small" data-nav="plan">${L('Nella sessione','In session')} ↗</button>` :
      `<button type="button" class="btn small" data-action="${kind==='quest'?'plan-suggest':'calendar-pin'}" data-plan-kind="quest" data-plan-ref="${ref}" data-id="${ref}">+ ${L('Sessione','Session')}</button>`;
  }
  function card(row) {
    const finished=row.state==='done', started=row.state==='active';
    const wait=today!==null && gameDay(row.opened)>today;
    const label=finished?L('✓ Consegnata','✓ Handed in'):started?L('In corso','Active'):wait?L('In arrivo','Upcoming'):
      row.blockers.length?L('Prerequisiti','Prerequisites'):L('Da verificare','To check');
    const status=finished?'finished':started?'active':wait?'later':'';
    return `<article class="cutoff-entry ${status}">
      <div class="cutoff-top">${open(row.id,`<b>${questCode(row.id)}</b> ${esc(gameQuestTitle(row.id,lang))}`)}
        <span class="cutoff-state">${label}</span></div>
      ${!finished?`<p>${esc(row.tip)}</p>`:''}
      ${!finished && !started && row.blockers.length?`<div class="cutoff-req">${L('Da spuntare prima','Check off first')} ${row.blockers.map(id=>open(id,questCode(id),'cutoff-node')).join('')}</div>`:''}
      <div class="cutoff-bottom"><span>${L('Verifica dal ','Check from ')}${fmt(row.opened)}</span>
        <div>${finished?'':pin('quest',row.id)}${open(row.id,L('Apri quest','Open quest')+' →','btn small')}</div></div>
    </article>`;
  }
  function chains() {
    const chip=id=>open(id,(branch.quests[id]==='done'?'✓ ':'')+questCode(id),'cutoff-node'+(branch.quests[id]==='done'?' ticked':''));
    return `<div class="twin-tree">
      <div>${chip(30)}<span>→</span>${chip(35)}<span>→</span>${chip(36)}<span>→</span>${chip(52)}</div>
      <div>${chip(30)}<span>→</span>${chip(43)}</div>
      <div>${chip(43)}<span>+</span>${chip(52)}<span>→</span>${chip(53)}</div>
    </div>`;
  }
  function group(id,title) {
    const matches=rows.filter(q=>q.date===id), openRows=matches.filter(q=>q.state!=='done');
    const closed=matches.filter(q=>q.state==='done');
    const when=openRows.length?distance(matches[0].days,lang):L('✓ Completato','✓ Complete');
    const then=matches[0].days;
    return `<section class="cutoff-section">
      <div class="cutoff-section-title"><div><small>${title}</small><h2>${fmt(id)}</h2></div>
      <span class="cutoff-when ${then!==null && then<=14 && openRows.length?'close':''}">${when}</span></div>
      ${matches.length>1?chains():''}
      ${then!==null && then<0 && openRows.length?`<p class="cutoff-late">${L('Prova a cercare di nuovo il personaggio. La data consigliata è passata, ma la quest potrebbe essere ancora disponibile.','Look for the quest giver again. The planning date has passed, but the quest may still be available.')}</p>`:''}
      ${openRows.map(card).join('')}
      ${closed.length?`<details class="cutoff-done"><summary>${L('Consegnate','Handed in')} · ${closed.length}</summary>${closed.map(card).join('')}</details>`:''}
    </section>`;
  }
  function calendar() {
    const all=storyDates(extras.calendar,ctx,branch.quests);
    const future=all.filter(x=>today===null||gameDay(x.date)>=today);
    const past=all.filter(x=>today!==null&&gameDay(x.date)<today);
    function line({date,row}) {
      const kind=row.dateKind;
      const label=kind==='hard_deadline'?L('Scadenza','Deadline'):kind==='recommended'?L('Consiglio','Planning target'):L('Evento','Event');
      return `<article class="cutoff-moment ${kind}">
        <div><time>${fmt(date)}</time><small>${label}</small></div>
        <button data-action="calendar-detail" data-id="${row.id}">${esc(row['title_'+lang])} <b>↗</b></button>
        ${pin('calendar',row.id)}</article>`;
    }
    return `<p class="cutoff-note">${L('Vedi le date legate al percorso, ai ranghi e alle spunte del ramo attivo. Apri un evento per le istruzioni. Per le serate di cucina usa il ricettario.','Dates reflect your current route, ranks and checkmarks. Open an event for instructions. See Boxed lunches for cooking nights.')}</p>
      <div class="cutoff-timeline">${future.length?future.map(line).join(''):`<p>${L('Nessun altro evento in agenda.','No more events scheduled.')}</p>`}
      ${past.length?`<details class="cutoff-done"><summary>${L('Date precedenti','Earlier dates')} · ${past.length}</summary>${past.map(line).join('')}</details>`:''}</div>`;
  }
  const dates=[...new Set(rows.map(q=>q.date))].sort((a,b)=>gameDay(a)-gameDay(b));
  const groups=dates.map((d,i)=>group(d,i===0?L('Prima delle vacanze','Before summer break'):L('Le gemelle','The twins')));
  if(today!==null && gameDay(dates[0])<today && rows.some(q=>q.date===dates[1] && q.state!=='done')) groups.reverse();
  return `<div class="cutoffs" data-no-translate>
    <header class="cutoff-head">
      <div><small>INABA · ${ctx.date?fmt(ctx.date):L('DIARIO','JOURNAL')}</small><h1>${L('Scadenze','Deadlines')}</h1>
      <button class="btn small" data-action="home-context">${ctx.date?L('Aggiorna la data','Update date'):L('Imposta la data','Set game date')} →</button></div>
      <img src="../content/assets/teddie.png" alt="">
    </header>
    <div class="cutoff-tabs"><button data-action="cutoff-show" data-mode="quests" aria-pressed="${!isStory}">${L('Quest a rischio','At-risk quests')} <b>${done}/${rows.length}</b></button>
      <button data-action="cutoff-show" data-mode="story" aria-pressed="${isStory}">${L('Storia ed eventi','Story and events')}</button></div>
    ${isStory?calendar():`<p class="cutoff-note">${L('Le date grandi indicano quando conviene aver già consegnato le quest. «Verifica dal» indica quando iniziare a cercare il personaggio. Seleziona un codice per aprire i dettagli.','The large dates are suggested hand-in targets. “Check from” is when to start looking for the quest giver. Select a quest code for details.')}</p>
      <div class="cutoff-grid">${groups.join('')}</div>`}
  </div>`;
}

export function deadlineAppendix(quests,language,esc) {
  const L=tr(language);
  const rows=deadlineRows(quests,{},null,language);
  const intro=L('Le date in grassetto sono obiettivi prudenziali per la consegna. L’effettiva presenza dei personaggi può variare. Se superi una data, torna a cercarli.','The dates in bold are suggested hand-in targets. Quest giver availability varies. If you miss a date, check again.');
  return `<article class="pub-sheet" style="--pub-accent:#d8ad00"><header class="pub-head pub-mascot"><div><small>PERSONA 4 GOLDEN · ${language.toUpperCase()}</small><h2>${L('Quest a rischio','At-risk quests')}</h2></div><img src="../content/assets/teddie.png" alt=""></header>
  <div class="pub-blocks"><div class="pub-block"><p>${intro}</p></div>${rows.map(q=>`<div class="pub-block"><h3>□ ${formatGameDate(q.date,language)} · ${questCode(q.id)} · ${esc(gameQuestTitle(q.id,language))}</h3>
    <p>${L('Verifica dal ','Check from ')}${formatGameDate(q.opened,language)}${q.prerequisites.length?' · '+L('Prima completa ','First complete ')+q.prerequisites.map(questCode).join(' + '):''}</p>
    <p>${esc(q.tip)}</p></div>`).join('')}</div></article>`;
}
