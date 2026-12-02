// Native Windows acceptance check. Install Playwright separately or expose it via NODE_PATH.
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const {_electron} = require('playwright');

async function check() {
  const root=path.dirname(__dirname);
  const scratch=await fs.mkdtemp(path.join(os.tmpdir(),'p4g-edition-'));
  const out=process.env.P4G_QA_EDITIONS || scratch;
  await fs.mkdir(out,{recursive:true});
  const exe=process.env.P4G_TEST_EXE;
  const app=await _electron.launch({executablePath:exe || path.join(root,'node_modules/electron/dist/electron.exe'),
    args:[...(exe?[]:[root]),'--qa-data',scratch]});
  try {
    const page=await app.firstWindow();page.setDefaultTimeout(20000);
    await page.locator('.language-switch').waitFor();
    // Exercise the real print IPC, suppressing only the launch of an external PDF reader.
    await app.evaluate(({shell})=>{globalThis.editionPaths=[];shell.openPath=async p=>{globalThis.editionPaths.push(p);return '';};});
    for (const language of ['it','en']) {
      await page.locator('.language-switch [data-value="'+language+'"]').click();
      const link=page.locator('.sidebar [data-nav="sources"]');
      if (!await link.isVisible()) await link.locator('xpath=ancestor::details').locator('summary').first().click();
      await link.click();
      for (const book of ['guide','margaret']) {
        await page.locator('[data-action="edition-pdf"][data-book="'+book+'"]').click();
        let target;
        const start=Date.now();
        while(Date.now()-start<90000) {
          target=await app.evaluate((_,args)=>globalThis.editionPaths.find(p=>p.includes(args)), 'P4G-'+book+'-'+language.toUpperCase()+'-');
          if(target)break;
          await new Promise(resolve=>setTimeout(resolve,300));
        }
        assert.ok(target,'PDF failed to open: '+book+' '+language);
        const bytes=await fs.readFile(target);
        assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
        await fs.writeFile(path.join(out,path.basename(target)),bytes);
        console.log('PASS',path.basename(target),bytes.length);
      }
      await page.locator('.sidebar [data-nav="roadmap"]').click();
      assert.equal(await page.locator('.pub-map .pub-outcome').count(),7);
      await page.locator('.pub-outcome[data-nav="ending:complice"]').click();
      await page.locator('[data-action="route-tab"][data-value="schede"]').click();
      const section=page.locator('.pub-thumb[data-id="03_dicembre"]');
      await section.click();
      const first=language==='it'?'"Un momento..."':'"Wait a second here..."';
      assert.ok(await page.locator('.pub-modal').getByText(first,{exact:true}).isVisible());
      await page.locator('.pub-head').screenshot({path:path.join(out,'sheet-'+language+'.png')});
      await page.locator('[data-action="close-modal"]').click();
    }
    console.log('Verified four offline PDF editions and the bilingual illustrated reader:',out);
  } finally {await app.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
