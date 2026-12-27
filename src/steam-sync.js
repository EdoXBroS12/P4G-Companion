import {ensurePlayContext,gameDay} from './play-context.js';

// A journal branch follows a single account and slot. The rest of the journal,
// including custom goals and hand-counted materials, is never sourced from Steam.
export function applySnapshot(branch,slot) {
  const prior=ensurePlayContext(branch);
  branch.playContext={...prior,date:slot.date,ngPlus:slot.clears>0,adachiRank:slot.adachiRank,
    marieRank:slot.marieRank,flags:{...prior.flags,...slot.flags}};
  branch.quests={...slot.quests};
  const {key,slot:number,modified,seconds,clears,phase,level,inventory,foxRank,margaretRank}=slot;
  branch.steam={key,slot:number,modified,seconds,clears,phase,level,inventory:{...inventory},
    foxRank,margaretRank,following:true};
}

export function updateKind(branch,slot) {
  const old=branch.steam;
  if(!old?.following) return 'paused';
  if(!slot || old.key!==slot.key) return 'unavailable';
  if(old.modified===slot.modified) return 'same';
  if(slot.modified<old.modified || slot.clears!==old.clears || slot.seconds<old.seconds ||
     gameDay(slot.date)<gameDay(branch.playContext?.date) ||
     (slot.date===branch.playContext?.date && slot.phase<old.phase) ||
     slot.level<old.level || slot.foxRank<old.foxRank || slot.margaretRank<old.margaretRank ||
     slot.adachiRank<branch.playContext?.adachiRank || slot.marieRank<branch.playContext?.marieRank ||
     Object.entries(branch.quests).some(([id,s])=>s==='done'?slot.quests[id]!=='done':s==='active'&&!slot.quests[id]) ||
     Object.keys(slot.flags).some(k=>branch.playContext?.flags?.[k]===true && !slot.flags[k])) return 'older';
  return 'newer';
}

export function steamBranch(state,slot,copy=false) {
  const linked=Object.entries(state.profiles).find(([,b])=>b.steam?.following && b.steam.key===slot.key);
  if(linked && !copy) {
    const [id,branch]=linked;
    const mode=updateKind(branch,slot);
    if(mode==='older') return 'older';
    if(mode==='newer') applySnapshot(branch,slot);
    state.activeProfile=id;
    return 'selected';
  }
  const id='steam-'+globalThis.crypto.randomUUID();
  const base=state.profiles[state.activeProfile];
  const branch=structuredClone(base);
  if(linked) linked[1].steam.following=false;
  const name='Steam · '+String(slot.slot).padStart(2,'0');
  const used=new Set(Object.values(state.profiles).map(p=>p.name));
  branch.name=name;
  for(let n=2;used.has(branch.name);n++) branch.name=name+' ('+n+')';
  // Copy the player's manual annotations. Do not copy a previous slot's unverified
  // story flags across a new playthrough or back into an earlier save.
  const before=ensurePlayContext(branch);
  if(base.steam || (before.date && gameDay(before.date)>gameDay(slot.date)) ||
     (before.ngPlus!==null && before.ngPlus!==(slot.clears>0))) {
    before.flags={};
    branch.haul={};
    branch.overlayPlan={schema:1,items:[]};
    branch.checks={};
    delete branch.position;
  }
  applySnapshot(branch,slot);
  ensurePlayContext(branch);
  state.profiles[id]=branch;
  state.activeProfile=id;
  return 'created';
}

export function suspendSteam(branch) {
  if(!branch.steam?.following) return false;
  branch.steam.following=false;
  return true;
}

export function contextChanged(old,next) {
  return ['date','adachiRank','marieRank','ngPlus'].some(k=>old[k]!==next[k]) ||
    ['kanjiRescued','riseRescued','voidQuestCompleted','naotoRescued','nanakoRescued','decemberDungeon']
      .some(k=>old.flags?.[k]!==next.flags?.[k]);
}
