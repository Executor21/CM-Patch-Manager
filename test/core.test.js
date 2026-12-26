'use strict';
// node --test test/   (CM0102_EXE = the original cm0102.exe 3.9.68)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const cat = require('../src/core/catalog');
const scan = require('../src/core/scan');
const journal = require('../src/core/journal');
const pf = require('../src/core/patchfile');
const EXE = process.env.CM0102_EXE;
const orig = EXE && fs.existsSync(EXE) ? new Uint8Array(fs.readFileSync(EXE)) : null;
const skip = orig ? false : 'CM0102_EXE not set';
const need = (id) => { const out = []; const visit = (x) => { for (const q of cat.relations.needs(x)) visit(q); out.push(x); }; visit(id); return [...new Set(out)]; };

test('the original exe: nothing differs, every patch is out', { skip }, () => {
  const s = scan.scan(orig, orig);
  assert.strictEqual(s.diffBytes, 0);
  for (const p of cat.CATALOG) assert.ok(['off', 'off-assumed'].includes(cat.stateOf(orig, p).state), p.id);
});

test('every patch goes in with what it needs, is explained, and comes out to the original', { skip }, () => {
  for (const p of cat.CATALOG) {
    if (p.hidden) continue;
    const ids = need(p.id);
    const plan = cat.planApply(orig, ids);
    assert.ok(plan.ok, p.id + ': ' + plan.errors.join(' | '));
    assert.strictEqual(cat.stateOf(plan.buf, p).state, 'on', p.id);
    const s = scan.scan(plan.buf, orig, { maker: false });
    assert.strictEqual(s.unknownBytes, 0, p.id + ' leaves unknown bytes: ' + s.unknownBytes);
    const rm = cat.planRemove(plan.buf, ids.slice().reverse());
    assert.ok(rm.ok, p.id + ': ' + rm.errors.join(' | '));
    const left = scan.scan(rm.buf, orig, { maker: false });
    // after taking out: only the header of the added section may stay
    assert.ok(left.diffBytes - (left.explained.find(e => /added section/.test(e.label)) || { bytes: 0 }).bytes === 0, p.id + ' leaves ' + left.diffBytes + ' bytes');
  }
});

test('a patch with wrong old bytes is not written', { skip }, () => {
  const bad = Uint8Array.from(orig);
  const p = cat.byId.get('cp:remove3playerlimit');
  const r = p.runs[0];
  bad[r.o] = (r.old[0] + 1) & 0xff;
  const plan = cat.planApply(bad, [p.id]);
  assert.strictEqual(plan.ok, false);
  assert.match(plan.errors[0], /old bytes do not match/);
});

test('Assistant Pick needs Space to Continue; the two School patches exclude each other', { skip }, () => {
  assert.deepStrictEqual(cat.relations.needs('pf:Assistant Pick IX Button'), ['pf:Space to Continue']);
  const a = cat.planApply(orig, ['pf:Find Player Search - School - PA180U19']);
  assert.ok(a.ok);
  const b = cat.planApply(a.buf, ['pf:Find Player Search - School - PA180U21']);
  assert.strictEqual(b.ok, false);
});

test('a patch that jumps into missing code is stopped', { skip }, () => {
  // the Assistant Pick hook without its code: take Space to Continue's code out of a working exe
  const ok = cat.planApply(orig, ['pf:Space to Continue', 'pf:Assistant Pick IX Button']);
  assert.ok(ok.ok, ok.errors.join('|'));
  const rm = cat.planRemove(ok.buf, ['pf:Space to Continue']);
  assert.strictEqual(rm.ok, false);   // Assistant Pick is built on it
});

test('journal: undo gives back the exe', { skip }, () => {
  const dir = fs.mkdtempSync(require('os').tmpdir() + '/pm-');
  const p = dir + '/cm0102.exe';
  fs.writeFileSync(p, orig);
  const plan = cat.planApply(orig, ['cp:remove3playerlimit']);
  journal.commit(p, orig, plan.buf, 'test', ['cp:remove3playerlimit']);
  assert.ok(fs.existsSync(journal.backupPath(p)));
  const cur = new Uint8Array(fs.readFileSync(p));
  const u = journal.undoLast(p, cur);
  assert.deepStrictEqual(Buffer.from(u.next), Buffer.from(orig));
  cur[0x100] ^= 1;                       // something else changed a byte the change wrote? (not one it wrote: allowed)
  fs.rmSync(dir, { recursive: true });
});

test('.patch text round trip', () => {
  const e = pf.toEntry('x', 'x', '0x100 0x00 0x90\r\n0x101 0x00 0x91\r\n0x200: 0f 84\r\n', null);
  assert.strictEqual(e.edits.length, 2);
  assert.strictEqual(pf.toText([{ o: 0x100, before: Uint8Array.of(0, 0), after: Uint8Array.of(0x90, 0x91) }]).trim().split('\r\n').length, 2);
});

test('a .patch file whose jump goes into empty added code is refused', { skip }, () => {
  // jmp from 0x2000 (file) to address 0xde8000 (added section, empty)
  const from = 0x2000, to = 0xde8000 - 0x400000, rel = to - (from + 5);
  const b = [0xe9, rel & 255, (rel >> 8) & 255, (rel >> 16) & 255, (rel >> 24) & 255];
  const text = b.map((v, i) => '0x' + (from + i).toString(16) + ' 0x' + (i === 0 ? orig[from] : orig[from + i]).toString(16) + ' 0x' + v.toString(16)).join('\n');
  cat.addEntry(pf.toEntry('user:hook', 'hook', text, orig));
  const plan = cat.planApply(orig, ['user:hook']);
  cat.removeEntry('user:hook');
  assert.strictEqual(plan.ok, false);
  assert.match(plan.errors.join(' '), /jumps to 0xde8000/);
});

test('exes made by CM Start Year are fully explained', { skip: process.env.CMSY_NAMES_EXE ? false : 'CMSY_NAMES_EXE not set' }, () => {
  const b = new Uint8Array(fs.readFileSync(process.env.CMSY_NAMES_EXE));
  const s = scan.scan(b, orig, { maker: false });
  assert.strictEqual(s.unknownBytes, 0);
});

test('forum patches are grouped and the groups are known', () => {
  const groups = new Set(['Screens And Menus', 'Game Speed', 'Match Engine Fixes', 'For Testing', 'Colours And Kits', 'Texts', 'Economy And Board', 'Game Rules', 'Bug Fixes', 'Database And Competitions', 'Start And System', 'Base Code']);
  for (const p of cat.CATALOG) assert.ok(groups.has(p.group), p.id + ' has group ' + p.group);
  assert.ok(cat.CATALOG.filter(p => p.id.startsWith('fo:')).length >= 28);
});

test('the colour changers of the forum: the two goalkeeper kit patches and the two banner patches exclude each other', { skip }, () => {
  assert.ok(cat.relations.clash('fo:Dynamic goalkeeper kit colours v2').includes('pf:Two Independent Goalkeeper Kit Colors'));
  assert.ok(cat.relations.clash('fo:Menu banner colour').includes('fo:Game Settings header colour'));
  const plan = cat.planApply(orig, ['fo:Dynamic goalkeeper kit colours v2', 'pf:Two Independent Goalkeeper Kit Colors']);
  assert.ok(!plan.ok);
});

test('every patch name starts every word with a capital letter and every patch has a description', () => {
  for (const p of cat.CATALOG) {
    for (const w of p.name.split(' ')) {
      const m = /[A-Za-z]/.exec(w);
      if (m && /^[^A-Za-z0-9]*[A-Za-z]/.test(w)) assert.ok(/^[^A-Za-z0-9]*[A-Z]/.test(w), p.id + ': "' + w + '" in "' + p.name + '"');
    }
    assert.ok(p.desc && p.desc.length >= 30, p.id + ' has no real description');
  }
});

test('the four Rust v2.0 patches are in the catalog with the original bytes they replace', { skip }, () => {
  for (const id of ['rust:penaltytaker', 'rust:injurypace', 'rust:appealdays', 'rust:historyorder']) {
    const p = cat.CATALOG.find(x => x.id === id);
    assert.ok(p, id);
    for (const [o, ov] of p.edits) assert.strictEqual(Buffer.from(orig.subarray(o, o + ov.length / 2)).toString('hex'), ov, id);
  }
});

test('Agevak patches: grouped, credited, and related by their bytes', { skip }, () => {
  const ag = cat.CATALOG.filter(p => p.id.startsWith('ag:'));
  assert.strictEqual(ag.length, 9);
  for (const p of ag) assert.strictEqual(p.source, 'Agevak');
  const by = Object.fromEntries(ag.map(p => [p.id, p]));
  assert.strictEqual(by['ag:NoPause'].group, 'Game Speed');
  assert.strictEqual(by['ag:BenchmarkModeFull'].group, 'For Testing');
  // the repatch is built on Tapani's bug fixes; In Match Attributes on coloured + hidden attributes
  assert.ok(cat.relations.needs('ag:MarkingCap75Repatch').includes('cp:bugfixes'));
  assert.ok(cat.relations.needs('ag:InMatchAttributesRaw').includes('cp:colouredattributes'));
  // the benchmark mode where Make Your Potential 200 writes
  assert.ok(cat.relations.clash('ag:BenchmarkModeFull').includes('cp:makeyourpotential200'));
  // No Manager Sacking: the BOM at the start of the .patch file must not hide its first line
  assert.deepStrictEqual(by['ag:NoManagerSacking'].edits, [[0x29b6ac, '750e', '9090']]);
  assert.deepStrictEqual(by['ag:NoPause'].edits[0].slice(0, 3), [0x5472ce, '1027', '0100']);
});

test('a .patch file that starts with a byte order mark keeps its first line', () => {
  assert.strictEqual(pf.parse('\uFEFF0x29b6ac 0x75 0x90\r\n0x29b6ad 0xe 0x90\r\n').length, 2);
  assert.strictEqual(pf.parse('\u00EF\u00BB\u00BF0x29b6ac 0x75 0x90\r\n0x29b6ad 0xe 0x90\r\n').length, 2);
});

test('Exe header patches: Large Address Aware and Stack Increase', { skip }, () => {
  const by = Object.fromEntries(cat.CATALOG.map(p => [p.id, p]));
  assert.deepStrictEqual(by['pe:laa'].edits, [[0x10e, '0f', '2f']]);
  assert.deepStrictEqual(by['pe:stack'].edits, [[0x158, '00001000', '00004001']]);
  assert.strictEqual(by['pe:laa'].group, 'Start And System');
  // no other patch touches these header bytes
  for (const p of cat.CATALOG) if (!p.id.startsWith('pe:')) for (const [o, ov] of p.edits) {
    const n = ov.length / 2;
    assert.ok(o + n <= 0x10e || o >= 0x10f, p.id + ' overlaps the flag');
    assert.ok(o + n <= 0x158 || o >= 0x15c, p.id + ' overlaps the stack field');
  }
});

test('More Staff Rows: the seven numbers, and no other patch touches them', { skip }, () => {
  const p = cat.byId.get('bos:staffrows'), le = (h) => Buffer.from(h, 'hex').readUInt16LE(0);
  assert.strictEqual(p.edits.length, 7);
  for (const [o, ov, nv] of p.edits) {
    assert.strictEqual(Buffer.from(orig.subarray(o, o + 2)).toString('hex'), ov);
    assert.strictEqual(le(nv) - le(ov), 23000);      // every number grows by the same 23,000 rows
    assert.deepStrictEqual([...orig.subarray(o + 2, o + 4)], [0, 0], 'a 32-bit number');
    for (const q of cat.CATALOG) if (q !== p) for (const [a, h] of q.edits) assert.ok(a + h.length / 2 <= o || a >= o + 4, q.id);
  }
});

test('the report lists the patches of every source', { skip }, () => {
  const report = require('../src/core/report'), buf = new Uint8Array(fs.readFileSync(EXE)), states = cat.stateAll(buf);
  const text = report.build({ exePath: 'x', buf, sha: '', scan: null, orig: null, states, journal: [], version: '0' });
  for (const p of cat.CATALOG.filter(p => !p.hidden)) assert.ok(text.includes('] ' + p.name + '\r\n'), p.name);
});

test('no address of a name is in the table of random numbers or inside other code', () => {
  const N = require('../src/cm0102-core/exe/data/names.json');
  for (const [at] of Object.values(N.sites).flat()) {
    assert.ok(at !== 0xc61dd, '0x4c61dd is code of ConmebolSeeding::update_for_new_season');
    assert.ok(at < 0x567000 || at % 4 === 0, '0x' + at.toString(16) + ' is not an aligned pointer');
  }
});

// ---- changes of the other CM tools (core 2.3)
const sy = require('../src/cm0102-core/exe/core/startyear');
const builder = require('../src/core/builder');
const known = require('../src/core/known');
const D = builder.DATA;
const u32le = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
const labels = (s) => s.explained.map(e => e.label);

test('CM Start Year: the 1997 date of the transfer lists is explained for a start before 2001', { skip }, () => {
  for (const year of [1970, 1980, 1996, 2000]) {
    const b = Uint8Array.from(orig);
    sy.writeYear(b, year); sy.writeLongAgo(b, year);
    const s = scan.scan(b, orig, { maker: false });
    assert.strictEqual(s.unknownBytes, 0, String(year));
    // another number in that place is not ours
    b[sy.LONG_AGO[0]] ^= 0x10;
    assert.strictEqual(scan.scan(b, orig, { maker: false }).unknownBytes, 1, String(year));
  }
  const b = Uint8Array.from(orig); sy.writeYear(b, 2026); sy.writeLongAgo(b, 2026);
  assert.strictEqual(scan.scan(b, orig, { maker: false }).unknownBytes, 0);
});

test('CM Database Builder: every league size is explained, alone and all together with a start in 1980, and half of one is not', { skip }, () => {
  const put = (b, place) => { for (const [o, old, nw] of D.sizes[place]) { assert.strictEqual(Buffer.from(orig.subarray(o, o + old.length / 2)).toString('hex'), old, place + ' 0x' + o.toString(16)); b.set(Buffer.from(nw, 'hex'), o); } };
  const all = Uint8Array.from(orig);
  for (const place of Object.keys(D.sizes)) {
    const b = Uint8Array.from(orig); put(b, place); put(all, place);
    const s = scan.scan(b, orig);
    assert.strictEqual(s.unknownBytes, 0, place);
    assert.deepStrictEqual(labels(s), ['League sizes of 1980-81: ' + place + ' (CM Database Builder)']);
    for (const p of cat.CATALOG) assert.ok(['off', 'off-assumed'].includes(cat.stateOf(b, p).state), place + ': ' + p.id);
    const [o, old] = D.sizes[place].find(x => x[1] !== x[2]);
    b.set(Buffer.from(old, 'hex'), o);
    const half = scan.scan(b, orig, { maker: false });
    assert.ok(half.unknownBytes > 0 && half.unknownBytes === half.diffBytes, place + ' half');
  }
  sy.writeYear(all, 1980); sy.writeLongAgo(all, 1980);
  const s = scan.scan(all, orig);
  assert.strictEqual(s.unknownBytes, 0);
  assert.strictEqual(labels(s).filter(l => /^League sizes/.test(l)).length, Object.keys(D.sizes).length);
});

test('a patch and the league sizes do not touch the same bytes: every patch still goes in and comes out', { skip }, () => {
  const b = Uint8Array.from(orig);
  for (const l of Object.values(D.sizes)) for (const [o, , nw] of l) b.set(Buffer.from(nw, 'hex'), o);
  for (const p of cat.CATALOG) {
    if (p.hidden) continue;
    const ids = need(p.id), plan = cat.planApply(b, ids);
    assert.ok(plan.ok, p.id + ': ' + plan.errors.join(' | '));
    const s = scan.scan(plan.buf, orig, { maker: false });
    assert.strictEqual(s.unknownBytes, 0, p.id);
    const rm = cat.planRemove(plan.buf, ids.slice().reverse());
    assert.ok(rm.ok && b.every((v, i) => i < 0x400 || rm.buf[i] === v), p.id);
  }
});

test('European cup places, nation swaps and switched-off competitions are explained; other values there are not', { skip }, () => {
  const b = Uint8Array.from(orig);
  assert.deepStrictEqual(builder.find(orig), []);
  // 3.9.68 holds what the lists say
  for (const [place, p] of Object.entries(D.places)) for (const o of p.sites) assert.ok(Buffer.from(orig.subarray(o, o + 4)).equals(u32le(D.nations[place.toLowerCase()])), place);
  for (const o of D.switches) assert.strictEqual(orig[o], 0x74);
  for (const o of D.places.Croatia.sites) b.set(u32le(D.nations.yugoslavia), o);
  for (const [o, v] of [[0x5043ed, 12], [0x50440f, 31], [0x503d48, 31]]) b[o] = v;
  b[D.switches[0]] = b[D.switches[5]] = 0xeb;
  const s = scan.scan(b, orig, { maker: false });
  assert.strictEqual(s.unknownBytes, 0);
  assert.ok(labels(s).includes('Nation swap: Yugoslavia in the place of Croatia (CM Database Builder or Database Tool)'), labels(s).join());
  b[0x5043ed] = 13;
  assert.strictEqual(scan.scan(b, orig, { maker: false }).unknownBytes, 3);
});
