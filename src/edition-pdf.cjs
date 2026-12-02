const {BrowserWindow} = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const pending = new Map();

async function writeEdition(root, target, book, language) {
  const win = new BrowserWindow({show:false,webPreferences:{
    preload:path.join(root,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,
  }});
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    await win.loadFile(path.join(root,'src/edition.html'),{query:{book,language}});
    const count = await win.webContents.executeJavaScript('window.editionReady');
    if (!Number.isInteger(count) || count < 1) throw Error('Empty guide');
    const bytes = await win.webContents.printToPDF({printBackground:true,preferCSSPageSize:true,pageSize:'A4',generateTaggedPDF:true});
    await fs.writeFile(temporary,bytes,{flag:'wx'});
    await fs.rename(temporary,target);
    return target;
  } finally {
    win.destroy();
    await fs.rm(temporary,{force:true});
  }
}

/** Volumes are independent of journal state. Coalesce simultaneous opens of the same edition. */
async function editionPdf({root, directory, version, book, language}) {
  if (!['guide','margaret'].includes(book) || !['it','en'].includes(language)) throw Error('Invalid edition');
  await fs.mkdir(directory,{recursive:true});
  const target=path.join(directory,`P4G-${book}-${language.toUpperCase()}-${version}.pdf`);
  try { if ((await fs.stat(target)).size > 0) return target; } catch (error) {if(error.code!=='ENOENT')throw error;}
  if (!pending.has(target)) {
    pending.set(target,writeEdition(root,target,book,language).finally(()=>pending.delete(target)));
  }
  return pending.get(target);
}
module.exports = {editionPdf};
