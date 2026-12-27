// Native acceptance check. Install Playwright separately or expose it via NODE_PATH.
// P4G_TEST_EXE optionally points at the EXE extracted from a Windows release.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright');
const {endingTextReference} = require('../tests/ending-text-reference.cjs');

const root = path.resolve(__dirname, '..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'p4g-session-check-'));
const profilePath = path.join(scratch, 'diary');
const pictures = process.env.P4G_QA_SCREENSHOTS || scratch;
const calendar = require('../content/data/calendar_advice.json');
const books = ['book-witch-detective', 'book-polyland'].map(id => calendar.find(row => row.id === id));
const errors = [];
let app;
let page;

async function launch() {
  const executablePath = process.env.P4G_TEST_EXE || path.join(root, 'node_modules/electron/dist/electron.exe');
  const args = [...(process.env.P4G_TEST_EXE ? [] : [root]), '--qa-data', profilePath];
  app = await _electron.launch({ executablePath, args, timeout: 60000 });
  if (process.env.P4G_TEST_EXE) {
    const runtime = await app.evaluate(({app}) => ({packaged: app.isPackaged, version: app.getVersion(), entry: app.getAppPath()}));
    assert.ok(runtime.packaged);
    assert.equal(runtime.version, require('../package.json').version);
    assert.equal(path.basename(runtime.entry), 'app.asar');
  }
  page = await app.firstWindow();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  await page.locator('.sidebar').waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
}

async function navigate(view) {
  await page.locator('.sidebar [data-nav="' + view + '"]').click();
}

async function chooseLanguage(language) {
  await page.locator('.language-switch [data-value="' + language + '"]').click();
  await page.waitForFunction(value => document.documentElement.lang === value, language);
}

async function chooseOption(id, value) {
  const control = page.locator('.p4g-select:has(select#' + id + ')');
  const label = await control.locator('option[value="' + value + '"]').textContent();
  await control.getByRole('combobox').click();
  const list = page.getByRole('listbox');
  await list.getByRole('option', {name: label, exact: true}).click();
  assert.equal(await control.locator('select').inputValue(), value);
}

async function updateDate(month, day, setup = false) {
  await navigate('home');
  await page.locator('.home-run-card [data-action="home-context"]').click();
  assert.ok(await page.locator('.master-context').evaluate(node => node.open));
  await chooseOption('context-month', month);
  await chooseOption('context-day', day);
  if (setup) {
    await page.locator('#context-route').selectOption('golden');
    await page.locator('#context-adachi').selectOption('6');
    await page.locator('#context-marie').selectOption('2');
    await page.locator('#context-ng').selectOption('true');
  }
  await page.locator('#game-context-form button[type=submit]').click();
  if (await page.locator('.date-review [data-action="date-confirm"]').isVisible()) {
    await page.locator('.date-review [data-action="date-confirm"]').click();
  }
  await navigate('home');
}

async function screenshot(locator, filename) {
  await page.waitForFunction(() => Number(getComputedStyle(document.getElementById('toast')).opacity) === 0);
  await locator.scrollIntoViewIfNeeded();
  await locator.screenshot({path: path.join(pictures, filename), animations:'disabled'});
}

async function assertFits(selector) {
  const overflows = await page.locator(selector).evaluateAll(nodes => nodes
    .filter(node => node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 2)
    .map(node => ({ element: node.className, content: node.scrollWidth, visible: node.clientWidth })));
  assert.deepEqual(overflows, []);
}

async function setWindowWidth(width, height) {
  await app.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(...size), [width, height]);
  await page.waitForFunction(expected => Math.abs(window.outerWidth - expected) < 3, width);
}

async function currentState() {
  return page.evaluate(async () => (await window.p4g.getData()).state);
}

async function checkFlow() {
  const {localizedTerm, gameQuestTitle} = await import('../src/game-terms.js');
  fs.mkdirSync(pictures, {recursive: true});
  await launch();
  await navigate('home');
  assert.match(await page.locator('.home-run-empty').innerText(), /data/i);
  await updateDate('05', '22', true);
  let card = page.locator('.home-run-card');
  const firstBook = books[0];
  const secondBook = books[1];
  assert.equal(await card.locator('[data-action="calendar-pin"]').getAttribute('data-id'), firstBook.id);
  assert.ok((await card.innerText()).includes(localizedTerm(firstBook.title_it,'it')));
  assert.match(await card.innerText(), /Rango 6/);
  await screenshot(card, 'run-it.png');
  await chooseLanguage('en');
  assert.ok((await card.innerText()).includes(firstBook.title_en));
  assert.match(await card.innerText(), /Rank 2/);
  await screenshot(card, 'run-en.png');
  await setWindowWidth(980, 720);
  await assertFits('.home-run-card,.home-run-reminder,.home-run-stats,.home-run-card .desk-actions');
  await card.locator('[data-action="calendar-pin"]').click();
  await updateDate('07', '15');
  assert.equal(await card.locator('[data-action="calendar-pin"]').getAttribute('data-id'), secondBook.id);
  await card.locator('[data-action="calendar-pin"]').click();
  await navigate('plan');
  const tasks = page.locator('.plan-item textarea');
  assert.deepEqual(await tasks.evaluateAll(nodes => nodes.map(n => n.value)), books.map(row => row.title_en));
  console.log('PASS dated recommendations, bilingual card and two distinct book reminders');

  await page.locator('.toolbar [data-action="new-profile"]').click();
  const fieldBounds = await page.locator('.branch-modal .dialog-field').evaluate(field => {
    const bounds = selector => field.querySelector(selector).getBoundingClientRect();
    return { labelBottom: bounds('label').bottom, inputTop: bounds('input').top,
      labelLeft: bounds('label').left, inputLeft: bounds('input').left };
  });
  assert.ok(fieldBounds.inputTop > fieldBounds.labelBottom);
  assert.ok(Math.abs(fieldBounds.labelLeft - fieldBounds.inputLeft) <= 1);
  await assertFits('.branch-modal,.dialog-field,.dialog-actions');
  await page.locator('#new-profile-name').fill('Golden · session B');
  await page.locator('[data-action="create-profile"]').click();
  const clone = await page.locator('#profile').inputValue();
  assert.notEqual(clone, 'comune');
  await page.locator('.plan-launch [data-action="compact"]').click();
  const widget = page.locator('.plan-widget');
  await widget.waitFor();
  assert.equal(await widget.locator('.plan-item').count(), 2);
  assert.deepEqual(await widget.locator('.plan-item-text').allTextContents(), books.map(row => row.title_en));
  assert.ok(await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].isAlwaysOnTop()));
  await setWindowWidth(360, 480);
  await assertFits('.plan-widget,.plan-widget-header,.plan-widget-footer,.plan-item');
  await widget.locator('[data-plan-check]').first().check();
  assert.equal(await widget.locator('[role="progressbar"]').getAttribute('aria-valuenow'), '1');
  await widget.locator('[data-action="plan-open"]').last().click();
  const dialog = page.getByRole('dialog');
  assert.ok((await dialog.innerText()).includes(secondBook.title_en));
  assert.ok((await dialog.innerText()).includes(secondBook.body_en));
  await dialog.locator('[data-action="mastery-chapter"][data-section="libri"]').click();
  assert.match(await dialog.locator('#dialog-title').innerText(), /book/i);
  await dialog.locator('[data-action="close-modal"]').click();
  await navigate('plan');
  await chooseOption('profile', 'comune');
  assert.equal(await page.locator('.plan-item input:checked').count(), 0);
  assert.equal(await tasks.count(), 2);
  await chooseOption('profile', clone);
  await app.close();
  app = null;
  await launch();
  card = page.locator('.home-run-card');
  await navigate('plan');
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal(await page.locator('#profile').inputValue(), clone);
  assert.equal(await page.locator('.plan-item textarea').count(), 2);
  assert.equal(await page.locator('.plan-item input:checked').count(), 1);
  const state = await currentState();
  assert.deepEqual(state.profiles.comune.quests, {});
  assert.deepEqual(state.profiles[clone].quests, {});
  assert.deepEqual(state.endings, {});
  assert.equal(state.profiles[clone].playContext.date, '07-15');
  console.log('PASS native 360 px overlay, detail link, branch isolation, restart and independent quest/ending state');

  await navigate('quests');
  await page.locator('#quest-search').fill('Q05');
  assert.deepEqual(await page.locator('.quest-card .quest-id').allTextContents(), ['Q05']);
  await page.locator('#quest-search').fill('53');
  await page.locator('.quest-card [data-action="quest"][data-id="53"]').click();
  for (const language of ['it','en']) {
    await chooseLanguage(language);
    assert.equal(await page.locator('.hero h1').innerText(),'Q53 · '+gameQuestTitle(53,language));
  }
  const prerequisite = id => page.locator('.quest-chain [data-action="quest-related"][data-id="' + id + '"]');
  assert.ok(await prerequisite(43).isVisible());
  assert.ok(await prerequisite(52).isVisible());
  await prerequisite(43).click();
  assert.match(await page.locator('.hero h1').innerText(), /^Q43/);
  await page.locator('[data-action="quest-previous"]').click();
  assert.match(await page.locator('.hero h1').innerText(), /^Q53/);
  await page.locator('[data-action="quest-back"]').click();
  assert.equal(await page.locator('#quest-search').inputValue(), '53');
  await page.locator('#quest-search').fill('Q69');
  await page.locator('.quest-card [data-action="quest"][data-id="69"]').click();
  assert.ok(await prerequisite(49).isVisible());
  assert.match(await page.locator('.quest-chain').innerText(), /as a precaution.+not consistently listed/s);
  assert.deepEqual((await currentState()).profiles[clone].quests, {});
  console.log('PASS exact quest ID, both Q53 branches, return to filter and tentative Q69 requirement');

  const routes = page.locator('.sidebar .routes-nav');
  await routes.locator(':scope > summary').click();
  await routes.locator('[data-nav="ending:bad3"]').click();
  await page.locator('[data-tab="scelte"]').click();
  const groups = page.locator('.answer-group');
  assert.equal(await groups.count(), 2);
  assert.match(await groups.locator('summary').allTextContents().then(labels => labels.join(' / ')), /3.*5/s);
  assert.equal(await groups.first().evaluate(node => node.open), false);
  assert.ok(await groups.last().locator('.answer-rows .answer-row.warning').isVisible());
  await groups.first().locator('summary').click();
  const hospitalChoices = groups.first().locator('.answer-row .answer-option');
  assert.deepEqual(await hospitalChoices.allTextContents(), (await endingTextReference('en')).hospital);
  const alignment = await page.locator('.route-responses').evaluate(section => {
    const column = section.getBoundingClientRect();
    return [...section.children].filter(element => {
      const rect = element.getBoundingClientRect();
      return Math.abs(rect.left - column.left) > 2 || Math.abs(rect.right - column.right) > 2;
    }).map(element => element.className);
  });
  assert.deepEqual(alignment, []);
  console.log('PASS Bad 3 opens with the decisive warning, six exact hospital answers expand in order in the same column');
  await chooseLanguage('it');
  if (!await groups.first().evaluate(node => node.open)) await groups.first().locator('summary').click();
  assert.deepEqual(await hospitalChoices.allTextContents(), (await endingTextReference('it')).hospital);
  await groups.first().locator('summary').click();
  await screenshot(page.locator('.answer-group[open]'), 'bad3-answers-it.png');
  await chooseLanguage('en');

  await updateDate('06', '02');
  await card.locator('[data-action="mastery-tab"][data-value="today"]').click();
  const kanji = '[data-action="calendar-complete"][data-id="kanji-rescue"]';
  await page.locator(kanji + '[data-value="true"]').click();
  await navigate('home');
  assert.equal(await card.locator('[data-action="calendar-pin"][data-id="kanji-rescue"]').count(), 0);
  await chooseOption('profile', 'comune');
  await updateDate('06', '02');
  assert.ok(await card.locator('[data-action="calendar-pin"][data-id="kanji-rescue"]').isVisible());
  await chooseOption('profile', clone);
  await card.locator('[data-action="mastery-tab"][data-value="today"]').click();
  const completed = page.locator('details').filter({has: page.locator('.agenda-completed')});
  await completed.locator('summary').click();
  await completed.locator(kanji + '[data-value="false"]').click();
  assert.ok(await page.locator(kanji + '[data-value="true"]').isVisible());
  assert.deepEqual((await currentState()).profiles[clone].quests, {});
  console.log('PASS Kanji reminder completion is reversible and isolated to its branch');

  await navigate('margaret');
  await page.locator('[data-rank="10"]').click();
  const request = page.locator('[data-margaret-request="10"]');
  for (const language of ['it','en']) {
    await chooseLanguage(language);
    assert.equal(await request.locator('h2').innerText(),localizedTerm('Trumpeter',language));
    assert.equal(await request.locator('strong').innerText(),localizedTerm('Mind Charge',language));
  }
  await request.locator('[data-action="plan-suggest"]').click();
  await request.locator('[data-view="plan"]').click();
  const margaret = '[data-action="plan-open"][data-plan-kind="margaret"][data-plan-ref="10"]';
  const item = page.locator('.plan-item').filter({has:page.locator(margaret)});
  assert.match(await item.locator('textarea').inputValue(), /Trumpeter.*Mind Charge/);
  await page.locator('.plan-launch [data-action="compact"]').click();
  await page.locator('.plan-widget').locator(margaret).click();
  assert.ok(await request.isVisible());
  assert.ok(await request.locator('[data-view="plan"]').isVisible());
  assert.deepEqual(errors, []);
  console.log('PASS Margaret rank 10 request in the native overlay opens Trumpeter with Mind Charge');
}

checkFlow().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (app) await app.close();
});
