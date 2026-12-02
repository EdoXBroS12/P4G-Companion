import { ENDING_CARDS, QUEST_PERIOD_GROUPS, ROUTE_ORDER } from './content-map.js';
import { ensurePlayContext, formatGameDate, relevantAdvice } from './play-context.js';

import { normalizeCollection, searchCollection, questLinks } from './collection-model.js';
import { calendarPinControl } from './overlay-plan.js';

export const QUEST_PAGE_SIZE = 12;
export function questPage(rows, index = 0) {
  const pages = Math.max(1, Math.ceil(rows.length / QUEST_PAGE_SIZE));
  const page = Math.max(0, Math.min(pages - 1, Number.isFinite(index) ? Math.trunc(index) : 0));
  return { items: rows.slice(page * QUEST_PAGE_SIZE, (page + 1) * QUEST_PAGE_SIZE), page, pages,
    first: rows.length ? page * QUEST_PAGE_SIZE + 1 : 0, last: Math.min(rows.length, (page + 1) * QUEST_PAGE_SIZE), total: rows.length };
}

export function createWorkspaceViews(c) {
  const { D, ui, e, rawEsc, btn, hero, profile, notes, i18n, extras } = c;
  const action = (text, name, extra = '', cls = '') => btn(e(text), name, extra, cls);
  const field = (label, body, id) => `<label class="desk-field" ${id ? `for="${id}"` : ''}><span>${e(label)}</span>${body}</label>`;
  const statusOptions = selected => [['todo','Da accettare / verificare'],['active','In corso'],['done','Completata']].map(([id,text]) => `<option value="${id}" ${selected===id?'selected':''}>${e(text)}</option>`).join('');
  function homeRunStatus(context) {
    const journal = profile();
    const lang = i18n.getLanguage();
    const rank = value => value === null ? e('Da verificare') : e('Rango') + ' ' + value;
    const heading = `<div class="home-run-heading"><div><p class="eyebrow">${e('PARTITA CORRENTE · RAMO DEL DIARIO')}</p><h2>${e('Stato della tua partita')}</h2></div><span class="home-run-branch" data-no-translate>${rawEsc(journal.name)}</span></div>`;
    if (!context.date) {
      return `<article class="panel home-run-card desk-run-status">${heading}<div class="home-run-empty">
        <h3>${e('Data della partita non impostata')}</h3>
        <p>${e('Inserisci la data che vedi nel gioco per sapere cosa fare nei prossimi giorni.')}</p>
        ${action('Imposta la data della partita','home-context','','primary')}
      </div></article>`;
    }
    const route = ENDING_CARDS.find(card => card.id === context.route);
    const stats = [
      ['Percorso obiettivo', e(route?.title || 'Da scegliere')],
      ['Adachi · rango', rank(context.adachiRank)],
      ['Marie · rango', rank(context.marieRank)],
      ['New Game+', e(context.ngPlus === null ? 'Da verificare' : context.ngPlus ? 'Sì' : 'No')],
    ];
    const [advice] = relevantAdvice(extras.calendar, context, journal.quests);
    let reminder = `<p class="home-run-note">${e('Nessun promemoria prioritario per questa data e questo percorso.')}</p>`;
    if (advice) {
      const kind = advice.agendaGroup === 'planning' ? 'Da preparare in anticipo' : ({
        hard_deadline: 'Scadenza verificata', recommended: 'Anticipo consigliato', event: 'Evento', availability: 'Disponibilità',
      })[advice.dateKind] || 'Promemoria';
      const date = formatGameDate(advice.focusDate || advice.eventDate, lang);
      reminder = `<div class="home-run-reminder">
        <span>${e(kind)}${date ? ' · ' + rawEsc(date) : ''}</span>
        <strong>${rawEsc(advice['title_' + lang])}</strong>
        <div class="desk-actions">${action('Cosa fare','calendar-detail',`data-id="${rawEsc(advice.id)}"`,'small')}${calendarPinControl(advice, journal.overlayPlan?.items || [], action)}</div>
      </div>`;
    }
    return `<article class="panel home-run-card desk-run-status">${heading}
      <div class="home-run-date"><span>${e('Data nel gioco')}</span><strong>${rawEsc(formatGameDate(context.date,lang))}</strong></div>
      <dl class="home-run-stats">${stats.map(([label,value]) => `<div><dt>${e(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${reminder}
      <div class="desk-actions">${action('Aggiorna data e ranghi','home-context','','primary')}${action('Apri agenda','mastery-tab','data-value="today"','small')}</div>
    </article>`;
  }
  function home() {
    const seen = c.state.endings;
    const order = c.state.settings.personalContext ? [...ROUTE_ORDER,'bad1','bad2'] : ['bad1','bad2',...ROUTE_ORDER];
    const next = order.map(id=>ENDING_CARDS.find(r=>r.id===id)).find(r=>!seen[r.id]);
    const reading = ENDING_CARDS.find(r=>r.id===profile().position?.routeId);
    const context = ensurePlayContext(profile());
    const selected = ENDING_CARDS.find(card => card.id === context.route);
    const target = selected || reading || next;
    const resume = reading && reading.id === target?.id;
    const items = profile().overlayPlan?.items || [];
    return hero('La tua seconda run,\nun passo alla volta.','Scegli una guida da seguire oppure prepara gli obiettivi da tenere accanto al gioco.','team.png','PERSONA 4 GOLDEN') + `
      <section class="desk-home-actions">
        <article class="desk-feature desk-feature-route" style="--channel:${target?.color || '#ffdf09'}"><span class="desk-kicker">01 · ${e('SEGUI UNA GUIDA')}</span><h2>${e(resume?'Riprendi la lettura':selected?'Il percorso scelto nel diario':'Scegli il tuo prossimo finale')}</h2><h3>${e(target?.title || 'Tutti i finali segnati come visti')}</h3><p>${e('Istruzioni in ordine, risposte da riconoscere e salvataggi da conservare.')}</p><div class="desk-actions">${target?action(resume?'Riprendi il percorso':'Apri il percorso guidato','go',`data-view="ending:${target.id}"`,'primary'):''}${action('Vedi tutti i finali','go','data-view="roadmap"')}</div></article>
        <article class="desk-feature desk-feature-plan"><span class="desk-kicker">02 · ${e('PREPARA LA SESSIONE')}</span><h2>${e('Che cosa vuoi fare oggi?')}</h2><p>${e('Aggiungi quest, tappe della guida o promemoria. Nell’overlay vedrai soltanto la lista che scegli.')}</p><div class="desk-inline-stat"><strong>${items.filter(v=>!v.done).length}</strong><span>${e('obiettivi ancora da spuntare')}</span></div><div class="desk-actions">${action('Prepara la sessione','go','data-view="plan"','primary')}</div></article>
      </section>
      ${homeRunStatus(context)}
      <section class="desk-progress"><h2>${e('Il tuo diario')}</h2><p><strong>${Object.values(seen).filter(Boolean).length}/7</strong> ${e('finali visti')} <span aria-hidden="true">·</span> <strong>${Object.values(profile().quests).filter(s=>s==='done').length}/69</strong> ${e('quest completate nel diario')}</p><p class="small">${e('Selezionato:')} <strong data-no-translate>${rawEsc(profile().name)}</strong> · ${e('Aggiorni tu le spunte dopo aver controllato il gioco.')}</p></section>
      <section class="desk-directory" aria-label="${e('Altri strumenti')}">${[['quests','▦','Quest secondarie','NPC, materiali, scadenze e catene.'],['margaret','✦','Fusioni di Margaret','Richieste per rango e calcolatore.'],['saves','▣','Salvataggi','Quando salvare e quale slot ricaricare.']].map(([view,icon,title,text])=>`<button data-nav="${view}"><span class="desk-channel-icon" aria-hidden="true">${icon}</span><span><strong>${e(title)}</strong><small>${e(text)}</small></span><span aria-hidden="true">→</span></button>`).join('')}</section>
      `;
  }
  function quests() {
    const pool = D.quests.quests.filter(q => (ui.questPeriod === 'all' || q.period === ui.questPeriod) && (ui.questStatus === 'all' || (profile().quests[q.id] || 'todo') === ui.questStatus));
    const rows = ui.questSearch.trim() ? searchCollection(normalizeCollection(pool, { t: i18n.t }), ui.questSearch) : pool;
    const p = questPage(rows,ui.questPage); ui.questPage=p.page;
    const pager = () => `<nav class="desk-pager" aria-label="${e('Pagine delle quest')}">${action('← Precedenti','quest-page',`data-value="${p.page-1}" ${p.page===0?'disabled':''}`)}<span>${p.first}–${p.last} ${e('di')} ${p.total}</span>${action('Successive →','quest-page',`data-value="${p.page+1}" ${p.page===p.pages-1?'disabled':''}`)}</nav>`;
    return hero('Quest secondarie','Trova una richiesta, apri i dettagli e aggiorna lo stato dopo averla consegnata nel gioco.','team.png','RICHIESTE DI INABA') + `
      <section class="desk-page-body"><div class="desk-howto"><span><b>1</b>${e('Scegli periodo o cerca')}</span><span><b>2</b>${e('Apri la richiesta')}</span><span><b>3</b>${e('Consegna e aggiorna il diario')}</span></div>
      <div class="filters desk-quest-filters">${field('Periodo',`<select id="quest-period"><option value="all">${e('Tutti i periodi')}</option>${QUEST_PERIOD_GROUPS.map(p=>`<option value="${p.id}" ${ui.questPeriod===p.id?'selected':''}>${e(p.title)}</option>`).join('')}</select>`,'quest-period')}${field('Stato nel diario',`<select id="quest-status"><option value="all">${e('Tutti gli stati')}</option>${statusOptions(ui.questStatus)}</select>`,'quest-status')}${field('Cerca una quest',`<input id="quest-search" type="search" value="${rawEsc(ui.questSearch)}" placeholder="${e('Nome, numero, dungeon…')}">`,'quest-search')}</div>
      <div class="desk-results-heading"><p><strong data-quest-total="69">${p.total}/69</strong> ${e('richieste trovate')}</p>${action('Regole e catene','chapter','data-section="quest_chains"','small')}</div>
      <p class="desk-help">${e('La ricerca considera tutte le 69 quest. Cambiare pagina non modifica le spunte. Le date indicano disponibilità; verifica i termini nella scheda.')}</p>
      ${pager()}<div class="quest-list desk-quest-list">${p.items.map(q=>`<article class="quest-card ${(profile().quests[q.id]||'todo')==='done'?'completed':''}"><div class="quest-head"><div><span class="quest-id">Q${String(q.id).padStart(2,'0')}</span><h3>${e(q.name_it)}</h3>${c.i18n.getLanguage()==='it'?`<p class="small">${rawEsc(q.name_en)}</p>`:''}</div><span class="badge"><small>${e('Disponibile dal')}</small>${e(q.available_from||'Su requisito')}</span></div><p class="desk-quest-location">${e(q.location)}</p><div class="quest-status">${field('Stato nel diario',`<select data-quest-state="${q.id}" aria-label="${e('Stato quest '+q.id)}">${statusOptions(profile().quests[q.id]||'todo')}</select>`)}${action('Apri richiesta','quest',`data-id="${q.id}"`,'primary')}</div></article>`).join('')}</div>${!p.total?`<div class="desk-empty"><h2>${e('Nessuna richiesta con questi filtri')}</h2><p>${e('Prova un altro nome oppure mostra tutti i periodi e gli stati.')}</p>${action('Azzera i filtri','quest-reset')}</div>`:''}${pager()}</section>`;
  }
  function saves() {
    const groups=[['common','Prima dei bivi',['A','B','C']],['temporary','Normal / True',['D-T']],['golden','Golden',['E-pre','E','D-G']],['backup','Backup e dati completati',['F','LIVE','CLEAR']]];
    const shown=groups.filter(([id])=>!ui.saveFilter||ui.saveFilter==='all'||ui.saveFilter===id);
    return hero('Salvataggi e checkpoint','Prima crea lo slot nel gioco. Poi usa questa pagina per ricordare dove sei e quale salvataggio ricaricare.','golden.png','CALENDARIO / FARFALLA BLU')+`<section class="desk-page-body desk-save-page"><div class="desk-notice"><strong>${e('Due cose diverse')}</strong><p>${e('Lo slot appartiene a Persona 4 Golden. Il ramo del diario è soltanto una copia delle spunte nell’app: non crea e non carica salvataggi del gioco.')}</p></div>
      <div class="desk-save-tools">${field('Mostra una fase',`<select id="save-filter"><option value="all">${e('Tutte le fasi')}</option>${groups.map(([id,title])=>`<option value="${id}" ${ui.saveFilter===id?'selected':''}>${e(title)}</option>`).join('')}</select>`,'save-filter')}${action('Crea un ramo del diario','new-profile','','small')}</div>
      <p class="desk-help">${e('Apri un checkpoint per leggere luogo, ricaricamento e progressi persi. Gli slot 01, 02, 03 e 99 originali restano protetti dal piano.')}</p>
      ${shown.map(([,title,ids])=>`<section class="desk-save-group"><h2>${e(title)}</h2>${ids.map(id=>{const s=D.saves.find(v=>v.id===id);if(!s)return '';return `<details class="desk-save-entry" style="--save-color:${s.color}"><summary><span class="desk-save-id">${e(s.id)}<small>SLOT ${String(s.slot).padStart(2,'0')}</small></span><span class="desk-save-when">${e(s.when)}</span><span class="desk-save-expand" aria-hidden="true">＋</span></summary><div class="desk-save-body"><dl><div><dt>${e('Dove salvare')}</dt><dd>${e(s.where)}</dd></div><div><dt>${e('Quando ricaricare')}</dt><dd>${e(s.reload)}</dd></div><div class="desk-save-loss"><dt>${e('Progressi persi ricaricando')}</dt><dd>${e(s.lost)}</dd></div></dl><label class="check-label"><input type="checkbox" data-check="save:${rawEsc(id)}" ${profile().checks['save:'+id]?'checked':''}>${e('Creato nel gioco')}</label></div></details>`;}).join('')}</section>`).join('')}
      <div class="desk-notice"><strong>${e('Prima di ricaricare')}</strong><p>${e('Le quest non si sommano fra salvataggi. Se torni a un vecchio slot, torna anche al ramo corretto del diario e controlla le spunte.')}</p></div>${notes('salvataggi')}</section>`;
  }
  function settings() {
    const opacity=Math.round((c.windowMode.opacity||1)*100);
    return hero('App e progressi','Personalizza la lettura, prepara l’overlay e conserva una copia del diario.','team.png','IMPOSTAZIONI')+`<section class="desk-page-body desk-settings">
      <article class="panel"><h2>${e('Aspetto e leggibilità')}</h2><p class="desk-help">${e('Queste preferenze cambiano la finestra del Companion.')}</p><div class="desk-range"><label for="font">${e('Dimensione del testo')}</label><output id="font-value" for="font">${c.state.settings.font}%</output><input id="font" type="range" min="85" max="135" step="5" value="${c.state.settings.font}"></div><div class="desk-range"><label for="opacity">${e('Opacità')}</label><output id="opacity-value" for="opacity">${opacity}%</output><input id="opacity" type="range" min="65" max="100" value="${opacity}"></div></article>
      <article class="panel"><h2>${e('Overlay della sessione')}</h2><p>${e('Prepara prima gli obiettivi in Piano / Overlay. La finestra piccola mostrerà soltanto quella lista.')}</p><div class="desk-actions">${action('Prepara la sessione','go','data-view="plan"','primary')}${action('Apri lista in overlay','compact')}</div><div class="settings-row"><strong>${e('Sempre in primo piano')}</strong>${action(c.windowMode.pinned?'Attivo':'Disattivo','pin')}</div><p class="desk-help">${e('Per vedere il pannello sopra il gioco usa la modalità finestra o finestra senza bordi. Un fullscreen esclusivo può coprire le finestre desktop.')}</p><details class="desk-shortcuts"><summary>${e('Mostra scorciatoie')}</summary><dl>${[['Space','Mostra / nascondi'],['O','Compatta / espandi'],['T','Fissa in primo piano'],['I','Passa i clic al gioco / riattiva i clic']].map(([key,label])=>`<div><dt><kbd>Ctrl + Shift + ${key==='Space'?e('Spazio'):key}</kbd></dt><dd>${e(label)}</dd></div>`).join('')}</dl></details></article>
      <article class="panel"><h2>${e('Diario e backup')}</h2><p>${e('Ogni ramo conserva quest, appunti, checklist, lista della sessione e livelli delle Persona. I finali già visti restano comuni.')}</p><div class="desk-backup-actions">${[['Crea un ramo del diario','Copia il diario selezionato e continua con spunte separate.','new-profile'],['Esporta progressi','Salva tutti i rami in un file JSON sul PC.','export'],['Importa progressi','Sostituisci il diario dell’app con quello contenuto in un file JSON.','import'],['Apri cartella progressi','Trova sul PC i file del diario del Companion.','progress-folder']].map(([title,text,cmd])=>`<div><p>${e(text)}</p>${action(title,cmd)}</div>`).join('')}</div></article></section>`;
  }
  function questChain(id) {
    const { before, after } = questLinks(D.quests.quests, id);
    if (!before.length && !after.length) return '';
    const list = links => `<ul class="quest-chain-list">${links.map(({quest, note}) => {
      const state = profile().quests[quest.id];
      const status = ({ done: 'Completata', active: 'In corso' })[state] || 'Da verificare';
      return `<li><button type="button" class="quest-chain-link" data-action="quest-related" data-id="${quest.id}">
        <span class="quest-chain-number">Q${String(quest.id).padStart(2,'0')}</span>
        <strong>${e(quest.name_it)}</strong><small>${e(status)}</small><span aria-hidden="true">→</span>
      </button><p>${e(note)}</p></li>`;
    }).join('')}</ul>`;
    return `<section class="quest-chain panel"><h2>${e('Quest collegate')}</h2>
      ${before.length ? `<h3>${e('Da controllare prima')}</h3>${list(before)}` : ''}
      ${after.length ? `<details><summary>${e('Richieste successive')} (${after.length})</summary>${list(after)}</details>` : ''}
    </section>`;
  }
  return {home,quests,saves,settings,questChain};
}
