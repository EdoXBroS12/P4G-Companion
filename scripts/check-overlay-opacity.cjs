// Windows compositor acceptance test. Only samples inside the two test windows.
// As in check-session-flow.cjs, expose Playwright to Node and optionally set P4G_TEST_EXE.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright');

const root = path.resolve(__dirname, '..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'p4g-opacity-'));
let application, page;

async function launch() {
  const packaged = process.env.P4G_TEST_EXE;
  application = await _electron.launch({
    executablePath: packaged || path.join(root, 'node_modules/electron/dist/electron.exe'),
    args: [...(packaged ? [] : [process.env.P4G_TEST_APP || root]), '--qa-data', profile],
  });
  page = await application.firstWindow();
  page.on('pageerror', error => console.error(error.message));
  await page.locator('.sidebar').waitFor();
}

async function setBackdrop() {
  await application.evaluate(async ({BrowserWindow}) => {
    const front = BrowserWindow.getAllWindows()[0];
    const back = new BrowserWindow({
      ...front.getBounds(), frame: false, show: false, focusable: false, skipTaskbar: true,
      webPreferences: {backgroundThrottling: false},
    });
    await back.loadURL('data:text/html,<title>Backdrop fixture</title><body style="margin:0"></body>');
    back.showInactive();
    front.moveTop();
    globalThis.overlayFixture = {front, back};
  });
}

async function sample(color, location, titleBox) {
  return application.evaluate(async ({screen, desktopCapturer}, {color, location, titleBox}) => {
    const {front, back} = globalThis.overlayFixture;
    // Keep a small strip of the backdrop visible beside the compact window.
    // Other Windows apps can otherwise sit between the two fixtures.
    const compact=front.isAlwaysOnTop();
    const area=front.getBounds();
    if(compact) {
      back.setBounds({...area,x:area.x-20,width:area.width+20});
      if(!back.isAlwaysOnTop()) back.setAlwaysOnTop(true,'floating');
      back.moveTop();
      front.moveTop();
    } else back.setBounds(area);
    await back.webContents.executeJavaScript('document.body.style.backgroundColor=' + JSON.stringify(color));
    await new Promise(resolve => setTimeout(resolve, 220));
    const bounds = front.getContentBounds();
    const display = screen.getDisplayMatching(front.getBounds());
    const size = {width: Math.round(display.size.width * display.scaleFactor), height: Math.round(display.size.height * display.scaleFactor)};
    const sources = await desktopCapturer.getSources({types:['screen'], thumbnailSize:size});
    const shot = sources.find(item => item.display_id === String(display.id)).thumbnail;
    const pixels = shot.getSize(), sx = pixels.width/display.size.width, sy = pixels.height/display.size.height;
    function patch(rect) {
      return shot.crop({
        x:Math.round((bounds.x - display.bounds.x + rect.x) * sx), y:Math.round((bounds.y - display.bounds.y + rect.y) * sy),
        width:Math.max(1, Math.round(rect.width*sx)), height:Math.max(1, Math.round(rect.height*sy)),
      }).toBitmap();
    }
    if(compact) {
      const strip = [...patch({x:-10, y:location.y, width:1, height:1})].slice(0,3).reverse();
      const channel=color==='#ff0000'?0:1;
      if(strip[channel]<220 || strip[1-channel]>35) throw Error('Fixture not visible: '+color+' '+JSON.stringify(strip));
    }
    const pixel = [...patch({...location, width:1, height:1})].slice(0,3).reverse();
    let whiteGlyphPixels = 0;
    if (titleBox) {
      const title = patch(titleBox);
      for (let n=0; n<title.length; n+=4) if (title[n] > 232 && title[n+1] > 232 && title[n+2] > 232) whiteGlyphPixels++;
    }
    return {pixel, whiteGlyphPixels};
  }, {color, location, titleBox});
}

async function measure(location, expectedTransmission, titleBox) {
  const a = await sample('#ff0000',location,titleBox);
  const b = await sample('#00ff00',location,titleBox);
  const red = a.pixel[0] - b.pixel[0], green = b.pixel[1] - a.pixel[1];
  for (const delta of [red,green]) {
    assert.ok(Math.abs(delta / 255 - expectedTransmission) < .035, JSON.stringify({a,b,expectedTransmission}));
  }
  if (titleBox) assert.ok(a.whiteGlyphPixels > 20 && b.whiteGlyphPixels > 20, 'The overlay title should retain opaque letter strokes');
  return {red,green};
}

async function checkDialogLanguages() {
  const invalidFile = path.join(profile,'broken-import.json');
  fs.writeFileSync(invalidFile,'{ invalid');
  await application.evaluate(({dialog}) => {
    const calls = [];
    globalThis.dialogFixture = {calls, save:dialog.showSaveDialog, open:dialog.showOpenDialog};
    dialog.showSaveDialog = async (window, options) => { calls.push(options); return {canceled:true}; };
    dialog.showOpenDialog = async (window, options) => {
      calls.push(options);
      return {filePaths: globalThis.dialogFixture.invalid ? [globalThis.dialogFixture.invalid] : []};
    };
  });
  try {
    for (const [lang, saveTitle, openTitle, filter, saveButton, openButton, error] of [
      ['en','Export progress and journal branches','Import Companion progress','Companion journal (JSON)','Export','Import','Invalid Companion journal format.'],
      ['it','Esporta tutti i progressi e i rami','Importa progressi Companion','Diario del Companion (JSON)','Esporta','Importa','Formato del diario Companion non valido.'],
    ]) {
      await page.locator('.language-switch [data-value="'+lang+'"]').click();
      await page.waitForFunction(value=>document.documentElement.lang===value,lang);
      await page.locator('[data-action="export"]').click();
      await page.locator('[data-action="import"]').click();
      const specs = await application.evaluate(() => globalThis.dialogFixture.calls.splice(0));
      assert.deepEqual(specs.map(o=>[o.title,o.buttonLabel,o.filters]),[
        [saveTitle,saveButton,[{name:filter,extensions:['json']}]],
        [openTitle,openButton,[{name:filter,extensions:['json']}]],
      ]);
      await application.evaluate((electron, file) => {globalThis.dialogFixture.invalid=file;},invalidFile);
      const message = await page.evaluate(() => window.p4g.importState().then(() => '', err => err.message));
      assert.ok(message.includes(error));
      await application.evaluate(() => {globalThis.dialogFixture.invalid=null;globalThis.dialogFixture.calls.length=0;});
    }
  } finally {
    await application.evaluate(({dialog}) => {dialog.showSaveDialog=globalThis.dialogFixture.save;dialog.showOpenDialog=globalThis.dialogFixture.open;delete globalThis.dialogFixture;});
  }
}

async function run() {
  assert.equal(process.platform, 'win32');
  await launch();
  await page.locator('.sidebar [data-nav="settings"]').click();
  assert.equal(await page.locator('#opacity').inputValue(), '68');
  await checkDialogLanguages();
  await setBackdrop();
  assert.ok(await application.evaluate(() => globalThis.overlayFixture.front.isMaximizable()));
  await measure({x:20,y:25},0);
  await application.evaluate(() => globalThis.overlayFixture.front.maximize());
  assert.ok(await application.evaluate(() => globalThis.overlayFixture.front.isMaximized()));
  await page.locator('.header-actions [data-action="compact"]').click();
  await page.locator('.plan-widget').waitFor();
  await application.evaluate(() => globalThis.overlayFixture.front.setSize(360,420));
  await page.waitForFunction(() => window.innerWidth <= 360);
  const nativeSize = await application.evaluate(() => globalThis.overlayFixture.front.getBounds().width);
  assert.equal(nativeSize,360);
  assert.ok(await application.evaluate(() => globalThis.overlayFixture.front.isAlwaysOnTop()));
  const canPassClicks = await page.evaluate(async () => (await window.p4g.window('state')).canPassthrough);
  if (canPassClicks) {
    await page.locator('[data-action="overlay-lock"]').click();
    await page.locator('.plan-widget.is-passive').waitFor();
    assert.equal(await application.evaluate(() => globalThis.overlayFixture.front.isFocusable()),false);
    await page.evaluate(() => window.p4g.window('passthrough'));
    await page.locator('.plan-widget:not(.is-passive)').waitFor();
  }
  const location = await page.locator('.plan-widget-body').evaluate(el => {
    const rect=el.getBoundingClientRect();
    return {x:Math.round(rect.left+10), y:Math.round(rect.bottom-10)};
  });
  const title = await page.locator('.plan-widget-header h1').boundingBox();
  const initial = await measure(location,.32,title);
  await page.locator('#opacity').focus();
  await page.keyboard.press('Home');
  await page.waitForFunction(() => document.getElementById('opacity-value').textContent === '25%');
  const light = await measure(location,.75,title);
  await page.keyboard.press('End');
  await page.waitForFunction(() => document.getElementById('opacity-value').textContent === '100%');
  await measure(location,0,title);
  await page.locator('.plan-widget [data-action="compact"]').click();
  await page.locator('.sidebar').waitFor();
  assert.ok(await application.evaluate(() => globalThis.overlayFixture.front.isMaximized() && globalThis.overlayFixture.front.isFocusable()));
  assert.equal(await page.locator('#opacity').inputValue(),'100');
  await application.evaluate(() => globalThis.overlayFixture.back.destroy());
  await application.close(); application = null;
  await launch();
  await page.locator('.sidebar [data-nav="settings"]').click();
  assert.equal(await page.locator('#opacity').inputValue(),'100');
  await application.close(); application = null;

  const file = path.join(profile,'progress.json'), old = JSON.parse(fs.readFileSync(file,'utf8'));
  delete old.settings.overlayOpacity;
  old.settings.opacity = .81;
  fs.writeFileSync(file,JSON.stringify(old));
  await launch();
  await page.locator('.sidebar [data-nav="settings"]').click();
  assert.equal(await page.locator('#opacity').inputValue(),'81');
  console.log('PASS Windows compositor, opaque text, native resize/restore, slider, restart, legacy preference and bilingual file dialogs', {initial, light, canPassClicks});
}
run().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (application) await application.close();
});
