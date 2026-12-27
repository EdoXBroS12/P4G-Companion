import {applySnapshot,updateKind,steamBranch,suspendSteam,contextChanged} from './steam-sync.js';
import {steamView,steamBadge,inventoryNote,steamGoal} from './steam-view.js';
import {questShortcut,answerStrip,questStrip,stripView} from './choice-overlay.js';
import {createPublication} from './publication.js';
import {createMasteryViews} from './mastery-views.js';
import {optionInGame} from './game-option-view.js';
import {daybook, previewDate} from './daybook.js';
import {lunchesView} from './lunches.js';
import {expeditionView, expeditionForQuest, selectedTrip, refreshTrip} from './expedition.js';
import {createGuideSearch} from './guide-search.js';
import {highlightQuestAnswers} from './quest-answers.js';
import {ensurePlayContext,gameDay,setCalendarCompletion} from './play-context.js';
import {collectionGoal,addTrip} from './run-plan.js';
import {haulView,changeHaul} from './haul.js';
import {deadlineView,deadlineHint} from './deadline-view.js';
import {reviewDates,dateReviewBody} from './date-review.js';
import {createWorkspaceViews} from './workspace-ui.js';
import {createPlanLabels,journalName} from './plan-language.js';
import {localizedTerm,gameQuestTitle,localizeGuideText} from './game-terms.js';
import {createBranchDialog} from './dialog-ui.js';
import {createOverlayPlan,ensurePlan,addPlanItem,updatePlanItem,removePlanItem,movePlanItem,clearCompletedPlan} from './overlay-plan.js';
import {createI18n} from './i18n.js';
const i18n=createI18n(localizeGuideText);
import {installSelectControls} from './select-control.js';
import {createClarityViews} from './clarity-views.js';
import {journalHelp,routeGuideSteps} from './journey-model.js';
import {contextSection} from './route-context.js';
import {ENDING_CARDS,CONTENT_GROUPS,QUEST_PERIOD_GROUPS,ROUTE_ORDER} from './content-map.js';
const $=s=>document.querySelector(s),rawEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=s=>rawEsc(i18n.t(s));
const asset=n=>'../content/assets/'+n,resource=p=>'../content/'+p;
const [D,TR,EXTRA]=await Promise.all([window.p4g.getData(),window.p4g.getTranslations(),window.p4g.getExtras()]);
i18n.setDictionary(TR);i18n.setLanguage(D.state.settings.language||'it');
D.state.settings.personalContext??=!!(D.state.endings.bad1&&D.state.endings.bad2);
let state=D.state,ui={view:state.lastView||'home',tab:'guida',chapter:null,quest:null,questPeriod:'all',questStatus:'all',questSearch:'',questPage:0,masteryTab:'today',collectionSearch:'',collectionDungeon:'all',collectionStatus:'active',collectionDate:true,masteryCategory:'all',masterySearch:'',masteryTopic:null,saveFilter:'all',rank:D.state.settings.personalContext?3:2,fusionTarget:'Matador',fusionRequest:'Matador',fusionKind:'all',fusionDonor:true,fusionSearch:'',fusionPage:0},windowMode={compact:false,pinned:false,mousePassthrough:false},fusionRows=[],fusionKey='',saveTimer;
const byId=Object.fromEntries(D.guide.map(s=>[s.id,s])),mById=Object.fromEntries(D.margaret.map(s=>[s.id,s]));
const engine=new window.FusionEngine(D.fusion);for(const[n,v]of Object.entries(state.fusionLevels))if(engine.dem[n])engine.levels[n]=Math.max(engine.dem[n].lvl,Math.min(99,+v||engine.dem[n].lvl));
const profile=()=>state.profiles[state.activeProfile];
const profileLabel=(id=state.activeProfile)=>journalName(id,state.profiles[id].name,i18n.getLanguage());
const goalLabel=createPlanLabels({quests:D.quests.quests,calendar:EXTRA.calendar,mastery:EXTRA.mastery,
  targets:D.fusion.targets,steps:routeGuideSteps,byId,tFor:i18n.tFor,term:localizedTerm,questTitle:gameQuestTitle});
function syncFusionLevels(){const levels=profile().fusionLevels||(profile().fusionLevels={...state.fusionLevels});for(const n of engine.names)engine.levels[n]=Math.max(engine.dem[n].lvl,Math.min(99,+levels[n]||engine.dem[n].lvl));fusionKey='';}
syncFusionLevels();
const clarity=createClarityViews({D,ui,engine,e,btn,hero,tabbar,asset,blocks,notes,gallery,saveCardById,byId,profile,profileLabel,nav,i18n,rawEsc,get windowMode(){return windowMode;},get state(){return state;}});
const plan=createOverlayPlan({steamBadge:()=>steamBadge(dailyViews,true),e,rawEsc,btn,asset,profile,profileLabel,D,byId,questExtra:(id,compact)=>steamGoal(dailyViews,id,haulView(id,profile(),i18n.getLanguage(),compact)||deadlineHint(dailyViews,id)),displayGoal:item=>goalLabel(item,i18n.getLanguage()),t:i18n.t,readingTitle:pos=>routeGuideSteps[pos.routeId]?.find(s=>s.id===pos.stepId)?.title,get windowMode(){return windowMode;}});
const desk=createWorkspaceViews({D,ui,e,rawEsc,btn,hero,profile,profileLabel,notes,i18n,extras:EXTRA,get state(){return state;},get windowMode(){return windowMode;}});
const mastery=createMasteryViews({D,ui,e,rawEsc,btn,hero,profile,i18n,extras:EXTRA});
let modalReturnFocus;
const selectControls=installSelectControls(document);
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),2700);}
function persist(){state.lastView=ui.view;window.p4g.saveState(state).catch(err=>toast('Salvataggio fallito: '+err.message));}
function btn(text,action,extra='',cls=''){return `<button class="btn ${cls}" data-action="${action}" ${extra}>${text}</button>`;}
function nav(text,view,icon='◈',small=''){const sub=({home:'Il tuo punto di partenza',plan:'La lista di oggi',roadmap:'Midnight Channel',quests:'Richieste di Inaba',saves:'Calendario e farfalla blu',margaret:'Velvet Room'})[view];return `<button class="nav-item ${ui.view===view?'active':''}" data-nav="${view}"><span>${icon}</span><span class="nav-label"><span>${e(text)}</span>${sub?'<small class="nav-subtitle">'+e(sub)+'</small>':''}</span>${small?'<small class="nav-count">'+small+'</small>':''}</button>`;}
function route(){return ENDING_CARDS.find(r=>'ending:'+r.id===ui.view);}
function hero(title,subtitle,art='team.png',kicker='IL TUO COMPAGNO A INABA',meta=''){return `<div class="hero"><img class="hero-art" src="${asset(art)}" alt="Illustrazione ${e(title)}"><div class="hero-copy"><p class="eyebrow">${e(kicker)}</p><h1>${e(title).replaceAll('\n','<br>')}</h1><p>${e(subtitle)}</p>${meta?'<div class="hero-meta">'+meta+'</div>':''}</div></div>`;}
function tabbar(tabs,active){return `<div class="tabbar">${tabs.map(([id,title])=>`<button class="tab ${id===active?'active':''}" data-tab="${id}">${e(title)}</button>`).join('')}</div>`;}
function blocks(section,prefix='guide',context=route()?{...route(),seen:!!state.endings[route().id]}:null){
 section=contextSection(section,context);
 return '<div class="guide-grid">'+section.blocks.map((b,i)=>{
  const key=prefix+':'+section.id+':'+(b.sourceBlockIndex??i);
  const support=/^(Fonti|Trascrizione e verifica|Le varianti del testo|Come consultarla)$/i.test(b.label||'');
  const label=b.check?'<label class="check-label"><input type="checkbox" data-check="'+e(key)+'" '+(profile().checks[key]?'checked':'')+'><span class="block-label">'+e(b.label)+'</span></label>':'<h3 class="block-label">'+e(b.label||'')+'</h3>';
  const questNumber = section.id.startsWith('quest_') && b.label==='Come completarla' ? Number(section.id.slice(6)) : 0;
  const description = questNumber ? highlightQuestAnswers(i18n.t(b.text),questNumber,i18n.getLanguage(),rawEsc) : e(b.text);
  const body=optionInGame(b,i18n.getLanguage(),rawEsc)+(b.text?'<p class="block-text">'+description+'</p>':'');
  if(support)return '<details class="disclosure-card"><summary>'+e(b.label)+'</summary><div>'+body+'</div></details>';
  return '<article class="guide-card '+(b.kind||'')+'" id="block-'+e(section.id)+'-'+i+'">'+label+body+'</article>';
 }).join('')+'</div>';
}
function chapters(ids,prefix='guide'){if(!ids.includes(ui.chapter))ui.chapter=ids[0];let sec=(prefix==='guide'?byId:mById)[ui.chapter];return `<div class="section-jump"><label class="small">CAPITOLO</label><select id="chapter">${ids.map(id=>`<option value="${id}" ${ui.chapter===id?'selected':''}>${e((prefix==='guide'?byId:mById)[id].title.replaceAll('\n',' '))}</option>`).join('')}</select></div><h2 class="chapter-title">${e(sec.title)}</h2>${blocks(sec,prefix)}`;}
function routeCard(r){return `<button class="route-card" data-nav="ending:${r.id}" style="--accent:${r.color}"><img class="route-art" src="${asset(r.artFile)}" alt="${e(r.characters.join(', '))}"><div class="route-body"><span class="route-status ${state.endings[r.id]?'completed':''}">${state.endings[r.id]?'✓ GIÀ VISTO':r.priority?'PERCORSO '+r.priority:'DA VEDERE'}</span><h3 class="route-title">${e(r.title)}</h3><p>${e(r.subtitle)}</p><div class="route-meta">${e(r.decisiveDate)} · SAVE ${e(r.startCheckpoint)}</div></div></button>`;}
function shell(){return clarity.shell();}
function render(keepScroll=false){ensurePlan(profile());document.documentElement.style.setProperty('--font-scale',Math.max(.85,Math.min(1.35,state.settings.font/100)));if(windowMode.compact){$('#app').innerHTML=plan.compactView(ui.choiceStrip ? stripView(ui.choiceStrip,i18n.getLanguage(),rawEsc) : '');i18n.translateDOM(document.body);persist();return;}let old=$('#content')?.scrollTop||0;$('#app').innerHTML=shell();document.documentElement.style.setProperty('--font-scale',Math.max(.85,Math.min(1.35,state.settings.font/100)));let r=route(),color=r?.color||({quests:'#a78bfa',margaret:'#a78bfa',saves:'#3db8b0',social:'#f05b65',utility:'#3cb9dd'}[ui.view])||'#ffdc00';document.documentElement.style.setProperty('--accent',color);document.documentElement.style.setProperty('--accent-soft',color+'20');let c=$('#content');if(r)c.innerHTML=routeView(r);else if(ui.view==='home')c.innerHTML=home();else if(ui.view==='plan')c.innerHTML=plan.planView();
else if(ui.view==='steam')c.innerHTML=steamView(dailyViews);
else if(ui.view==='deadlines')c.innerHTML=deadlineView(dailyViews);
else if(ui.view==='expedition')c.innerHTML=expeditionView(dailyViews);
else if(ui.view==='lunches')c.innerHTML=lunchesView(dailyViews);
else if(ui.view==='mastery')c.innerHTML=mastery.view();else if(ui.view==='roadmap')c.innerHTML=roadmap();else if(ui.view==='quests')c.innerHTML=questView();else if(ui.view==='saves')c.innerHTML=saveView();else if(ui.view==='margaret')c.innerHTML=margaret();else if(ui.view==='settings')c.innerHTML=settings();else if(ui.view==='sources')c.innerHTML=sources();else c.innerHTML=library();i18n.translateDOM(document.body);if(keepScroll)c.scrollTop=old;if(ui.view==='margaret'&&ui.tab==='calculator')setTimeout(calculateFusion,0);persist();}
const dailyViews = {steamBadge:()=>steamBadge(dailyViews),D,ui,profile,extras:EXTRA,i18n,rawEsc,e,btn,
  get state(){return state;}, displayGoal:item=>goalLabel(item,i18n.getLanguage())};
function home(){return daybook(dailyViews);}
function routeView(r){return clarity.routeView(r);}

function saveCardById(id){const s=D.saves.find(s=>s.id===id);if(!s)return '';return `<article class="panel" style="--accent:${s.color}"><div class="title-inline"><div><span class="save-letter">${e(s.id)}</span><span class="save-slot"> · SLOT ${String(s.slot).padStart(2,'0')}</span></div><label class="check-label"><input type="checkbox" data-check="save:${e(id)}" ${profile().checks['save:'+id]?'checked':''}> Creato nel gioco</label></div><h3>${e(s.when)}</h3><p><strong>Dove:</strong> ${e(s.where)}</p><p><strong>Ricarica:</strong> ${e(s.reload)}</p><p class="small"><strong>Progressi persi:</strong> ${e(s.lost)}</p></article>`;}
function publication(){return createPublication({language:i18n.getLanguage(),translate:i18n.t,guide:D.guide,margaret:D.margaret});}
function gallery(ids,marg=false){return publication().gallery(ids,marg?'margaret':'guide',route());}
function showSheet(id,book='guide'){const s=(book==='margaret'?mById:byId)[id];if(!s)return;modal(i18n.getLanguage()==='en'?'Illustrated guide':'Scheda illustrata',publication().sheet(id,book,route()),'pub-modal');}
async function showEdition(book){const lang=i18n.getLanguage();toast(lang==='it'?'Preparazione del PDF…':'Preparing PDF…');const error=await window.p4g.openEdition(book,lang);if(error)toast(error);}
function notes(key){return `<article class="panel"><h2>I tuoi appunti</h2><p class="small">Salvati nel ramo <span data-no-translate>${rawEsc(profileLabel())}</span>. Puoi annotare livello, oggetti e punto esatto in cui ti sei fermato.</p><textarea class="note-area" data-note="${e(key)}" placeholder="Scrivi qui…">${rawEsc(profile().notes[key]||'')}</textarea></article>`;}
function roadmap(){return hero('Tutte le strade\nportano alla verità.','Sette esiti, con i finali che hai segnato come visti distinti dagli obiettivi rimasti.','team.png','MASTER ROADMAP')+publication().roadmap(state.endings)+`<div class="card-grid">${ENDING_CARDS.map(routeCard).join('')}</div>`;}
function questView(){return ui.quest?questDetail(D.quests.quests.find(q=>q.id===ui.quest)):desk.quests();}
let questTrail = [];
function questNavigation(q) {
  const links=[];
  if (ui.questOrigin) {
    const label=ui.questOrigin.view==='steam'?'Steam':ui.questOrigin.view==='home'?'Torna alla giornata':ui.questOrigin.view==='deadlines'?'Torna alle scadenze':'Torna al dungeon';
    links.push(btn('← '+e(label),'quest-origin','','small'));
  }
  if (expeditionForQuest(q.id) && ui.questOrigin?.view!=='expedition') {
    links.push(btn(e('Apri i piani')+' →','expedition-at','data-id="'+q.id+'"','small'));
  }
  return links.join('');
}
function questDetail(q){const previous=questTrail.at(-1);const back=previous?btn('← Q'+String(previous).padStart(2,'0'),'quest-previous','','small'):'';const sec=byId['quest_'+String(q.id).padStart(2,'0')];return `<p class="desk-actions">${back}${questNavigation(q)}${btn(e('← Tutte le quest'),'quest-back')}</p>`+hero('Q'+String(q.id).padStart(2,'0')+' · '+gameQuestTitle(q.id,i18n.getLanguage()),q.location,'team.png','DIARIO / '+q.period,`<span class="pill">Dal ${e(q.available_from||'requisito Hermit')}</span>`)+`<section class="quest-detail-body"><article class="panel"><div class="title-inline"><h2>Stato nel ramo</h2><select data-quest-state="${q.id}">${[['todo','Da accettare / verificare'],['active','In corso'],['done','Completata']].map(([id,t])=>`<option value="${id}" ${(profile().quests[q.id]||'todo')===id?'selected':''}>${t}</option>`).join('')}</select></div><p class="small">Spunta Completata solo quando il registro del gioco lo conferma.</p><div class="desk-actions">${plan.questButton(q.id)}${questShortcut(q.id,i18n.getLanguage())}</div>${inventoryNote(dailyViews,q.id)}${haulView(q.id,profile(),i18n.getLanguage())}</article>${desk.questChain(q.id)}${blocks(sec)}${notes('quest:'+q.id)}</section>`;}
function saveView(){return desk.saves();}
function margaret(){const tabs=[['guida','Nove richieste'],['calculator','Calcolatore'],['carte','Skill Card e café'],['regole','Regole e NG+'],['schede','Schede illustrate']];let t=tabs.some(([id])=>id===ui.tab)?ui.tab:'guida';let head=hero('La Velvet Room\nè aperta.','Ricette verificate, abilità da trasmettere e tutte le fusioni dirette. Parti dal rango che ti serve.','golden.png','MARGARET / EMPRESS',`<span class="pill">Nove richieste · ranghi 2–10</span><span class="pill">Scegli la richiesta da completare</span>`)+tabbar(tabs,t);if(t==='calculator')return head+fusionView();if(t==='carte')return head+chapters(['carte','caffe'],'margaret');if(t==='regole')return head+chapters(['regole','metodi','indice','chiusura'],'margaret');if(t==='schede')return head+gallery(D.margaret.map(s=>s.id),true);let rank=ui.rank;return head+`<div class="tabbar">${D.fusion.targets.map(t=>`<button class="tab ${rank===t.rank?'active':''}" data-rank="${t.rank}">Rango ${t.rank}</button>`).join('')}</div>${plan.margaretRequest(rank)}${blocks(mById['rango_'+String(rank).padStart(2,'0')],'margaret')}<p>${btn('Apri PDF completo Margaret','document','data-file="Margaret_Fusioni/MARGARET_FUSIONI.pdf"')}</p>`;}
function fusionView(){return clarity.fusionView();}
async function calculateFusion(){if(!$('#fusion-results'))return;$('#fusion-info').textContent='Controllo le combinazioni…';await new Promise(r=>setTimeout(r,20));const key=ui.fusionTarget+JSON.stringify(engine.levels);if(key!==fusionKey){fusionRows=engine.recipes(ui.fusionTarget);fusionKey=key}filterFusion();renderLevels();}
function filterFusion(){if(!$('#fusion-results'))return;const t=D.fusion.targets.find(t=>t.name===ui.fusionRequest),isTarget=t.name===ui.fusionTarget;let rows=fusionRows.filter(r=>(ui.fusionKind==='all'||r.kind===ui.fusionKind)&&(!ui.fusionSearch||r.ingredients.some(n=>(n+' '+i18n.t(n)).toLowerCase().includes(ui.fusionSearch.toLowerCase())))&&(!ui.fusionDonor||!isTarget||r.kind==='special'||engine.sources(r.ingredients,t.skill).length));rows.sort((a,b)=>a.ingredients.length-b.ingredients.length||Math.max(...a.ingredients.map(n=>engine.dem[n].lvl))-Math.max(...b.ingredients.map(n=>engine.dem[n].lvl)));let max=Math.max(0,Math.ceil(rows.length/6)-1);ui.fusionPage=Math.min(max,ui.fusionPage);let start=ui.fusionPage*6;$('#fusion-count').textContent=rows.length?`${start+1}–${Math.min(start+6,rows.length)} di ${rows.length}`:'Nessun risultato';$('#fusion-info').textContent=`${rows.length} ricette filtrate su ${fusionRows.length} totali · ${ui.fusionTarget} livello base ${engine.dem[ui.fusionTarget].lvl}. Controlla risultato e abilità nella preview del gioco.`;$('#fusion-results').innerHTML=rows.slice(start,start+6).map(r=>{const donors=isTarget?engine.sources(r.ingredients,t.skill):[];return `<article class="panel fusion-recipe"><p class="eyebrow">${e(r.kind==='special'?'SPECIALE · '+r.ingredients.length:r.kind==='normal'?'NORMALE · 2':'TRIANGOLARE · 3')}</p><p class="formula">${r.ingredients.map(n=>`<button data-fusion-target="${rawEsc(n)}" title="Come creo ${e(n)}?">${e(n)} [${engine.levels[n]}]</button>`).join(' + ')} → ${e(r.target)}</p><p>${donors.length?donors.map(d=>e(t.skill)+': '+e(d.name)+' al livello '+d.learnAt+(d.ready?' · controlla che la conservi':' · da allenare')).join('<br>'):isTarget?'Richiede la skill già trasmessa a un ingrediente o una carta '+e(t.skill)+'. Segui la catena guidata del rango.':'Seleziona un ingrediente per cercare come crearlo.'}</p>${r.ingredients.some(n=>D.fusion.unlocks[n])?'<p class="small">'+r.ingredients.filter(n=>D.fusion.unlocks[n]).map(n=>e(n)+': '+e(D.fusion.unlocks[n])).join(' · ')+'</p>':''}</article>`}).join('');}
function renderLevels(q=''){if(!$('#level-list'))return;$('#level-list').innerHTML=engine.names.filter(n=>(n+' '+i18n.t(n)).toLowerCase().includes(q.toLowerCase())).map(n=>`<label class="level-row"><span>${e(n)} <small>base ${engine.dem[n].lvl}</small></span><input type="number" data-level="${rawEsc(n)}" min="${engine.dem[n].lvl}" max="99" value="${engine.levels[n]}"></label>`).join('');}
function library(){const group=CONTENT_GROUPS.find(g=>g.id===ui.view)||CONTENT_GROUPS.find(g=>g.id==='utility');return hero(group.title,group.subtitle,group.artFile,'GUIDA / '+group.title.toUpperCase())+chapters(group.sectionIds.filter(id=>byId[id]));}
function settings(){return desk.settings();}
function sources(){return hero('La verità\nha le sue fonti.','Guide, verifiche e file originali restano disponibili anche nell’app.','golden.png','FONTI / DOCUMENTI')+publication().sources();}
function navigate(view){questTrail=[];ui.questOrigin=null;ui.previewDate=null;ui.view=view;ui.tab='guida';ui.chapter=null;ui.journeyStep=null;ui.quest=null;render();if(view==='steam')void scanSteam();}
function closeModal(){pendingDate=null;const m=$('#modal');if(m.classList.contains('hidden'))return;m.classList.add('hidden');$('#app').inert=false;const target=modalReturnFocus?.isConnected?modalReturnFocus:$('[data-action="new-profile"]');target?.focus();}
function modal(title,body,cls=''){if($('#modal').classList.contains('hidden'))modalReturnFocus=document.activeElement;const m=$('#modal');m.classList.remove('hidden');m.innerHTML=`<div class="modal-card ${cls}" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1"><div class="modal-top"><h2 id="dialog-title">${e(title)}</h2>${btn('×','close-modal','aria-label="'+e('Chiudi finestra')+'"','icon')}</div><div class="modal-body">${body}</div></div>`;$('#app').inert=true;i18n.translateDOM(m);queueMicrotask(()=>($('#new-profile-name')||m.querySelector('button')||m.firstElementChild).focus());}
function createProfile(){const input=$('#new-profile-name');if(!input)return;const name=input.value.trim(),error=$('#branch-name-error');if(!name||name.length>70){input.setAttribute('aria-invalid','true');error.textContent=i18n.t(!name?'Inserisci un nome per il nuovo ramo.':'Il nome può contenere al massimo 70 caratteri.');input.focus();return;}const id='ramo-'+Date.now();state.profiles[id]=JSON.parse(JSON.stringify(profile()));delete state.profiles[id].steam;state.profiles[id].name=name;state.activeProfile=id;closeModal();render();$('[data-action="new-profile"]')?.focus();toast(i18n.t('Ramo creato copiando le spunte attuali'));}
function changeLanguage(language) {
  if (language === i18n.getLanguage()) return;
  const content = $('#content');
  const scroll = content?.scrollTop || 0;
  const groups = Array.from(content?.querySelectorAll('details') || [], item => item.open);
  const trip=tripDraft();
  const drafts = Array.from(document.querySelectorAll('#plan-text, #global-search, #game-context-form select'), field => [field.id, field.value]);
  state.settings.language = language;
  i18n.setLanguage(language);
  render();
  document.querySelectorAll('#content details').forEach((item, index) => {
    if (index < groups.length) item.open = groups[index];
  });
  restoreTrip(trip);
  for (const [id, value] of drafts) {
    const field = document.getElementById(id);
    if (field) field.value = value;
  }
  if ($('#content')) $('#content').scrollTop = scroll;
  document.querySelector('[data-action="language"][data-value="'+language+'"]')?.focus({preventScroll:true});
}
const search = createGuideSearch({D, extras:EXTRA, i18n, modal, profile});

function browseDay(date) {
  ui.previewDate=date;
  render(true);
  document.querySelector('.week-strip [aria-pressed="true"]')?.focus({preventScroll:true});
}
function showRecipe(id) {
  closeModal();
  ui.lunchFilter='all';
  ui.lunchGuest='';
  navigate('lunches');
  const recipe = document.getElementById(id);
  if (recipe) {
    recipe.tabIndex=-1;
    recipe.focus({preventScroll:true});
    recipe.scrollIntoView({block:'center'});
  }
}

document.addEventListener('click',async ev=>{let n=ev.target.closest('[data-action],[data-nav],[data-tab],[data-rank],[data-fusion-target]');if(!n)return;if(n.dataset.nav)return navigate(n.dataset.nav);if(n.dataset.tab){ui.tab=n.dataset.tab;ui.chapter=null;render();return}if(n.dataset.rank){ui.rank=+n.dataset.rank;render();return}if(n.dataset.fusionTarget){ui.fusionTarget=n.dataset.fusionTarget;ui.fusionDonor=false;ui.fusionPage=0;render(true);return}try{switch(n.dataset.action){
case 'answer-overlay':
case 'quiz-overlay':{
  const lang = i18n.getLanguage();
  ui.choiceStrip = n.dataset.action==='quiz-overlay' ? questStrip(n.dataset.id,lang) :
    answerStrip(clarity.answerGroups(route())[Number(n.dataset.group)],lang,i18n.t);
  if (ui.choiceStrip) await window.p4g.window('compact');
  break;
}
case 'strip-list':ui.choiceStrip=null;render(true);break;
case 'day-shift':browseDay(previewDate(ui.previewDate || profile().playContext.date, Number(n.dataset.offset)));break;
case 'day-preview':browseDay(n.dataset.date);break;
case 'day-today':browseDay(null);break;
case 'day-apply':{
  if(gameDay(ui.previewDate)!==null) reviewContext({...ensurePlayContext(profile()),date:ui.previewDate},true);
  break;
}
case 'date-confirm':{
  const commit=pendingDate;
  closeModal();
  commit?.();
  break;
}
case 'cutoff-show':{
  ui.deadlineMode=n.dataset.mode;
  if(ui.view==='deadlines') render(true);
  else navigate('deadlines');
  break;
}
case 'trip-add':addSelectedTrip(n);break;
case 'haul-change':updateHaul(n);break;
case 'expedition-dungeon':ui.expeditionDungeon=n.dataset.value;ui.expeditionFloor='all';render(true);break;
case 'expedition-floor':ui.expeditionFloor=n.dataset.value;render(true);break;
case 'expedition-status':ui.expeditionStatus=n.dataset.value;render(true);break;
case 'expedition-at':{
  const area=expeditionForQuest(n.dataset.id);
  if (!area) break;
  ui.expeditionDungeon=area;ui.expeditionFloor='all';ui.expeditionStatus='all';
  navigate('expedition');
  document.getElementById('expedition-quest-'+n.dataset.id)?.scrollIntoView({block:'center'});
  break;
}
case 'steam-resume':{
  if(profile().steam?.key===n.dataset.key && !profile().steam.edited) {
    profile().steam.following=true;
    refreshSteamStatus();
    render(true);
    void scanSteam();
  }
  break;
}
case 'steam-attach':followSteam(n.dataset.key,n.dataset.copy==='true');break;
case 'steam-refresh':await scanSteam(true);break;
case 'steam-plan':addSteamGoals();break;
case 'steam-pause':suspendSteam(profile());refreshSteamStatus();render(true);break;
case 'steam-jump':await leaveOverlay();navigate('steam');break;
case 'steam-quest':
case 'cutoff-quest':
case 'day-quest':
case 'expedition-quest':{
  ui.questOrigin={view:ui.view,scroll:$('#content').scrollTop,trip:tripDraft(),details:[...document.querySelectorAll('#content .cutoff-done,#content .steam-board details')].map(n=>n.open)};
  questTrail=[];ui.view='quests';ui.quest=Number(n.dataset.id);render();break;
}
case 'quest-origin':{
  const origin=ui.questOrigin;
  ui.view=origin.view;ui.questOrigin=null;ui.quest=null;questTrail=[];render();
  restoreTrip(origin.trip);
  document.querySelectorAll('#content .cutoff-done,#content .steam-board details').forEach((el,i)=>el.open=origin.details?.[i]||false);
  $('#content').scrollTop=origin.scroll;
  break;
}
case 'lunch-open':showRecipe(n.dataset.id);break;
case 'lunch-reset':ui.lunchGuest='';ui.lunchFilter='all';render(true);break;
case 'lunch-filter':ui.lunchFilter=n.dataset.value;render(true);break;
case 'mastery-chapter':{
  const id=n.dataset.section;
  if(Object.hasOwn(byId,id))modal(byId[id].title,n.hasAttribute('data-search-block')?blocks(byId[id],'guide',null):blocks(byId[id]));
  break;
}case'home-context':{ui.masteryTab='today';ui.view='mastery';render();const contextDetails=document.querySelector('.master-context');if(contextDetails){contextDetails.open=true;contextDetails.scrollIntoView({block:'start'});}break;}case'mastery-tab':ui.view='mastery';ui.masteryTab=n.dataset.value;render();break;case'quest-from-mastery':questTrail=[];ui.view='quests';ui.quest=Number(n.dataset.id);ui.tab='guida';render();break;case'collection-all':ui.collectionStatus='all';ui.collectionDungeon='all';ui.collectionSearch='';render();break;case'context-clear':ui.previewDate=null;ensurePlayContext(profile()).date=null;if(!pauseForEdit())toast(i18n.t('Data rimossa dal diario.'));render(true);break;case'collection-pin':{const q=D.quests.quests.find(q=>q.id===Number(n.dataset.id));if(q){const goal=collectionGoal(q,profile().quests,i18n.t);planFeedback(addPlanItem(profile(),goal));}break;}case'calendar-detail':showCalendarDetail(n.dataset.id);break;
case'calendar-complete':{
  const row=EXTRA.calendar.find(entry=>entry.id===n.dataset.id);
  if(row){const before=ensurePlayContext(profile());setCalendarCompletion(profile(),row,n.dataset.value==='true');if(contextChanged(before,profile().playContext))pauseForEdit();render(true);}
  break;
}
case'calendar-pin':{
  if(n.closest('#modal'))closeModal();
  const row=EXTRA.calendar.find(entry=>entry.id===n.dataset.id);
  if(row)planFeedback(addPlanItem(profile(),{text:row['title_'+i18n.getLanguage()],kind:'calendar',ref:row.id,labelMode:'title'}));
  break;
}
case'mastery-pin':{const row=EXTRA.mastery.find(row=>row.id===n.dataset.id);if(row)planFeedback(addPlanItem(profile(),{text:row['title_'+i18n.getLanguage()]||row.title_it,kind:'mastery',ref:row.id,labelMode:'title'}));break;}case'quest-page':ui.questPage=Math.max(0,+n.dataset.value||0);render();break;case'quest-reset':ui.questPeriod='all';ui.questStatus='all';ui.questSearch='';ui.questPage=0;render();break;case'plan-add':{const result=addPlanItem(profile(),{text:$('#plan-text')?.value||''});planFeedback(result);if(result.ok)$('#plan-text')?.focus();break;}case'plan-remove':planFeedback(removePlanItem(profile(),n.dataset.planId));break;case'plan-up':planFeedback(movePlanItem(profile(),n.dataset.planId,-1));break;case'plan-down':planFeedback(movePlanItem(profile(),n.dataset.planId,1));break;case'plan-clear-done':planFeedback(clearCompletedPlan(profile()));break;case'plan-suggest':planFeedback(plan.addSuggestion(n.dataset.planKind,n.dataset.planRef));break;case'plan-route':{const steps=routeGuideSteps[n.dataset.route]||[];const step=steps.find(s=>s.id===n.dataset.step);if(step)planFeedback(addPlanItem(profile(),{text:i18n.t(step.title),kind:'route',ref:n.dataset.route+'@'+step.id,labelMode:'title'}));break;}case'plan-open':await openPlanItem(n.dataset.planId);break;case'plan-main':await leaveOverlay();navigate('plan');break;case'overlay-lock':await window.p4g.window('passthrough');break;case'overlay-hide':await window.p4g.window('hide');break;case'language':changeLanguage(n.dataset.value);break;case'journey':ui.journeyStep=n.dataset.step;render();break;case'route-tab':ui.tab=n.dataset.value;render();break;case'resume':navigate('ending:'+n.dataset.route);break;case'fusion-return':ui.fusionTarget=ui.fusionRequest;ui.fusionDonor=true;ui.fusionPage=0;render(true);break;case'journal-help':modal('Il ramo del diario','<p>'+e(journalHelp.intro)+'</p><ol>'+journalHelp.steps.map(t=>'<li>'+e(t)+'</li>').join('')+'</ol>');break;case'go':navigate(n.dataset.view);break;case'compact':await window.p4g.window('compact');break;case'pin':await window.p4g.window('pin');render(true);break;case'minimize':await window.p4g.window('minimize');break;case'close-modal':closeModal();break;case'edition-sheet':showSheet(n.dataset.id,n.dataset.book);break;
case'edition-pdf':await showEdition(n.dataset.book);break;
case'archive-document':{const error=await window.p4g.openDocument(n.dataset.file);if(error)toast(error);break;}
case'zoom':{
 const id=({'SCELTE_03_DICEMBRE.png':'03_dicembre','SCELTE_COMPLICE.png':'complice','BIVIO_05_DICEMBRE.png':'05_dicembre','QUEST_CHECKLIST.png':'checklist'})[n.dataset.file];
 if(id)showSheet(id);else if(n.dataset.file==='MASTER_ROADMAP.png')navigate('roadmap');break;
}case'ending-done':state.endings[n.dataset.ending]=!state.endings[n.dataset.ending];render(true);toast('Storico dei finali aggiornato');break;case'quest':questTrail=[];ui.quest=+n.dataset.id;render();break;
case'quest-related':{
  const id=Number(n.dataset.id),previous=questTrail.indexOf(id);
  if(previous>=0)questTrail.length=previous;
  else questTrail.push(ui.quest);
  ui.quest=id;render();break;
}
case'quest-previous':ui.quest=questTrail.pop()||null;render();break;
case'quest-back':ui.questOrigin=null;questTrail=[];ui.quest=null;render();break;case'chapter':{ui.questOrigin=null;ui.journeyStep=null;const id=n.dataset.section;closeModal();if(id.startsWith('margaret::')){const sid=id.split('::')[1];ui.view='margaret';ui.chapter=sid;if(sid.startsWith('rango_')){ui.rank=+sid.slice(6);ui.tab='guida'}else ui.tab=['carte','caffe'].includes(sid)?'carte':'regole';}else if(id.startsWith('quest_')&&/^quest_\d+$/.test(id)){questTrail=[];ui.view='quests';ui.quest=+id.slice(6)}else{let g=CONTENT_GROUPS.find(g=>g.sectionIds.includes(id));if(g)ui.view=g.id;else{const r=ENDING_CARDS.find(r=>r.sectionIds.includes(id));if(r)ui.view='ending:'+r.id;}ui.tab='guida';ui.chapter=id}render();break;}case'new-profile':modal('Crea un ramo del diario',createBranchDialog({e,rawEsc,profileName:profileLabel()}),'branch-modal');break;case'create-profile':ev.preventDefault();createProfile();break;case'export':await window.p4g.saveState(state);if(await window.p4g.exportState())toast('Progressi esportati');break;case'import':{const s=await window.p4g.importState();if(s){state=s;watchBranch();syncFusionLevels();render();toast('Progressi importati')}break;}case'progress-folder':await window.p4g.progressFolder();break;case'document':{if(n.dataset.file==='Margaret_Fusioni/MARGARET_FUSIONI.pdf')await showEdition('margaret');else if(n.dataset.file==='Persona4Golden_Guide.pdf')await showEdition('guide');else{const error=await window.p4g.openDocument(n.dataset.file);if(error)toast(error);}break;}case'source':await window.p4g.openSource(n.dataset.url);break;case'calculate-fusion':ui.fusionPage=0;await calculateFusion();break;case'fusion-prev':ui.fusionPage=Math.max(0,ui.fusionPage-1);filterFusion();break;case'fusion-next':ui.fusionPage++;filterFusion();break;case'reset-levels':for(const name of engine.names)engine.levels[name]=engine.dem[name].lvl;profile().fusionLevels={};persist();await calculateFusion();break;}}catch(err){toast(err.message)}});
document.addEventListener('change',async ev=>{const n=ev.target;if(n.matches('input[name="trip-quest"]')){refreshTrip(n);return;}if(n.id==='lunch-guest'){ui.lunchGuest=n.value;render(true);return;}
if(n.dataset.lunch){
  const key='lunch:'+n.dataset.lunch;
  profile().checks[key]=n.checked;
  render(true);return;
}
if(n.id==='collection-dungeon'){ui.collectionDungeon=n.value;render(true);return;}if(n.id==='collection-status'){ui.collectionStatus=n.value;render(true);return;}if(n.id==='collection-use-date'){ui.collectionDate=n.checked;render(true);return;}if(n.id==='mastery-category'){ui.masteryCategory=n.value;render(true);return;}if(n.dataset.planCheck){updatePlanItem(profile(),n.dataset.planCheck,{done:n.checked});render(true);return;}if(n.dataset.planText){const result=updatePlanItem(profile(),n.dataset.planText,{text:n.value});if(result.ok)persist();else toast('Scrivi un obiettivo prima di salvarlo.');return;}if(n.dataset.check){profile().checks[n.dataset.check]=n.checked;persist()}if(n.dataset.questState){pauseForEdit();profile().quests[n.dataset.questState]=n.value;render(true)}if(n.id==='profile'){ui.previewDate=null;ui.questOrigin=null;state.activeProfile=n.value;watchBranch();ui.journeyStep=null;ui.chapter=null;syncFusionLevels();render(true);toast('Spunte del ramo: '+profileLabel())}if(n.id==='compact-nav')navigate(n.value);if(n.id==='chapter'){ui.chapter=n.value;ui.journeyStep=null;render(true)}if(n.id==='quest-period'){ui.questPeriod=n.value;ui.questPage=0;render()}if(n.id==='quest-status'){ui.questStatus=n.value;ui.questPage=0;render()}if(n.id==='save-filter'){ui.saveFilter=n.value;render()}if(n.id==='fusion-request'){ui.fusionRequest=n.value;ui.fusionTarget=n.value;ui.fusionDonor=true;ui.fusionSearch='';ui.fusionPage=0;render(true)}if(n.id==='fusion-target'){ui.fusionTarget=n.value;ui.fusionDonor=n.value===ui.fusionRequest;ui.fusionPage=0;render(true)}if(n.id==='fusion-kind'){ui.fusionKind=n.value;ui.fusionPage=0;filterFusion()}if(n.id==='fusion-donor'){ui.fusionDonor=n.checked;ui.fusionPage=0;filterFusion()}if(n.dataset.level){let name=n.dataset.level;engine.levels[name]=Math.max(engine.dem[name].lvl,Math.min(99,+n.value||engine.dem[name].lvl));n.value=engine.levels[name];profile().fusionLevels={...engine.levels};persist();$('#fusion-info').textContent='Livello aggiornato: premi Calcola per ricalcolare i triangoli.'}if(n.id==='opacity'){state.settings.overlayOpacity=+n.value/100;await window.p4g.window('opacity',state.settings.overlayOpacity)}if(n.id==='font'){state.settings.font=+n.value;document.documentElement.style.setProperty('--font-scale',+n.value/100);persist()}});
document.addEventListener('input',ev=>{const n=ev.target;if(n.id==='collection-search'||n.id==='mastery-search'){const id=n.id,pos=n.selectionStart;ui[id==='collection-search'?'collectionSearch':'masterySearch']=n.value;render(true);$('#'+id).focus();$('#'+id).setSelectionRange(pos,pos);return;}if(n.id==='font'&&$('#font-value'))$('#font-value').textContent=n.value+'%';if(n.id==='opacity'){document.documentElement.style.setProperty('--overlay-opacity',+n.value/100);$('#opacity-value').textContent=n.value+'%';}if(n.id==='new-profile-name'){n.setAttribute('aria-invalid','false');$('#branch-name-error').textContent='';}if(n.dataset.note){profile().notes[n.dataset.note]=n.value;persist()}if(n.id==='level-search')renderLevels(n.value);if(n.id==='fusion-search'){ui.fusionSearch=n.value;ui.fusionPage=0;filterFusion()}if(n.id==='quest-search'){ui.questPage=0;ui.questSearch=n.value;const pos=n.selectionStart;render(true);$('#quest-search').focus();$('#quest-search').setSelectionRange(pos,pos)}});
document.addEventListener('submit',ev=>{if(ev.target.id==='game-context-form'){ev.preventDefault();savePlayContext();return;}if(ev.target.id==='branch-form'){ev.preventDefault();createProfile();}});
document.addEventListener('keydown',ev=>{if(!$('#modal').classList.contains('hidden')&&ev.key==='Tab'){const nodes=[...$('#modal').querySelectorAll('button:not(:disabled),input,textarea,summary,select,[tabindex="0"]')].filter(n=>n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last?.focus();}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first?.focus();}return;}if(ev.key==='Enter'&&ev.target.id==='plan-text'){ev.preventDefault();document.querySelector('[data-action="plan-add"]')?.click();return;}if(ev.key==='Escape')closeModal();if(ev.key==='Enter'&&ev.target.id==='global-search'){ev.preventDefault();search(ev.target.value);}if((ev.ctrlKey||ev.metaKey)&&ev.key==='f'&&$('#global-search')){ev.preventDefault();$('#global-search').focus()}});
window.p4g.onWindow(s=>{const entering=s.compact&&!windowMode.compact;if(entering){clearTimeout(toast.timer);$('#toast').classList.remove('show');ui.mainScroll=$('#content')?.scrollTop||0;ui.answerGroups=Array.from(document.querySelectorAll('.answer-group'),x=>x.open);}const changed=windowMode.compact!==s.compact||windowMode.mousePassthrough!==s.mousePassthrough||windowMode.pinned!==s.pinned;windowMode=s;state.settings.overlayOpacity=s.opacity;document.documentElement.style.setProperty('--overlay-opacity',s.opacity);document.body.classList.toggle('compact',s.compact);if(s.compact)closeModal();if(changed){render(true);if(!s.compact&&$('#content')){
  ui.choiceStrip=null;
  document.querySelectorAll('.answer-group').forEach((group,i)=>{if(ui.answerGroups?.[i]!==undefined)group.open=ui.answerGroups[i];});
  $('#content').scrollTop=ui.mainScroll||0;
}}});
window.p4g.onShortcuts(s=>{if(Object.values(s).some(v=>!v))toast('Una scorciatoia è già in uso: i pulsanti nell’app restano disponibili.');});
function planFeedback(result){if(result.ok){render(true);return;}toast(({empty:'Scrivi prima un obiettivo.',limit:'Hai già 30 obiettivi nella sessione.',duplicate:'Questo obiettivo è già nella lista.',missing:'Questo obiettivo non è più disponibile.',boundary:'L’obiettivo è già in questa posizione.'})[result.reason]||'Non è stato possibile aggiornare la lista.');}
async function leaveOverlay(){if(windowMode.compact){windowMode=await window.p4g.window('compact');document.body.classList.toggle('compact',windowMode.compact);}}
async function openPlanItem(id){const item=ensurePlan(profile()).items.find(v=>v.id===id);if(!item)return;await leaveOverlay();ui.tab='guida';ui.quest=null;ui.chapter=null;ui.journeyStep=null;if(item.kind==='margaret'){
  ui.view='margaret';ui.rank=Number(item.ref);render();
  document.querySelector('[data-margaret-request]')?.scrollIntoView({block:'start'});
  return;
}
if(item.kind==='calendar'){render();showCalendarDetail(item.ref);return;}if(item.kind==='quest'){questTrail=[];ui.view='quests';ui.quest=Number(item.ref);}else if(item.kind==='mastery'){ui.view='mastery';ui.masteryTab='expert';ui.masteryCategory='all';ui.masterySearch='';ui.masteryTopic=item.ref;}else if(item.kind==='chapter'&&Object.hasOwn(byId,item.ref)){ui.view='mastery';ui.masteryTab='today';render();modal(byId[item.ref].title,blocks(byId[item.ref]));return;}else if(item.kind==='route'){const [routeId,stepId]=item.ref.split('@');if(!routeGuideSteps[routeId])return;ui.view='ending:'+routeId;if(stepId&&routeGuideSteps[routeId].some(v=>v.id===stepId))ui.journeyStep=stepId;}render();}
function showCalendarDetail(id) {
  const row = EXTRA.calendar.find(entry => entry.id === id);
  if (!row) return toast(i18n.t('Questo obiettivo non è più disponibile.'));
  const lang = i18n.getLanguage();
  const chapter = byId[row.sectionId];
  const next = row.category==='lunch'?btn(e('Apri il ricettario'),'lunch-open','data-id="'+rawEsc(row.id)+'"','small'):chapter ? btn(e('Apri il capitolo') + ' →', 'mastery-chapter', 'data-section="' + rawEsc(row.sectionId) + '"', 'small') : '';
  const linked=profile().overlayPlan.items.some(item=>item.kind==='calendar' && item.ref===id);
  const pin=linked?'':btn(lang==='en'?'+ Add to session':'+ Nella sessione','calendar-pin','data-id="'+rawEsc(id)+'"','small');
  modal(row['title_' + lang], '<div class="calendar-detail"><p>' + rawEsc(row['body_' + lang]) + '</p><div class="desk-actions">' + next + pin + '</div></div>');
}
let pendingDate=null;
function reviewContext(draft,preview) {
  const branch=profile();
  const proposed=ensurePlayContext({playContext:draft});
  const old=branch.playContext.date;
  const lang=i18n.getLanguage();
  const groups=reviewDates(D.quests.quests,EXTRA.calendar,branch.quests,old,proposed,lang);
  const apply=()=>{
    if(profile()!==branch) return;
    const paused=contextChanged(branch.playContext,proposed)&&pauseForEdit();
    branch.playContext=proposed;
    ui.previewDate=null;
    if(preview) browseDay(null);
    else render(true);
    if(!paused)toast(i18n.t('Situazione aggiornata nel diario.'));
  };
  if(!groups.length) return apply();
  pendingDate=apply;
  modal('Prima di cambiare data',dateReviewBody(groups,old,proposed.date,lang,rawEsc),'date-review');
}
function savePlayContext() {
  const old=ensurePlayContext(profile());
  const month=$('#context-month').value, day=$('#context-day').value, error=$('#context-error');
  if(Boolean(month)!==Boolean(day)) {error.textContent=i18n.t('Scegli sia il mese sia il giorno.');return;}
  const date=month&&day?month+'-'+day:null;
  if(date && gameDay(date)===null) {error.textContent=i18n.t('Questa data non esiste nel calendario del gioco.');return;}
  const tri=id=>{const value=$('#'+id).value;return value==='true'?true:value==='false'?false:null;};
  error.textContent='';
  reviewContext({...old,date,route:$('#context-route').value,adachiRank:$('#context-adachi').value,
    marieRank:$('#context-marie').value,ngPlus:tri('context-ng'),flags:{...old.flags,
      marieSearch:tri('context-marieSearch'),hollowForest:tri('context-hollowForest'),decemberDungeon:tri('context-decemberDungeon')}},false);
}

// Counters can be used repeatedly mid-fight. Keep typed notes, scroll position
// and any unconfirmed route selections intact while the number changes.
function updateHaul(n) {
  const {id,delta}=n.dataset;
  if(!changeHaul(profile(),id,delta)) return;
  const compact=windowMode.compact;
  const selector='[data-haul="'+id+'"]';
  const keepFocus=document.activeElement===n;
  for(const meter of document.querySelectorAll(selector)) meter.outerHTML=haulView(id,profile(),i18n.getLanguage(),compact);
  const note=$('[data-haul-note="'+id+'"]');
  if(note) note.textContent=note.textContent.replace(/(Raccolti |Collected )\d+\//,(_,label)=>label+(profile().haul[id]||0)+'/');
  const next=$(selector+' [data-delta="'+delta+'"]:enabled') || $(selector+' button:enabled');
  if(keepFocus) next?.focus({preventScroll:true});
  persist();
}

function tripDraft(){
  const p=$('.ex-trip');
  return p && p.open ? selectedTrip(p) : null;
}
function restoreTrip(draft) {
  const panel=$('.ex-trip');
  if(!draft || !panel) return;
  panel.open=true;
  const inputs=[...panel.querySelectorAll('[name="trip-quest"]')];
  for(const input of inputs) input.checked=!input.disabled && draft.includes(+input.value);
  if(inputs[0]) refreshTrip(inputs[0]);
}
function addSelectedTrip(n) {
  const ids=selectedTrip(n.closest('.ex-trip'));
  const result=addTrip(profile(),D.quests.quests,ids,i18n.t);
  if(!result.ok) return planFeedback(result);
  render(true);
  toast(i18n.getLanguage()==='en'?'Added to session · '+result.count:'Aggiunte alla sessione · '+result.count);
}
const steamText=(it,en)=>i18n.getLanguage()==='en'?en:it;
function pauseForEdit() {
  if(profile().steam)profile().steam.edited=true;
  if(!suspendSteam(profile())) return false;
  ui.newerSlot=null;
  ui.syncStatus='paused';
  toast(steamText('Modifica manuale salvata. Sincronizzazione Steam in pausa.','Manual change saved. Steam sync paused.'));
  return true;
}
let steamBusy=false;
function refreshSteamStatus() {
  const branch=profile(), link=branch.steam, slots=ui.steamScan?.slots||[];
  const slot=slots.find(s=>s.key===link?.key);
  const kind=updateKind(branch,slot);
  ui.newerSlot=link?.following && slot ? slots.find(s=>s.account===slot.account && s.modified>slot.modified)?.slot:null;
  if(kind==='newer') {
    applySnapshot(branch,slot);
    ui.previewDate=null;
  }
  ui.syncStatus=kind==='same'||kind==='newer'?'current':kind;
  return kind;
}
function editingJournal(){
  return document.activeElement?.matches('input,textarea,[contenteditable="true"]') ||
    $('#plan-text')?.value || $('#modal:not(.hidden),.ex-trip[open],.master-context[open],[role="combobox"][aria-expanded="true"]');
}
async function scanSteam(manual=false){
  if(steamBusy || !(profile().steam?.following || ui.view==='steam')) return;
  steamBusy=true;
  try {
    const scan=await window.p4g.steamRead().catch(()=>({slots:[],accounts:0,skipped:0}));
    if(editingJournal() && !(manual && ui.view==='steam')) return;
    if(!profile().steam?.following && ui.view!=='steam')return;
    const prev=ui.syncStatus,other=ui.newerSlot;
    const changed=ui.view==='steam' && JSON.stringify(ui.steamScan)!==JSON.stringify(scan);
    ui.steamScan=scan;
    const kind=refreshSteamStatus();
    if(changed || kind==='newer' || prev!==ui.syncStatus || other!==ui.newerSlot){
      const widget=$('.plan-widget-body')?.scrollTop;
      render(true);
      if(widget && $('.plan-widget-body'))$('.plan-widget-body').scrollTop=widget;
    }
    if(manual && scan.slots.length && kind!=='older' && kind!=='unavailable')
      toast(steamText('Lettura completata','Scan complete'));
  } finally {steamBusy=false;}
}
function followSteam(key,copy) {
  const slot=ui.steamScan?.slots.find(s=>s.key===key);
  if(!slot)return;
  const result=steamBranch(state,slot,copy);
  if(result==='older') {
    // Show the warning in the existing journal before offering a separate copy.
    state.activeProfile=Object.keys(state.profiles).find(k=>state.profiles[k].steam?.following && state.profiles[k].steam.key===key);
  }
  ui.previewDate=null;
  ui.questOrigin=null;
  ui.quest=null;
  ui.choiceStrip=null;
  syncFusionLevels();
  refreshSteamStatus();
  render();
  if(result!=='older') toast(steamText('Collegato a ','Following ')+profile().name);
}
function addSteamGoals(){
  const branch=profile();
  const items=ensurePlan(branch).items;
  const pending=D.quests.quests.filter(q=>branch.quests[q.id]==='active' &&
    !items.some(item=>item.kind==='quest' && +item.ref===q.id));
  let added=0;
  for(const q of pending){
    const result=expeditionForQuest(q.id) ? addPlanItem(branch,collectionGoal(q,branch.quests,i18n.t)) : plan.addQuest(q.id);
    if(!result.ok){render(true);return planFeedback(result);}
    added++;
  }
  render(true);
  toast(steamText('Aggiunte alla sessione · ','Added to session · ')+added);
}
function watchBranch(){
  ui.newerSlot=null;
  ui.syncStatus=profile().steam?.following?'reading':'paused';
  void scanSteam();
}
i18n.observe(document.body);
watchBranch();
render();
setInterval(()=>void scanSteam(),8000);
