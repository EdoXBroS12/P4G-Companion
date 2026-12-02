const test = require('node:test');
const assert = require('node:assert/strict');
const fusion = require('../content/Margaret_Fusioni/data/fusion_data.json');
const guide = require('../content/Margaret_Fusioni/data/guide_content.json');
const english = require('../src/locales/overlay.en.json');

async function setup(profile = {}) {
  const { createOverlayPlan, ensurePlan, updatePlanItem, removePlanItem } = await import('../src/overlay-plan.js');
  const view = createOverlayPlan({
    D: { fusion }, profile: () => profile, byId: {}, asset: name => name, rawEsc: String,
    e: label => english[label] ?? label, windowMode: {},
  });
  return { view, profile, ensurePlan, updatePlanItem, removePlanItem };
}

test('all nine Margaret requests create a unique session shortcut to the same rank with the verified Persona and skill', async () => {
  const { view, profile, ensurePlan } = await setup();
  for (const { rank, name, skill } of fusion.targets) {
    const ref = String(rank);
    const section = guide.find(entry => entry.id === 'rango_' + ref.padStart(2, '0'));
    assert.ok(section.blocks[0].text.includes(name));
    assert.ok(section.blocks[0].text.includes(skill));
    const initial = view.margaretRequest(rank);
    assert.ok(initial.includes('Add this request to your session'));
    assert.ok(initial.includes('Required skill') && initial.includes(name) && initial.includes(skill));
    assert.ok(initial.includes(`data-plan-kind="margaret" data-plan-ref="${ref}"`));
    const added = view.addSuggestion('margaret', ref);
    assert.ok(added.ok);
    assert.equal(added.item.text, `Margaret ${rank} · ${name} + ${skill}`);
    assert.equal(view.addSuggestion('margaret', rank).reason, 'duplicate');
    assert.ok(view.margaretRequest(rank).includes('data-view="plan"'));
    for (const html of [view.planView(), view.compactView()]) {
      assert.ok(html.includes(`data-plan-id="${added.item.id}" data-plan-kind="margaret" data-plan-ref="${ref}"`));
    }
  }
  assert.equal(ensurePlan(profile).items.length, 9);
  for (const rank of [1, 11, '08', 'potato']) {
    assert.equal(view.margaretRequest(rank), '');
    assert.equal(view.addSuggestion('margaret', rank).reason, 'missing');
  }
});

test('edited and completed Margaret goals retain the rank link after reopening the journal, independently per branch', async () => {
  const { view, profile, updatePlanItem } = await setup({ checks: { book: true }, fusionLevels: { Matador: 29 } });
  const { item } = view.addSuggestion('margaret', 3);
  updatePlanItem(profile, item.id, { done: true, text: 'My note for the Velvet Room' });
  const loaded = await setup(JSON.parse(JSON.stringify(profile)));
  assert.deepEqual(loaded.ensurePlan(loaded.profile).items[0], {
    id: item.id, kind: 'margaret', ref: '3', text: 'My note for the Velvet Room', done: true, labelMode: 'custom',
  });
  loaded.removePlanItem(loaded.profile, item.id);
  assert.ok(loaded.view.margaretRequest(3).includes('Add this request'));
  assert.ok(view.margaretRequest(3).includes('data-view="plan"'));
  assert.deepEqual(profile.checks, { book: true });
  assert.deepEqual(profile.fusionLevels, { Matador: 29 });
});
