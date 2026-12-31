'use strict';
// Every problem of an exe has its ways out, one of them recommended, and all recommended ones together leave none.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const cat = require('../src/core/catalog'), S = require('../src/core/solve'), scan = require('../src/core/scan');
const sy = require('../src/cm0102-core/exe/core/startyear');
const EXE = process.env.CM0102_EXE, skip = EXE ? false : 'CM0102_EXE not set', orig = EXE ? new Uint8Array(fs.readFileSync(EXE)) : null;
const recommended = (l) => Object.fromEntries(l.map(p => [p.id, p.recommended]));
const all = (b) => { const r = S.solve(b, orig, recommended(S.problems(b, orig))); return { ...r, left: S.problems(r.buf, orig).filter(p => p.level !== 'tip') }; };

test('the original exe: only the usual patches, and they go in together', { skip }, () => {
  const l = S.problems(orig, orig); assert.deepStrictEqual(l.map(p => [p.id, p.recommended]), [['usual', 'put']]);
  const r = all(orig); assert.deepStrictEqual(r.left, []); for (const id of S.USUAL) assert.ok(S.isOn(r.buf, id), id);
  assert.strictEqual(scan.scan(r.buf, orig).unknownBytes, 0); assert.deepStrictEqual(S.problems(r.buf, orig), []);
});
test('a patch that is half there is made whole, or taken out', { skip }, () => {
  const p = cat.byId.get('cp:sevensubs'), b = Uint8Array.from(cat.planApply(orig, [p.id]).buf), r0 = p.runs[0]; b[r0.o] = r0.old[0];
  const l = S.problems(b, orig), x = l.find(q => q.id === 'partial:cp:sevensubs'); assert.ok(x, JSON.stringify(l.map(q => q.id))); assert.strictEqual(x.recommended, 'complete');
  assert.strictEqual(cat.stateOf(S.solve(b, orig, { [x.id]: 'complete' }).buf, p).state, 'on');
  assert.deepStrictEqual(S.solve(b, orig, { [x.id]: 'remove' }).buf, orig);
  assert.deepStrictEqual(S.solve(b, orig, { [x.id]: 'leave' }).buf, b);
});
test('a patch without the one that it needs', { skip }, () => {
  const p = cat.byId.get('pf:Assistant Pick IX Button'), b = Uint8Array.from(cat.planApply(orig, ['pf:Space to Continue', p.id]).buf); for (const r of cat.byId.get('pf:Space to Continue').runs) r.old.forEach((v, i) => { if (!p.runs.some(q => r.o + i >= q.o && r.o + i < q.o + q.nw.length)) b[r.o + i] = v; });
  const x = S.problems(b, orig).find(q => q.id === 'needs:' + p.id || q.id === 'partial:' + p.id); assert.ok(x); const r = all(b); assert.deepStrictEqual(r.left, []);
});
test('an old start year whose other numbers are those of the original', { skip }, () => {
  for (const year of [1965, 1977, 1990, 1998]) {
    const b = Uint8Array.from(orig); sy.writeYear(b, year); const l = S.problems(b, orig); assert.strictEqual(l.find(p => p.id === 'oldyear').recommended, 'repair', String(year));
    const r = S.solve(b, orig, { oldyear: 'repair' }); assert.ok(sy.longAgoRight(r.buf)); const w = Uint8Array.from(orig); sy.writeYear(w, year); sy.writeOldYears(w, year); assert.deepStrictEqual(r.buf, w);
  }
});
test('Load All Competitions with a start before 2001 comes out', { skip }, () => {
  const b = Uint8Array.from(cat.planApply(orig, ['pf:Load All Competitions']).buf); sy.writeYear(b, 1998); sy.writeOldYears(b, 1998);
  const x = S.problems(b, orig).find(p => p.id === 'rule:loadallcomps'); assert.strictEqual(x.recommended, 'remove'); const r = all(b); assert.deepStrictEqual(r.left, []);
});
test('exes of the makers of old databases are recognised to the last byte, and nothing in them is called a fault', { skip: process.env.MAKER_EXES ? skip : 'MAKER_EXES not set (exes with ; between them)' }, () => {
  for (const f of process.env.MAKER_EXES.split(';')) { const b = new Uint8Array(fs.readFileSync(f)); const s = scan.scan(b, orig); assert.strictEqual(s.unknownBytes, 0, f); assert.deepStrictEqual(s.explained.map(e => e.label).filter(l => /CM Database Builder/.test(l)), [], f); assert.deepStrictEqual(S.problems(b, orig).map(p => [p.id, p.recommended]).filter(p => p[1] !== 'leave'), [], f); }
});
