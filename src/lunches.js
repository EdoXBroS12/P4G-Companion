import {gameDay, formatGameDate, ensurePlayContext} from './play-context.js';
import {calendarPinControl} from './overlay-plan.js';

export function lunchList(calendar, journal, filter, guest) {
  const today = gameDay(journal.playContext?.date);
  const all = calendar.filter(row => row.category==='lunch').sort((a,b)=>gameDay(a.eventDate)-gameDay(b.eventDate));
  const made = row => journal.checks['lunch:'+row.id] === true;
  const upcoming = row => today===null || gameDay(row.eventDate)>=today;
  const visible = all.filter(row => {
    if (guest && !row.guests.includes(guest)) return false;
    if (filter==='next') return upcoming(row) && !made(row);
    if (filter==='made') return made(row);
    return true;
  });
  return {all, visible, made, upcoming, count:all.filter(made).length};
}

export function lunchesView({extras,ui,profile,rawEsc,e,btn,i18n}) {
  const language=i18n.getLanguage();
  const L=(it,en)=>language==='it'?it:en;
  const journal=profile();
  const date=ensurePlayContext(journal).date;
  const filter=ui.lunchFilter || 'all';
  const {all,visible,made,upcoming,count}=lunchList(extras.calendar,journal,filter,ui.lunchGuest);
  const guests=[...new Set(all.flatMap(row=>row.guests))].sort();
  const action=(label,name,attrs='',cls='small')=>btn(e(label),name,attrs,cls);
  const guestOptions=guests.map(name=>`<option value="${rawEsc(name)}" ${ui.lunchGuest===name?'selected':''}>${rawEsc(name)}</option>`).join('');
  const tab=(id,label)=>`<button data-action="lunch-filter" data-value="${id}" aria-pressed="${filter===id}">${label}</button>`;
  function recipe(row) {
    const name=key=>rawEsc(row[key+'_'+language]);
    const flag = made(row) ? 'made' : date===row.eventDate?'tonight':!upcoming(row)?'past':'';
    const note = {tonight:L('Stasera','Tonight'),past:L('Data passata','Past date'),made:L('Preparato','Made')}[flag];
    const caution = row.rescue ? L('Prima controlla di aver salvato ','Check that you have rescued ')+rawEsc(row.rescue)+'.' : '';
    return `<article id="${row.id}" class="recipe day-panel ${flag}">
      <div class="day-heading"><span class="recipe-date">${formatGameDate(row.eventDate,language)}</span>${note?`<span class="recipe-flag">${note}</span>`:''}</div>
      <h2 data-no-translate>${name('dish')}</h2>
      <div class="recipe-answer"><b>${row.option}</b><strong data-no-translate>${name('answer')}</strong></div>
      <p>${L('Risultato perfetto','Perfect result')}<br><strong data-no-translate>${name('result')}</strong></p>
      ${row.guests.length?`<p>${L('Piace a','Liked by')} <b>${rawEsc(row.guests.join(', '))}</b></p>`:''}
      ${caution?`<p class="recipe-caution">${caution}</p>`:''}
      <div class="recipe-foot"><label><input type="checkbox" data-lunch="${row.id}" ${made(row)?'checked':''}>${L('Riuscito alla perfezione','Perfectly made')}</label>
      ${calendarPinControl(row,journal.overlayPlan.items,action)}</div></article>`;
  }
  return `<section class="daybook lunch-book">
    <header class="cook-header">
      <img src="../content/assets/teddie.png" alt="Teddie">
      <div><span class="day-overline">${L('CASA DOJIMA · SERA','DOJIMA RESIDENCE · EVENING')}</span>
      <h1>${L('Ricette dei bento','Boxed lunch recipes')}</h1>
      <p>${L('Controlla il frigo e scegli la risposta indicata. Cucinare occupa la serata. Il giorno dopo puoi invitare un amico a pranzo.','Check the fridge and choose the option shown. Cooking takes the evening. You can invite a friend to lunch the next day.')}</p></div>
      <div class="cook-counter"><strong>${count}<small>${count<=5?' / 5':' ✓'}</small></strong><span>${L('Cucina sopraffina','Cooking With Gas')}</span>
      <progress value="${Math.min(5,count)}" max="5" aria-label="${L('Pranzi perfetti','Perfect lunches')}"></progress></div>
    </header>
    <p class="cook-help">${L('Per il trofeo prepara cinque pranzi perfetti nella stessa partita. Spunta la ricetta quando il gioco conferma il risultato. Il conteggio vale per questo ramo del diario.','For the trophy, make five perfect lunches in one playthrough. Tick a dish when the game confirms the perfect result. This log belongs to this journal branch.')}</p>
    <div class="lunch-tools"><div>${tab('all',L('Tutte','All'))}${tab('next',L('Da preparare','Upcoming'))}${tab('made',L('Riuscite','Perfect'))}</div>
    <label for="lunch-guest">${L('Invita','Invite')}<select id="lunch-guest"><option value="">${L('Tutti','Anyone')}</option>${guestOptions}</select></label></div>
    ${!date && filter==='next'?`<p>${L('Imposta la data del gioco per escludere le serate passate.','Set the game date to exclude past evenings.')} ${action('Imposta la data della partita','home-context')}</p>`:''}
    ${visible.length?`<div class="recipe-grid">${visible.map(recipe).join('')}</div>`:
      `<div class="day-panel"><p>${L('Nessuna ricetta con questi filtri.','No recipes match these filters.')}</p>${action(L('Mostra tutte','Show all'),'lunch-reset')}</div>`}
  </section>`;
}

export function lunchAppendix(calendar, language, escape) {
  const rows=calendar.filter(row=>row.category==='lunch');
  if (!rows.length) return '';
  const L=(it,en)=>language==='it'?it:en;
  const intro=L('Controlla il frigo a casa Dojima la sera indicata. Per il trofeo prepara cinque pranzi perfetti nella stessa partita. Il numero indica la posizione della risposta.',
    'Check the fridge at the Dojima residence on the evening shown. Make five perfect lunches in one playthrough for the trophy. The number gives the menu position.');
  const blocks=rows.map(row=>{
    const value=key=>escape(row[key+'_'+language]);
    const rescue=row.rescue?L(' · Prima salva ',' · Rescue first — ')+escape(row.rescue):'';
    const guests=row.guests.length?' · '+L('Piace a ','Liked by ')+escape(row.guests.join(', ')):'';
    return `<div class="pub-block"><h3>□ ${formatGameDate(row.eventDate,language)} · ${value('dish')}${rescue}</h3><p class="pub-choice">${row.option}. ${value('answer')}</p><p>${value('result')}${guests}</p></div>`;
  });
  return `<article class="pub-sheet" style="--pub-accent:#d8ad00"><header class="pub-head pub-mascot"><div><small>PERSONA 4 GOLDEN · ${language.toUpperCase()}</small><h2>${L('Ricette dei bento','Boxed lunch recipes')}</h2></div><img src="../content/assets/teddie.png" alt=""></header>
  <div class="pub-blocks"><div class="pub-block"><p>${intro}</p></div>${blocks.join('')}</div></article>`;
}
