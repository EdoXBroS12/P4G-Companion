/** Manual game calendar. April 2011–March 2012; never reads the system date. */
const DAY=86400000,START=Date.UTC(2011,3,1);
export const PLAY_ROUTES=['any','bad1','bad2','bad3','complice','normal','true','golden'];
const ACTIVITY_FLAGS = [
 'kanjiRescued', 'riseRescued', 'voidQuestCompleted', 'naotoRescued', 'nanakoRescued',
 'bookWitchDetectiveObtained', 'bookPolylandObtained', 'bookOchaObtained',
 'bookDivineWayObtained', 'threeNanakoVisitsCompleted', 'femaleGekkouUniformsObtained'
];
export const CONTEXT_FLAGS=['marieSearch','hollowForest','decemberDungeon',...ACTIVITY_FLAGS];
export function gameDay(value){
 const match=/^(\d{2})-(\d{2})$/.exec(typeof value==='string'?value:'');if(!match)return null;
 const month=Number(match[1]),day=Number(match[2]);if(month<1||month>12||day<1||day>31)return null;
 const year=month>=4?2011:2012,date=new Date(Date.UTC(year,month-1,day));
 return date.getUTCMonth()===month-1&&date.getUTCDate()===day?Math.round((date-START)/DAY):null;
}
export function questDate(value){const m=/^(\d{2})\/(\d{2})$/.exec(typeof value==='string'?value:'');return m?`${m[2]}-${m[1]}`:null;}
const rank=value=>value!==null&&value!==''&&Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<=10?Number(value):null;
export function ensurePlayContext(profile){
 const raw=profile.playContext&&typeof profile.playContext==='object'?profile.playContext:{};
 profile.playContext={schema:1,date:gameDay(raw.date)!==null?raw.date:null,route:PLAY_ROUTES.includes(raw.route)?raw.route:'any',adachiRank:rank(raw.adachiRank),marieRank:rank(raw.marieRank),ngPlus:typeof raw.ngPlus==='boolean'?raw.ngPlus:null,flags:Object.fromEntries(CONTEXT_FLAGS.map(key=>[key,typeof raw.flags?.[key]==='boolean'?raw.flags[key]:null]))};
 return profile.playContext;
}
export function availableFrom(quest,date){const start=gameDay(questDate(quest.available_from)),today=gameDay(date);return start===null||today===null?null:today>=start;}
export function daysUntil(from,to){const a=gameDay(from),b=gameDay(to);return a===null||b===null?null:b-a;}
export function matchesConditions(row,context,states={}){
 const rules=row.conditions||{};
 if(rules.routesAny?.length&&context.route!=='any'&&!rules.routesAny.includes(context.route))return false;
 const ranks=rules.ranksBelow||rules.rankBelow||{};
 for(const [key,limit]of Object.entries(ranks)){const value=context[key+'Rank'];if(value!==null&&value!==undefined&&value>=limit)return false;}
 if(rules.questsIncompleteAny?.length&&rules.questsIncompleteAny.every(id=>states[id]==='done'))return false;
 if(rules.flagsNotTrue?.some(key=>context.flags?.[key]===true))return false;
 if(rules.ngPlus===true&&context.ngPlus===false)return false;
 return true;
}
export function relevantAdvice(rows,context,states={},lookahead=14){
 const today = gameDay(context.date);
 if (today === null) return [];
 const groupOrder = {upcoming: 0, ongoing: 1, planning: 2};
 const severity = {critical: 0, missable: 1, tip: 2};
 const result = [];
 for (const row of rows) {
  const from = gameDay(row.from), to = gameDay(row.to);
  if (from === null || to === null || to < today || from > today + lookahead || !matchesConditions(row, context, states)) continue;
  const dayOnly = row.nightOnlyDates && [0,1,5].includes(context.adachiRank);
  const dates = [row.eventDate || row.from, ...(row.followUpDates || [])]
    .filter(date => !dayOnly || !row.nightOnlyDates.includes(date));
  if (!dates.length) continue;
  const focusDate = dates.find(date => daysUntil(context.date, date) >= 0) || dates.at(-1);
  const eventIn = daysUntil(context.date, focusDate);
  const agendaGroup = eventIn < 0 ? 'ongoing' : eventIn <= lookahead ? 'upcoming' : 'planning';
  result.push({...row, focusDate, eventIn, agendaGroup, startsIn: Math.max(0, from - today)});
 }
 return result.sort((a,b) => groupOrder[a.agendaGroup] - groupOrder[b.agendaGroup]
  || Number(a.category === 'lunch' && a.eventIn > 0) - Number(b.category === 'lunch' && b.eventIn > 0)
  || Math.abs(a.eventIn) - Math.abs(b.eventIn)
  || (severity[a.severity] ?? 2) - (severity[b.severity] ?? 2)
  || a.id.localeCompare(b.id));
}
// These flags belong to the activity itself. A condition such as decemberDungeon
// on Marie's Social Link card is only a cutoff and must not be toggled by it.
export function calendarActivityFlag(row) {
 return row?.conditions?.flagsNotTrue?.find(flag => ACTIVITY_FLAGS.includes(flag)) || null;
}
export function setCalendarCompletion(profile, row, completed) {
 const flag = calendarActivityFlag(row);
 if (!flag || typeof completed !== 'boolean') return false;
 ensurePlayContext(profile).flags[flag] = completed || null;
 return true;
}
export function questTiming(quest,date){
 const due=questDate(quest.deadline),distance=daysUntil(date,due);
 return {canCheckDate:availableFrom(quest,date),safeTarget:due,distance,kind:quest.deadline?'recommended':'unknown'};
}
export function questTargets(quests, states, date, lookahead=14) {
 const upcoming = [], past = [];
 for (const q of quests) {
  if (states[q.id] === 'done') continue;
  const timing = questTiming(q, date);
  if (timing.distance === null || timing.canCheckDate === false || timing.distance > lookahead) continue;
  (timing.distance < 0 ? past : upcoming).push({q, timing});
 }
 const byProximity = (a,b) => Math.abs(a.timing.distance) - Math.abs(b.timing.distance) || a.q.id - b.q.id;
 return {upcoming: upcoming.sort(byProximity), past: past.sort(byProximity)};
}
export function formatGameDate(value,language='it'){
 if(gameDay(value)===null)return '';
 const [m,d]=value.split('-').map(Number);
 return new Intl.DateTimeFormat(language==='en'?'en-GB':'it-IT',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(m>=4?2011:2012,m-1,d)));
}
