'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {writeSlot} = require('../scripts/steam-fixture.cjs');
const {parseSlot, createReader} = require('../src/steam-reader.cjs');

// Pass an explicit, fresh Steam root in every test. Never discover local accounts.
function profile(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p4g-reader-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true, maxRetries:3}));
  return root;
}
function buffers({bin, meta}) {
  return [fs.readFileSync(bin), fs.readFileSync(meta)];
}
function timestamp(file, minutes) {
  const value = new Date(Date.UTC(2020, 0, 1, 0, minutes));
  fs.utimesSync(file, value, value);
  return value.getTime();
}

test('Italian slot exposes date, playtime, ranks, quests, item counts and the Kanji rescue', t => {
  const pair = writeSlot(profile(t), 5);
  const [data, meta] = buffers(pair);
  const slot = parseSlot(data, meta);
  assert.equal(slot.date, '05-20');
  assert.equal(slot.phase, 3);
  assert.equal(slot.seconds, 3600);
  assert.equal(slot.clears, 1);
  assert.equal(slot.level, 20);
  assert.equal(slot.adachiRank, 2);
  assert.equal(slot.marieRank, 3);
  assert.equal(slot.foxRank, 0);
  assert.equal(slot.margaretRank, 0);
  assert.deepEqual(slot.quests, {1:'done', 5:'done', 6:'active'});
  assert.deepEqual(slot.flags, {
    kanjiRescued:true, riseRescued:false, voidQuestCompleted:false,
    naotoRescued:false, nanakoRescued:false, decemberDungeon:false,
  });
  assert.equal(slot.inventory[6], 1);
  assert.equal(slot.inventory[5], 0);
  assert.deepEqual(buffers(pair), [data, meta]);
});

test('English dates cross December and leap day without a time-zone shift', t => {
  const root = profile(t);
  const dates = ['04-01', '12-31', '01-01', '02-29', '03-20', '03-31'];
  for (const [phase, date] of dates.entries()) {
    const pair = writeSlot(root, phase + 1, {
      language:'en', date, phase, seconds:372367, clears:0,
      active:[], done:[], kanjiRescued:false, inventory:{3:2, 25:4, 67:9},
    });
    const [data, meta] = buffers(pair);
    const details = meta.toString('utf8', 236, 748).split('\0')[0];
    meta.fill(0, 236, 748);
    meta.write(details.replaceAll('\n', '\r\n'), 236);
    const slot = parseSlot(data, meta);
    assert.equal(slot.date, date);
    assert.equal(slot.phase, phase);
    assert.equal(slot.seconds, 372367);
    assert.equal(slot.clears, 0);
    assert.equal(slot.flags.kanjiRescued, false);
    assert.deepEqual(slot.quests, {});
    assert.equal(slot.inventory[3], 2);
    assert.equal(slot.inventory[25], 4);
    assert.equal(slot.inventory[67], 9);
  }
});

test('each of the 69 quest IDs has separate active and completion flags in the two blocks', t => {
  const root = profile(t);
  const ids = Array.from({length:69}, (_, i) => i + 1);
  // A unique seven-bit pattern per quest catches swapped flags as well as missing ones.
  for (let mask = 1; mask <= 64; mask *= 2) {
    const active = ids.filter(id => id & mask);
    const done = ids.filter(id => !(id & mask));
    const pair = writeSlot(root, 1, {active, done});
    const {quests} = parseSlot(...buffers(pair));
    assert.deepEqual(quests, Object.fromEntries(ids.map(id => [id, id & mask ? 'active' : 'done'])));
  }
  const both = writeSlot(root, 2, {active:ids, done:ids});
  const {quests} = parseSlot(...buffers(both));
  assert.deepEqual(quests, Object.fromEntries(ids.map(id => [id, 'done'])));
});

test('advanced Adachi/Marie links replace initial ranks and the final link row is included', t => {
  const [data, meta] = buffers(writeSlot(profile(t), 2));
  for (const [row, id, rank] of [[2,32,8], [3,34,10], [4,13,9], [22,20,7]]) {
    data.writeUInt16LE(id, 6512 + 16 * row);
    data[6514 + 16 * row] = rank;
  }
  const slot = parseSlot(data, meta);
  assert.equal(slot.adachiRank, 8);
  assert.equal(slot.marieRank, 10);
  assert.equal(slot.foxRank, 9);
  assert.equal(slot.margaretRank, 7);
  data.fill(0, 6512, 6512 + 16 * 23);
  const empty = parseSlot(data, meta);
  assert.equal(empty.adachiRank, 0);
  assert.equal(empty.marieRank, 0);
});

test('the six dungeon milestones are independent from each other and the quest flags', t => {
  const [data, meta] = buffers(writeSlot(profile(t), 1, {active:[], done:[]}));
  const flags = ['kanjiRescued','riseRescued','voidQuestCompleted','naotoRescued','nanakoRescued','decemberDungeon'];
  for (const [i, key] of flags.entries()) {
    data[4614] = 4 << i;
    const slot = parseSlot(data, meta);
    assert.deepEqual(flags.filter(name => slot.flags[name]), [key]);
    assert.deepEqual(slot.quests, {});
  }
});

test('malformed, incomplete or contradictory pairs never produce a partial record', t => {
  const root = profile(t);
  const [data, meta] = buffers(writeSlot(root, 1));
  assert.equal(parseSlot(data.subarray(1), meta), null);
  assert.equal(parseSlot(data, meta.subarray(0, -1)), null);
  assert.equal(parseSlot(Buffer.concat([data, Buffer.alloc(1)]), meta), null);
  const [, nextDay] = buffers(writeSlot(root, 2, {date:'05-21'}));
  assert.equal(parseSlot(data, nextDay), null);
  for (const [name, alter] of [
    ['magic', (_, m) => m.write('SAVE0000')],
    ['flag table', d => d.writeUInt32LE(831, 4608)],
    ['day echo', d => d.writeUInt16LE(0, 4)],
    ['metadata disagrees with both phase fields', d => { for (const i of [6,6486]) d.writeUInt16LE(5, i); }],
    ['phase echo', d => d.writeUInt16LE(0, 6)],
    ['day range', d => { for (const i of [4,6484]) d.writeUInt16LE(366, i); }],
    ['phase range', d => { for (const i of [6,6486]) d.writeUInt16LE(6, i); }],
    ['rank', d => { d[6514] = 11; }],
    ['clock mismatch', d => d.writeUInt32LE(3603 * 30, 8)],
    ['title mismatch', (_, m) => m.write('04/01', 108)],
    ['details', (_, m) => m.fill(0, 236, 748)],
    ['clear count', (_, m) => m.write('?', m.indexOf('Completamenti:'))],
  ]) {
    const d = Buffer.from(data), m = Buffer.from(meta);
    alter(d, m);
    assert.equal(parseSlot(d, m), null, name);
  }
});

test('discovery ignores unrelated files and handles a missing or newly created Steam root', async t => {
  const root = profile(t);
  const read = createReader([root]);
  assert.deepEqual(await read(), {slots:[], skipped:0, accounts:0});
  const {bin} = writeSlot(root, 99);
  const folder = path.dirname(bin);
  for (const name of ['data0000.bin','data0100.bin','data0099.bin.bak','system.bin','data0099.tmp']) {
    fs.writeFileSync(path.join(folder, name), 'other');
  }
  for (const account of ['abc','1234567890123456']) {
    fs.mkdirSync(path.join(root, 'userdata', account, '1113000', 'remote'), {recursive:true});
  }
  const result = await read();
  assert.equal(result.accounts, 1);
  assert.equal(result.skipped, 0);
  assert.deepEqual(result.slots.map(s => s.slot), [99]);
});

test('identical slot numbers stay separate, sorted by save time, with opaque stable keys', async t => {
  const root = profile(t);
  const read = createReader([root]);
  const first = writeSlot(root, 3, {account:'1111111111'});
  const later = writeSlot(root, 3, {account:'2222222222', date:'05-21'});
  const tie = writeSlot(root, 1, {account:'1111111111'});
  timestamp(first.bin, 1);
  timestamp(tie.bin, 1);
  const newest = timestamp(later.bin, 2);
  const result = await read();
  assert.equal(result.accounts, 2);
  assert.equal(result.skipped, 0);
  assert.deepEqual(result.slots.map(s => [s.account,s.slot]), [[2,3],[1,1],[1,3]]);
  assert.equal(result.slots[0].modified, newest);
  assert.equal(new Set(result.slots.map(s => s.key)).size, 3);
  for (const s of result.slots) assert.match(s.key, /^[a-f0-9]{24}$/);
  assert.doesNotMatch(JSON.stringify(result), /1111111111|2222222222|QA ONLY|p4g-reader-|userdata|\.binslot/);
  assert.deepEqual(await read(), result);
  assert.deepEqual(await createReader([root])(), result);
});

test('broken pairs count once each without hiding intact slots or writing back to disk', async t => {
  const root = profile(t);
  const good = writeSlot(root, 1);
  const before = buffers(good);
  fs.unlinkSync(writeSlot(root, 2).bin);
  fs.unlinkSync(writeSlot(root, 3).meta);
  fs.truncateSync(writeSlot(root, 4).bin, 2048);
  fs.writeFileSync(writeSlot(root, 5).meta, Buffer.alloc(884));
  const folder = path.dirname(good.bin);
  const names = fs.readdirSync(folder);
  const result = await createReader([root])();
  assert.equal(result.accounts, 1);
  assert.equal(result.skipped, 4);
  assert.deepEqual(result.slots.map(s => s.slot), [1]);
  assert.deepEqual(fs.readdirSync(folder), names);
  assert.deepEqual(buffers(good), before);
});

test('polling rejects a mixed save during replacement and then refreshes the same key', async t => {
  const root = profile(t);
  const read = createReader([root]);
  const pair = writeSlot(root, 7);
  timestamp(pair.bin, 1);
  const [original] = (await read()).slots;
  const [newData, newMeta] = buffers(writeSlot(profile(t), 7, {
    date:'06-03', phase:5, seconds:7300, active:[], done:[6], inventory:{6:0},
  }));
  fs.writeFileSync(pair.bin, newData);
  timestamp(pair.bin, 2);
  assert.deepEqual(await read(), {slots:[], skipped:1, accounts:1});
  fs.writeFileSync(pair.meta, newMeta);
  timestamp(pair.meta, 3);
  const [updated] = (await read()).slots;
  assert.equal(updated.key, original.key);
  assert.equal(updated.date, '06-03');
  assert.deepEqual(updated.quests, {6:'done'});
  assert.equal(updated.inventory[6], 0);
  fs.unlinkSync(pair.meta);
  assert.deepEqual(await read(), {slots:[], skipped:1, accounts:1});
  fs.unlinkSync(pair.bin);
  assert.deepEqual(await read(), {slots:[], skipped:0, accounts:1});
});
