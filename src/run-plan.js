import {ensurePlan,addPlanItem,MAX_PLAN_ITEMS} from './overlay-plan.js';
import {makeCollectionGoal,normalizeQuest} from './collection-model.js';

export function collectionGoal(q,states,t) {
  const row=normalizeQuest(q,{states,t});
  const goal=makeCollectionGoal(row,t);
  goal.labelMode=row.status==='todo'?'materials-first':'materials';
  return goal;
}

// Commit once, so a failed capacity/duplicate check never leaves a half-built trip.
export function addTrip(branch,quests,ids,t) {
  if(!ids.length) return {ok:false,reason:'empty'};
  const copy={overlayPlan:branch.overlayPlan};
  const items=ensurePlan(copy).items;
  if(items.length+ids.length>MAX_PLAN_ITEMS) return {ok:false,reason:'limit'};
  if(ids.includes(47) && (ids.includes(51) || branch.quests[51]==='active')) return {ok:false,reason:'conflict'};
  for(const id of ids) {
    const q=quests.find(q=>q.id===id);
    if(!q?.dungeon || branch.quests[id]==='done') return {ok:false,reason:'missing'};
    const result=addPlanItem(copy,collectionGoal(q,branch.quests,t));
    if(!result.ok) return result;
  }
  branch.overlayPlan=copy.overlayPlan;
  return {ok:true,count:ids.length};
}
