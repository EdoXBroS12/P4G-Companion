const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root=path.resolve(__dirname,'..');
const guide=require('../content/data/guide_content.json');
const margaret=require('../content/Margaret_Fusioni/data/guide_content.json');
async function edition(language) {
  const {createI18n}=await import('../src/i18n.js');
  const {createPublication}=await import('../src/publication.js');
  const {localizeGuideText}=await import('../src/game-terms.js');
  const i18n=createI18n(localizeGuideText);
  const dir=path.join(root,'src/locales');
  i18n.setDictionary(Object.assign({},...fs.readdirSync(dir).map(name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8')))));
  return createPublication({language,translate:value=>localizeGuideText(i18n.tFor(value,language),language),guide,margaret});
}
test('illustrated volumes cover every chapter and show official choices in the requested language', async()=>{
  const it = await edition('it'), en = await edition('en');
  for (const [book,source] of [['guide',guide],['margaret',margaret]]) {
    for (const view of [it,en]) {
      const chapters=[...view.volume(book).matchAll(/data-section-id="([^"]+)"/g)].map(m=>m[1]);
      assert.deepEqual(chapters,source.map(s=>s.id));
    }
  }
  const italian=it.sheet('03_dicembre'), english=en.sheet('03_dicembre');
  assert.ok(italian.includes('&quot;Un momento...&quot;'));
  assert.ok(english.includes('&quot;Wait a second here...&quot;'));
  assert.ok(!english.includes('Aspettate un momento'));
  for (const [view, lang, last55, last64] of [[it,'it','Pizza.','Francia'],[en,'en','Need.','Uruguay']]) {
    assert.ok(view.sheet('quest_55').includes(`lang="${lang}" data-no-translate>&quot;${last55}&quot;</strong>`));
    assert.ok(view.sheet('quest_64').includes(`lang="${lang}" data-no-translate>${last64}</strong>`));
  }
  assert.equal((en.roadmap({}).match(/data-nav="ending:/g)||[]).length,7);
  assert.deepEqual(Array.from(en.gallery(['03_dicembre','true'],'guide').matchAll(/data-id="([^"]+)"/g),m=>m[1]),['03_dicembre','true']);
});
test('PDF pages retain the order and balance long chapters', async()=>{
  const {pageGroups}=await import('../src/page-groups.js');
  assert.deepEqual(pageGroups([20,20,20,20,20,20],100),[[0,3],[3,6]]);
  assert.deepEqual(pageGroups([30,20,50],100),[[0,3]]);
  assert.deepEqual(pageGroups([130,20,20],100),[[0,1],[1,3]]);
  assert.deepEqual(pageGroups([],100),[]);
});
