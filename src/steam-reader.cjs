'use strict';
// Local Windows Steam saves only. No path or save bytes are accepted from the renderer.
// The provenance of the fields and limitations are in content/sources/steam.md.
const fs=require('node:fs/promises');
const path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {createHash}=require('node:crypto');
const ACCEPTED=[278,258,260,256,257,259,261,268,275,281,285,291,296,297,303,
  262,265,263,6401,269,280,304,264,266,6400,270,276,267,271,272,315,317,274,
  277,273,283,6404,318,279,282,6402,302,284,286,289,290,6403,287,294,292,
  288,293,295,6405,305,298,299,300,301,319,6406,311,312,316,314,6407,6408,6409,313];
const ITEMS={3:1003,4:978,5:979,6:980,8:841,13:1013,16:982,17:984,18:769,23:983,24:985,
  25:2101,26:987,27:990,28:986,29:988,31:1458,32:1010,33:1477,34:1286,35:989,36:992,
  38:2100,39:991,40:1500,44:993,46:1438,47:1356,48:994,49:998,50:996,51:995,
  52:997,54:852,56:999,57:1000,58:1001,59:1002,60:1008,62:1509,63:1517,66:1521,67:2147};
const rescues=['kanjiRescued','riseRescued','voidQuestCompleted','naotoRescued','nanakoRescued','decemberDungeon'];
const pairSize=[217937,884];
const idFor=text=>createHash('sha256').update(text).digest('hex').slice(0,24);
function parseSlot(data,meta) {
  if(data.length!==pairSize[0] || meta.length!==pairSize[1] ||
     meta.toString('ascii',0,8)!=='SAVE0001' || data.readUInt32LE(4608)!==832) return null;
  const day=data.readUInt16LE(6484), phase=data.readUInt16LE(6486);
  if(day>365 || phase>5 || day!==data.readUInt16LE(4) || phase!==data.readUInt16LE(6)) return null;
  const date=new Date(Date.UTC(2011,3,1+day)).toISOString().slice(5,10);
  const title=meta.toString('utf8',108,236).split('\0')[0];
  const details=meta.toString('utf8',236,748).split('\0')[0].replace(/\r/g,'');
  const label=/^(?:Date|Data):(\d\d)\/(\d\d):([^\n]+)$/m.exec(details);
  const clock=/^(?:Play Time|Tempo di gioco):(\d+):(\d\d):(\d\d)$/m.exec(details);
  const clears=/^(?:Times Cleared|Completamenti):(\d+)$/m.exec(details);
  if(!label || !clock || !clears || date!==label[1]+'-'+label[2] ||
      !title.startsWith(label[1]+'/'+label[2]+':'+label[3]+':')) return null;
  // Cross-check recognizable localized labels as well as both numerical fields.
  const phases=[['early morning','mattino presto','mattina presto'],['morning','mattina'],
    ['lunchtime','pausa pranzo'],['afternoon','pomeriggio'],['after school','dopo scuola'],['evening','sera']];
  const named=phases.findIndex(labels=>labels.includes(label[3].trim().toLowerCase().replace(/\s+/gu,' ')));
  if((named>=0 && named!==phase) || Number(clock[2])>59 || Number(clock[3])>59)return null;
  const seconds=Number(clock[1])*3600+Number(clock[2])*60+Number(clock[3]);
  if(!Number.isSafeInteger(seconds) || Math.abs(data.readUInt32LE(8)/30-seconds)>2) return null;
  const links={};
  for(let i=0;i<23;i++){
    const base=6512+16*i, id=data.readUInt16LE(base), rank=data[base+2];
    if(!id) continue;
    if(rank>10) return null;
    links[id]=rank;
  }
  const flag=id=>Boolean(data[4612+(id>>3)] & (1<<(id%8)));
  const quests={};
  ACCEPTED.forEach((start,i)=>{
    const done=start+(start>=6400?32:64);
    if(flag(done)) quests[i+1]='done';
    else if(flag(start)) quests[i+1]='active';
  });
  const inventory=Object.fromEntries(Object.entries(ITEMS).map(([id,index])=>[id,data[136+index]]));
  const flags=Object.fromEntries(rescues.map((key,i)=>[key,flag(i+18)]));
  return {date,phase,seconds,clears:Number(clears[1]),level:data[3290],quests,flags,inventory,
    adachiRank:links[32]??links[31]??0,marieRank:links[34]??links[33]??0,
    margaretRank:links[20]??0,foxRank:links[13]??0};
}

async function steamPaths() {
  const paths=[];
  if(process.platform!=='win32') return paths;
  try {
    const reg=path.join(process.env.SystemRoot||'C:\\Windows','System32','reg.exe');
    const {stdout}=await promisify(execFile)(reg,['query','HKCU\\Software\\Valve\\Steam','/v','SteamPath'],{windowsHide:true,timeout:2500});
    const p=/SteamPath\s+REG_SZ\s+([^\r\n]+)/i.exec(stdout)?.[1]?.trim();
    if(p && /^[a-z]:[\\/]/i.test(p)) paths.push(p);
  } catch {}
  for(const name of ['ProgramFiles(x86)','ProgramFiles']) if(process.env[name]) paths.push(path.join(process.env[name],'Steam'));
  return [...new Set(paths.map(p=>path.resolve(p).toLowerCase()))];
}
async function ordinaryDir(folder) {
  const st=await fs.lstat(folder).catch(()=>null);
  return st?.isDirectory() && !st.isSymbolicLink();
}
async function discover(roots) {
  const result=[];
  for(const root of roots) {
    const users=path.join(root,'userdata');
    if(!await ordinaryDir(users)) continue;
    const entries=await fs.readdir(users,{withFileTypes:true}).catch(()=>[]);
    for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name))) {
      if(!entry.isDirectory() || !/^\d{1,15}$/.test(entry.name)) continue;
      const game=path.join(users,entry.name,'1113000'), folder=path.join(game,'remote');
      if(await ordinaryDir(game) && await ordinaryDir(folder)) result.push(folder);
    }
  }
  return result;
}
async function readPair(folder,slot,account,cache) {
  const base=path.join(folder,'data'+String(slot).padStart(4,'0'));
  const files=[base+'.bin',base+'.binslot'];
  const stats=()=>Promise.all(files.map(file=>fs.lstat(file)));
  const before=await stats();
  if(before.some((stat,i)=>!stat.isFile() || stat.isSymbolicLink() || stat.size!==pairSize[i])) return null;
  const stamp=before.map(s=>s.mtimeMs+':'+s.ctimeMs).join('|');
  const key=idFor(process.platform==='win32'?base.toLowerCase():base);
  if(cache?.get(key)?.stamp===stamp) return {...cache.get(key).record,account};
  const buffers=await Promise.all(files.map(file=>fs.readFile(file)));
  const after=await stats();
  if(after.some((s,i)=>s.mtimeMs!==before[i].mtimeMs || s.ctimeMs!==before[i].ctimeMs || s.size!==pairSize[i]))return null;
  const values=parseSlot(...buffers);
  if(!values) return null;
  const record={...values,account,slot,key,modified:Math.floor(before[0].mtimeMs)};
  cache?.set(key,{stamp,record});
  return record;
}

function createReader(fixedRoots) {
  const cache=new Map();
  let roots;
  return async ()=>{
    roots??=fixedRoots??await steamPaths();
    const folders=await discover(roots);
    const slots=[];
    let skipped=0;
    for(const [index,folder] of folders.entries()){
      const names=await fs.readdir(folder).catch(()=>[]);
      const numbers=new Set(names.map(s=>/^data00(\d{2})\.(?:bin|binslot)$/i.exec(s)?.[1]).filter(Boolean).map(Number));
      for(const slot of numbers){
        if(!slot) continue;
        const result=await readPair(folder,slot,index+1,cache).catch(()=>null);
        if(result) slots.push(result);else skipped++;
      }
    }
    slots.sort((a,b)=>b.modified-a.modified||a.account-b.account||a.slot-b.slot);
    return {slots,skipped,accounts:folders.length};
  };
}

module.exports={parseSlot,createReader};
