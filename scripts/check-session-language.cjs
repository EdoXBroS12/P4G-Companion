// Native regression for journals written before generated labels had an origin.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {_electron} = require('playwright');
const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p4g-language-'));
const calendar = require('../content/data/calendar_advice.json');
const facts = require('../content/data/mastery_topics.json');
const save = calendar.find(row => row.id === 'december-three-save');
const topic = facts.find(row => row.id === 'margaret_secret_boss');
const quest = require('../content/data/quests.json').quests[3];
const custom = 'La tua sessione';
const profile = {name:'Comune · prima dei bivi',checks:{},quests:{},notes:{},fusionLevels:{},
  overlayPlan:{schema:1,items:[
    {id:'old-calendar',kind:'calendar',ref:save.id,text:save.title_it,done:true},
    {id:'old-topic',kind:'mastery',ref:topic.id,text:topic.title_en,done:false},
    {id:'my-note',kind:'manual',ref:'',text:custom,done:false},
    {id:'old-q4',kind:'quest',ref:'4',text:'Q04 · '+quest.name_it,done:false},
    {id:'old-empress',kind:'margaret',ref:'10',text:'Margaret 10 · Trumpeter + Mind Charge',done:false},
  ]}};
const other = {...structuredClone(profile),name:custom};
const state = {schema:1,profiles:{comune:profile,other},activeProfile:'comune',endings:{},fusionLevels:{},
  lastView:'plan',settings:{font:100,opacity:1,language:'it',personalContext:false}};
fs.writeFileSync(path.join(dir,'progress.json'),JSON.stringify(state));
let app;
async function run() {
  const packaged = process.env.P4G_TEST_EXE;
  app = await _electron.launch({executablePath:packaged || path.join(root,'node_modules/electron/dist/electron.exe'),
    args:[...(packaged ? [] : [root]), '--qa-data', dir]});
  const page = await app.firstWindow();
  const values = () => page.locator('.plan-item-edit').evaluateAll(nodes => nodes.map(node => node.value));
  const switchTo = async language => {
    await page.locator(`.language-switch [data-value="${language}"]`).click();
    await page.waitForFunction(lang => document.documentElement.lang === lang,language);
  };
  await page.locator('.plan-item-edit').first().waitFor();
  const expectedIT = [save.title_it,topic.title_it,custom,'Q04 · Ottieni una Statua di angelo','Margaret 10 · Trombettiere + Concentrazione'];
  const expectedEN = [save.title_en,topic.title_en,custom,'Q04 · Acquire an Angel Statue','Margaret 10 · Trumpeter + Mind Charge'];
  assert.deepEqual(await values(),expectedIT);
  await switchTo('en');
  assert.deepEqual(await values(),expectedEN);
  await page.locator('.toolbar .profile-name .p4g-select-trigger').click();
  assert.ok(await page.getByRole('option',{name:custom,exact:true}).isVisible());
  await page.keyboard.press('Escape');
  await page.locator('.plan-launch [data-action="compact"]').click();
  const widget = page.locator('.plan-widget');
  await widget.waitFor();
  assert.deepEqual(await widget.locator('.plan-item-text').allTextContents(),expectedEN);
  assert.equal(await widget.locator('[data-plan-check="old-calendar"]').isChecked(),true);
  assert.equal(await widget.locator('.plan-widget-branch').innerText(),'Shared · before the branches');
  await widget.locator('[data-action="plan-main"]').click();
  const edited = page.locator('[data-plan-text="old-topic"]');
  await edited.fill(topic.title_it);
  await edited.press('Tab');
  await switchTo('it'); await switchTo('en');
  assert.deepEqual(await values(),expectedEN.with(1,topic.title_it));
  const stored = JSON.parse(fs.readFileSync(path.join(dir,'progress.json'),'utf8'));
  assert.equal(stored.profiles.comune.overlayPlan.items[1].labelMode,'custom');
  assert.deepEqual(stored.profiles.other.overlayPlan,other.overlayPlan);
  console.log('PASS existing Italian/English pins, custom text, named branch, real overlay and persisted edit');
}
run().catch(error => {console.error(error);process.exitCode=1;}).finally(async () => {if (app) await app.close();});
