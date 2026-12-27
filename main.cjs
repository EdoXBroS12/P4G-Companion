const {app,BrowserWindow,ipcMain,globalShortcut,Menu,dialog,shell,screen}=require('electron');
const fs=require('fs'),path=require('path');
const ROOT=__dirname,CONTENT=path.join(ROOT,'content');
const {editionPdf}=require('./src/edition-pdf.cjs');
const qaIndex=process.argv.indexOf('--qa-data');if(qaIndex>=0&&process.argv[qaIndex+1])app.setPath('userData',path.resolve(process.argv[qaIndex+1]));
let win,compact=false,pinned=false,normalBounds,closing=false,overlayBounds,wasMaximized=false,pinBeforeCompact=false,mousePassthrough=false,passthroughShortcutReady=false;
const storePath=()=>path.join(app.getPath('userData'),'progress.json');
const DEFAULT_OVERLAY_OPACITY = 0.68;
const limitOverlayOpacity = value => Math.max(0.25, Math.min(1, value));
function migrateOverlaySetting(journal) {
 const settings = journal.settings;
 const old = settings.opacity;
 const value = Number.isFinite(settings.overlayOpacity) ? settings.overlayOpacity
   : old > 0 && old < 1 ? old : DEFAULT_OVERLAY_OPACITY;
 settings.overlayOpacity = limitOverlayOpacity(value);
 return journal;
}
const initial=()=>migrateOverlaySetting({schema:1,activeProfile:'comune',profiles:{comune:{name:'Comune · prima dei bivi',checks:{},quests:{},notes:{},fusionLevels:{}}},endings:{},fusionLevels:{},settings:{font:100,opacity:1,language:'it',personalContext:false},lastView:'home'});
let state;
const nativeText = (it, en) => state?.settings.language === 'en' ? en : it;
function record(v){return v&&typeof v==='object'&&!Array.isArray(v);}
function validate(s){return s&&s.schema===1&&record(s.profiles)&&s.profiles[s.activeProfile]&&Object.values(s.profiles).every(p=>record(p)&&typeof p.name==='string'&&record(p.checks)&&record(p.quests)&&record(p.notes))&&record(s.endings)&&record(s.fusionLevels)&&record(s.settings)&&Number.isFinite(s.settings.font)&&Number.isFinite(s.settings.opacity)&&JSON.stringify(s).length<5000000;}
function readState(){for(const suffix of ['', '.bak'])try{const s=JSON.parse(fs.readFileSync(storePath()+suffix,'utf8'));if(validate(s))return migrateOverlaySetting(s)}catch{}return initial();}
function saveState(s){if(!validate(s))throw Error(nativeText('File progressi non valido','Invalid journal file'));fs.mkdirSync(path.dirname(storePath()),{recursive:true});const tmp=storePath()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(s,null,2),'utf8');if(fs.existsSync(storePath()))fs.copyFileSync(storePath(),storePath()+'.bak');fs.renameSync(tmp,storePath());state=s;return true;}
function windowState(){return {compact,pinned,mousePassthrough,canPassthrough:passthroughShortcutReady,opacity:state.settings.overlayOpacity,visible:win?.isVisible()};}
function notify(){if(win&&!win.isDestroyed())win.webContents.send('window-state',windowState());}
function setMousePassthrough(value){
 if(value&&(!compact||!passthroughShortcutReady))throw Error(nativeText('La scorciatoia per riattivare i clic non è disponibile.','The shortcut to restore mouse input is unavailable.'));
 mousePassthrough=compact&&Boolean(value);win.setIgnoreMouseEvents(mousePassthrough,{forward:true});win.setFocusable(!mousePassthrough);
 if(!mousePassthrough&&compact)win.focus();notify();
}
function applyPin(){win.setAlwaysOnTop(pinned,process.platform==='win32'?'pop-up-menu':'floating');}
function toggleCompact(){
 if(!win)return;
 if(!compact){
  wasMaximized=win.isMaximized();normalBounds=wasMaximized?win.getNormalBounds():win.getBounds();pinBeforeCompact=pinned;
  if(wasMaximized)win.unmaximize();compact=true;
  const area=screen.getDisplayMatching(normalBounds).workArea;
  win.setMinimumSize(360,280);
  const wanted=overlayBounds||{x:area.x+area.width-460,y:area.y+35,width:440,height:Math.min(area.height-70,600)};
  win.setBounds({x:Math.max(area.x,Math.min(wanted.x,area.x+area.width-360)),y:Math.max(area.y,Math.min(wanted.y,area.y+area.height-280)),width:Math.min(wanted.width,area.width),height:Math.min(wanted.height,area.height)});
  pinned=true;applyPin();
 }else{
  overlayBounds=win.getBounds();setMousePassthrough(false);compact=false;pinned=pinBeforeCompact;applyPin();
  win.setMinimumSize(980,650);win.setBounds(normalBounds||{width:1360,height:900});if(wasMaximized)win.maximize();win.show();win.focus();
 }
 notify();
}
function togglePin(){pinned=!pinned;applyPin();notify();}
function toggleVisible(){if(win.isVisible()&&!win.isMinimized())win.hide();else{win.showInactive();if(win.isMinimized())win.restore();}notify();}
const safeRelative=p=>{if(typeof p!=='string'||p.includes('\0'))throw Error(nativeText('Percorso non valido','Invalid file path'));const full=path.resolve(CONTENT,p);if(!full.startsWith(CONTENT+path.sep))throw Error(nativeText('Percorso esterno alla guida','This file is outside the guide folder'));return full;};
function createWindow(){
 win=new BrowserWindow({width:1420,height:940,minWidth:980,minHeight:650,show:false,transparent:true,titleBarStyle:'hidden',titleBarOverlay:{height:28,color:'#00000000',symbolColor:'#f2f4fa'},backgroundColor:'#00000000',title:'P4G Companion',autoHideMenuBar:true,icon:path.join(ROOT,'build/icon.ico'),webPreferences:{preload:path.join(ROOT,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 // A native controls overlay keeps the alpha surface resizable on Windows.
 // The renderer reserves the controls row using the Window Controls Overlay CSS insets.

 win.loadFile(path.join(ROOT,'src/index.html'));
 win.once('ready-to-show',()=>{if(!process.argv.includes('--self-test'))win.show();notify();if(process.argv.includes('--self-test'))setTimeout(async()=>{try{const result=await win.webContents.executeJavaScript(`({title:document.title,hero:document.querySelector('.hero h1')?.textContent||'',routes:document.querySelectorAll('.sidebar [data-nav^="ending:"]').length,brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)})`);fs.mkdirSync(app.getPath('userData'),{recursive:true});fs.writeFileSync(path.join(app.getPath('userData'),'self-test.json'),JSON.stringify({...result,packaged:app.isPackaged,version:app.getVersion()},null,2));}finally{app.quit()}},1500);});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',(ev,url)=>{if(url!==win.webContents.getURL())ev.preventDefault()});
 win.on('close',()=>{closing=true;if(state)saveState(state)});
 const keys=[['Control+Shift+Space',toggleVisible],['Control+Shift+O',toggleCompact],['Control+Shift+T',togglePin],['Control+Shift+I',()=>{if(compact)setMousePassthrough(!mousePassthrough)}]];
 const shortcuts={};for(const[key,fn]of keys)shortcuts[key]=globalShortcut.register(key,fn);passthroughShortcutReady=!!shortcuts['Control+Shift+I'];
 win.webContents.on('did-finish-load',()=>win.webContents.send('shortcut-status',shortcuts));
}
app.whenReady().then(()=>{
 const readSteam=require('./src/steam-reader.cjs').createReader(qaIndex>=0?[path.join(app.getPath('userData'),'fixture-steam')]:undefined);
 ipcMain.handle('steam-read',ev=>{
   if(ev.sender!==win?.webContents || ev.senderFrame!==win.webContents.mainFrame) throw Error('Invalid request');
   return readSteam();
 });
 state=readState();Menu.setApplicationMenu(null);
 ipcMain.handle('data',()=>({guide:JSON.parse(fs.readFileSync(path.join(CONTENT,'data/guide_content.json'))),quests:JSON.parse(fs.readFileSync(path.join(CONTENT,'data/quests.json'))),saves:JSON.parse(fs.readFileSync(path.join(CONTENT,'data/save_plan.json'))),manifest:JSON.parse(fs.readFileSync(path.join(CONTENT,'data/manifest.json'))),margaret:JSON.parse(fs.readFileSync(path.join(CONTENT,'Margaret_Fusioni/data/guide_content.json'))),margaretManifest:JSON.parse(fs.readFileSync(path.join(CONTENT,'Margaret_Fusioni/data/manifest.json'))),fusion:JSON.parse(fs.readFileSync(path.join(CONTENT,'Margaret_Fusioni/data/fusion_data.json'))),state}));
 ipcMain.handle('extras-data',()=>Object.fromEntries([['calendar','calendar_advice.json'],['mastery','mastery_topics.json']].map(([key,name])=>{const p=path.join(CONTENT,'data',name);return [key,fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):[]]})));
 ipcMain.handle('endings-data',()=>JSON.parse(fs.readFileSync(path.join(CONTENT,'data/endings_research.json'))));
 ipcMain.handle('translations',()=>{const out={};for(const name of ['guide','quests','margaret','interface','core','overlay','workspace','dialogs','mastery']){const p=path.join(ROOT,'src/locales',name+'.en.json');if(fs.existsSync(p))Object.assign(out,JSON.parse(fs.readFileSync(p,'utf8')))}return out;});
 ipcMain.handle('save-state',(_,s)=>saveState(s));
 ipcMain.on('save-state-sync',(ev,s)=>{try{ev.returnValue={ok:saveState(s)}}catch(err){ev.returnValue={ok:false,error:err.message}}});
 ipcMain.handle('window',(_,action,value)=>{if(action==='compact')toggleCompact();if(action==='passthrough')setMousePassthrough(!mousePassthrough);if(action==='pin')togglePin();if(action==='hide')toggleVisible();if(action==='minimize')win.minimize();if(action==='opacity'&&Number.isFinite(value)){state.settings.overlayOpacity=limitOverlayOpacity(value);saveState(state);notify();}return windowState();});
 const journalFilter = () => [{name:nativeText('Diario del Companion (JSON)','Companion journal (JSON)'),extensions:['json']}];
 ipcMain.handle('export-state',async()=>{
  const {filePath} = await dialog.showSaveDialog(win,{
   title:nativeText('Esporta tutti i progressi e i rami','Export progress and journal branches'),
   buttonLabel:nativeText('Esporta','Export'),
   defaultPath:nativeText('P4G_Companion_progressi.json','P4G_Companion_progress.json'),filters:journalFilter(),
  });
  if(!filePath)return false;
  fs.writeFileSync(filePath,JSON.stringify(state,null,2));
  return true;
 });
 ipcMain.handle('import-state',async()=>{
  const {filePaths} = await dialog.showOpenDialog(win,{
   title:nativeText('Importa progressi Companion','Import Companion progress'),
   buttonLabel:nativeText('Importa','Import'),properties:['openFile'],filters:journalFilter(),
  });
  if(!filePaths[0])return null;
  const contents=fs.readFileSync(filePaths[0],'utf8');
  const invalidFile=()=>Error(nativeText('Formato del diario Companion non valido.','Invalid Companion journal format.'));
  let next;
  try { next=JSON.parse(contents); } catch { throw invalidFile(); }
  if(!validate(next))throw invalidFile();
  saveState(migrateOverlaySetting(next));
  return state;
 });
 ipcMain.handle('open-document',async(_,relative)=>{const src=safeRelative(relative);if(!['.pdf','.md','.txt','.csv','.json'].includes(path.extname(src).toLowerCase()))throw Error(nativeText('Formato non supportato','Unsupported file type'));const folder=path.join(app.getPath('userData'),'documenti');fs.mkdirSync(folder,{recursive:true});const dest=path.join(folder,path.basename(src));fs.copyFileSync(src,dest);return shell.openPath(dest);});
 ipcMain.handle('open-source',async(_,url)=>{if(typeof url==='string'&&/^https:\/\//.test(url))await shell.openExternal(url);});
 ipcMain.handle('edition-document',async(_,book,language)=>{
  const pdf=await editionPdf({root:ROOT,directory:path.join(app.getPath('userData'),'documenti'),version:app.getVersion(),book,language});
  return shell.openPath(pdf);
 });
 ipcMain.handle('progress-folder',()=>shell.openPath(app.getPath('userData')));
 createWindow();
});
app.on('window-all-closed',()=>app.quit());
app.on('will-quit',()=>globalShortcut.unregisterAll());
app.on('second-instance',()=>{if(win){win.show();win.focus()}});
if(!app.requestSingleInstanceLock())app.quit();
