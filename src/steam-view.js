import {formatGameDate} from './play-context.js';
import {steamToday} from './steam-today.js';
import {gameQuestTitle} from './game-terms.js';
import {questCode} from './date-review.js';

const label=lang=>(it,en)=>lang==='en'?en:it;
const num=value=>String(value).padStart(2,'0');
const period=(code,lang)=> (lang==='en'
  ? ['Early morning','Morning','Lunchtime','Afternoon','After school','Evening']
  : ['Mattino presto','Mattina','Pausa pranzo','Pomeriggio','Dopo scuola','Sera'])[code]||'';
const when=(ms,lang)=>new Intl.DateTimeFormat(lang==='en'?'en-GB':'it-IT',
  {day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(ms);
const count=(row,value)=>Object.values(row.quests).filter(s=>s===value).length;
const detail=(row,lang)=>formatGameDate(row.date,lang)+' · '+period(row.phase,lang);

export function steamBadge(c,mini=false) {
  const b=c.profile(), sync=b.steam;
  const lang=c.i18n.getLanguage(), L=label(lang);
  if(!sync) return mini?'':`<button class="steam-link" data-no-translate data-nav="steam">
    <strong>Steam</strong><span>${L('Leggi giorno, ranghi e quest dal salvataggio','Read the date, ranks and quests from a save')}</span><b>${L('Collega','Connect')} →</b></button>`;
  const mode=sync.following?c.ui.syncStatus:'paused';
  const unavailable=mode==='unavailable'||mode==='older';
  const status=mode==='paused'?L('In pausa','Paused'):unavailable?L('Da controllare','Check save'):
    mode==='reading'?L('Lettura…','Reading…'):L('Collegato','Connected');
  const extra=sync.following && c.ui.newerSlot?L('Nuovo slot','Newer slot')+' '+num(c.ui.newerSlot):'';
  const headline=`Steam ${num(Number(sync.slot))} · ${status}`;
  if(mini)return `<button type="button" class="steam-mini" data-no-translate data-action="steam-jump">${headline} · ${extra||formatGameDate(b.playContext?.date,lang)} ↗</button>`;
  return `<button class="steam-link ${unavailable?'warning':''}" data-no-translate data-nav="steam">
    <strong>${headline}</strong><span>${extra||L('Quest in corso','Active quests')+' · '+count(b,'active')}</span>
    <b>${L('Cosa fare adesso','What to do now')} →</b></button>`;
}

export function steamGoal(c,id,fallback) {
  const b=c.profile();
  if(!b.steam?.following) return fallback;
  const L=label(c.i18n.getLanguage());
  const v=b.steam.inventory?.[id];
  const done=b.quests[id]==='done';
  const info=done ? L('✓ Quest conclusa su Steam','✓ Quest completed on Steam')
    : b.quests[id]==='active' && Number.isInteger(v) && v>=0 && v<=255 ?
      L('Nello zaino al salvataggio · ','In bag when saved · ')+v : '';
  return (info?'<small class="steam-goal" data-no-translate>'+info+'</small>':'')+(done?'':fallback);
}

export function inventoryNote(c,id) {
  const branch=c.profile(), v=branch.steam?.inventory?.[id];
  if(!branch.steam?.following || !Number.isInteger(v) || v<0 || v>255) return '';
  const lang=c.i18n.getLanguage(),L=label(lang),q=c.D.quests.quests.find(q=>q.id===+id);
  if(!q?.item) return '';
  return `<p class="steam-inventory" data-no-translate><b>${L('Inventario salvato','Saved inventory')} · ${v}</b> ${c.rawEsc(c.i18n.t(q.item.split(' ×')[0]))}
    <span>${L('Esclude gli oggetti già venduti o consegnati.','Excludes items already sold or handed in.')}</span></p>`;
}

export function steamView(c) {
  const {ui,profile,rawEsc:esc,i18n,state}=c;
  const lang=i18n.getLanguage(),L=label(lang), b=profile(), link=b.steam;
  const scan=ui.steamScan,slots=scan?.slots||[], current=slots.find(s=>s.key===link?.key);
  const slot=link?.following?current:slots[0];
  const paused=!link?.following;
  const old=ui.syncStatus==='older';
  const missing=!paused && !current;
  const btn=(text,action,attrs='',style='')=>`<button type="button" class="btn small ${style}" data-action="${action}" ${attrs}>${text}</button>`;
  const use=(s,copy=false)=>{
    const existing=Object.values(state.profiles).find(p=>p.steam?.key===s.key&&p.steam.following);
    if(link && !link.following && link.key===s.key && !existing && !link.edited)
      return btn(L('Riprendi sincronizzazione','Resume sync'),'steam-resume',`data-key="${s.key}"`,'primary');
    return btn(copy?L('Apri in un nuovo ramo','Open in a new branch'):existing?L('Vai al ramo','Open branch'):L('Segui slot ','Follow slot ')+num(s.slot),
      'steam-attach',`data-key="${s.key}" ${copy?'data-copy="true"':''}`,'primary');
  };
  const cell=(title,value)=>`<div><dt>${title}</dt><dd>${esc(value)}</dd></div>`;
  function summary(s){
    const time=Math.floor(s.seconds/3600)+'h '+num(Math.floor(s.seconds/60)%60)+'m';
    return `<dl class="steam-stats">
      ${cell(L('Quest concluse','Quests done'),count(s,'done')+'/69')}
      ${cell(L('In corso','Active'),count(s,'active'))}
      ${cell('Adachi',s.adachiRank+'/10')}${cell('Marie',s.marieRank+'/10')}
      ${cell('Margaret',s.margaretRank+'/10')}${cell(L('Volpe','Fox'),s.foxRank+'/10')}
      ${cell(L('Livello','Level'),s.level)}${cell(L('Tempo di gioco','Play time'),time)}</dl>`;
  }
  const header=`<header class="steam-hero"><div>
    <strong>STEAM · ${slot?L('SLOT ','SLOT ')+num(slot.slot)+(slot.clears?' · NG+':''):L('SINCRONIZZAZIONE','SYNC')}</strong>
    <h1>${slot?detail(slot,lang):L('Salvataggi Steam','Steam saves')}</h1>
    <p>${slot?L('Salvato il ','Saved ')+when(slot.modified,lang):L('Persona 4 Golden per Windows','Persona 4 Golden for Windows')}</p>
    </div><img src="../content/assets/teddie.png" alt=""></header>`;
  const action=btn(L('Aggiorna','Refresh'),'steam-refresh');
  const stop=btn(L('Metti in pausa','Pause sync'),'steam-pause');
  function connection(){
    if(!scan)return `<p>${L('Cerco gli slot Steam…','Checking Steam slots…')}</p>`;
    if(!slots.length||missing) return `<div class="steam-actions"><div><b>${missing?L('Slot collegato non disponibile','Linked slot unavailable'):L('Nessuno slot leggibile','No readable slots')}</b>
      <p>${L('Salva in uno slot normale su Steam, verifica che i file siano sul PC e aggiorna. Il diario conserva i dati precedenti.','Save in a normal Steam slot, make sure the files are on this PC and refresh. Your existing journal stays intact.')}</p></div>${action}${missing?stop:''}</div>`;
    if(!paused && old)return `<div class="steam-actions"><div><b>${L('Questo slot è tornato indietro o ha cambiato partita','This slot went backwards or changed playthrough')}</b>
      <p>${L('Ho mantenuto il ramo precedente. Apri la nuova situazione in un ramo separato.','Your previous branch is intact. Open the new save in a separate branch.')}</p></div>${use(slot,true)}${stop}</div>`;
    if(paused)return `<div class="steam-actions"><div><b>${L('Slot più recente su questo PC','Most recent slot on this PC')}</b>
      <p>${L('Scegli lo slot che stai giocando. Ogni slot ha un ramo dedicato. Il diario manuale resta disponibile.','Choose the slot you are playing. Each slot gets a dedicated branch. Your manual journal stays available.')}</p></div>${use(slot)}${action}</div>`;
    return `<div class="steam-actions"><div><b class="steam-live">● ${L('Sincronizzazione attiva','Sync on')}</b>
      <p>${L('Il diario segue questo slot dopo ogni salvataggio. Se carichi un altro slot, selezionalo qui.','The journal follows this slot after each save. If you load another slot, select it here.')}</p></div>${action}${stop}</div>`;
  }
  function otherSlots(){
    const choices=slots.filter(s=>s.key!==slot?.key);
    if(!choices.length)return '';
    return `<details class="steam-options" ${ui.newerSlot||missing||paused?'open':''}><summary>${L('Cambia slot','Switch slots')} · ${choices.length}</summary>
      ${choices.map(s=>`<div class="steam-option"><b>${scan.accounts>1?L('Profilo ','Profile ')+s.account+' · ':''}Slot ${num(s.slot)}${s.clears?' · NG+':''}</b>
      <span>${detail(s,lang)}<small>${when(s.modified,lang)} · ${count(s,'done')}/69 quest</small></span>${use(s)}</div>`).join('')}</details>`;
  }
  const active=!paused && !missing && !old;
  const activeQuests=active?Object.keys(b.quests).filter(id=>b.quests[id]==='active').map(Number):[];
  const toPin=activeQuests.filter(id=>!b.overlayPlan.items.some(item=>item.kind==='quest' && +item.ref===id));
  const inventory=activeQuests.filter(id=>slot.inventory[id]!==undefined);
  const plan=activeQuests.length?`<section class="steam-aims"><div class="steam-actions"><b>${L('Quest in corso','Active quests')} · ${activeQuests.length}</b>
    ${toPin.length?btn(L('Aggiungi alla sessione','Add to session')+' · '+toPin.length,'steam-plan','','primary'):''}${btn(L('Apri overlay','Open overlay'),'compact')}</div>
    ${inventory.length?`<details><summary>${L('Materiali nello zaino al salvataggio','Materials in your bag at save time')}</summary>
      ${inventory.map(id=>`<button data-action="steam-quest" data-id="${id}"><b>${questCode(id)}</b> ${esc(gameQuestTitle(id,lang))}<span>${slot.inventory[id]} × ${esc(i18n.t(c.D.quests.quests.find(q=>q.id===id).item.split(' ×')[0]))}</span></button>`).join('')}</details>`:''}</section>`:'';
  return `<div class="steam-board" data-no-translate>${header}
    ${slot?summary(slot):''}${connection()}
    ${scan?.skipped?`<p class="steam-warn">${L('Slot incompleti o non compatibili ignorati','Incomplete or unsupported slots skipped')} · ${scan.skipped}</p>`:''}
    ${ui.newerSlot && !paused?`<p class="steam-warn">${L('Salvataggio più recente nello slot ','Newer save in slot ')}${num(ui.newerSlot)}. ${L('Il ramo attivo non è cambiato.','Your active branch has not changed.')}</p>`:''}
    ${otherSlots()}
    ${active?steamToday(c,b.playContext,b.quests)+plan:''}
    <details class="steam-help"><summary>${L('Cosa legge e cosa resta manuale','What syncs and what stays manual')}</summary>
      <p>${L('Legge solo i file locali di Persona 4 Golden per Windows su Steam, formato a 64 bit in italiano o inglese. Non modifica il gioco. Un caricamento o i progressi prima di salvare non sono visibili.','Reads local 64-bit Persona 4 Golden Steam saves on Windows in English or Italian. The game is untouched. Loading a slot or playing without saving leaves no new snapshot.')}</p>
      <p>${L('Il controllo avviene ogni 8 secondi nel ramo attivo. Cambiare a mano data, ranghi o stato delle quest sospende il collegamento. Gli appunti, i contatori, i libri, la ricerca di Marie e Hollow Forest restano manuali.','Checks every 8 seconds in the active branch. Editing date, ranks or quest status pauses sync. Notes, counters, books, the search for Marie and Hollow Forest remain manual.')}</p>
    </details></div>`;
}
