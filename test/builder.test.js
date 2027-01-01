'use strict';
// node --test test/   (CM0102_EXE = the original cm0102.exe 3.9.68)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const cat = require('../src/core/catalog');
const scan = require('../src/core/scan');
const pf = require('../src/core/patchfile');
const EXE = process.env.CM0102_EXE;
const orig = EXE && fs.existsSync(EXE) ? new Uint8Array(fs.readFileSync(EXE)) : null;
const skip = orig ? false : 'CM0102_EXE not set';
const need = (id) => { const out = []; const visit = (x) => { for (const q of cat.relations.needs(x)) visit(q); out.push(x); }; visit(id); return [...new Set(out)]; };

// ---- changes of the other CM tools (core 2.3)
const sy = require('../src/cm0102-core/exe/core/startyear');
const builder = require('../src/core/builder');
const known = require('../src/core/known');
const D = builder.DATA;
const u32le = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
const labels = (s) => s.explained.map(e => e.label);

test('CM Start Year: the 1997 date, the first season and the first qualifiers are explained for a start before 2001', { skip }, () => {
  for (const year of [1970, 1980, 1996, 2000]) {
    const b = Uint8Array.from(orig);
    sy.writeYear(b, year); sy.writeOldYears(b, year);
    const s = scan.scan(b, orig, { maker: false });
    assert.strictEqual(s.unknownBytes, 0, String(year));
    // another number in that place is not ours
    b[sy.LONG_AGO[0]] ^= 0x10;
    assert.strictEqual(scan.scan(b, orig, { maker: false }).unknownBytes, 1, String(year));
  }
  const b = Uint8Array.from(orig); sy.writeYear(b, 2026); sy.writeOldYears(b, 2026);
  assert.strictEqual(scan.scan(b, orig, { maker: false }).unknownBytes, 0);
});

test('CM Database Builder: every league size is explained, alone and all together with a start in 1980, and half of one is not', { skip }, () => {
  const put = (b, place) => { for (const [o, old, nw] of D.sizes[place].runs) { assert.strictEqual(Buffer.from(orig.subarray(o, o + old.length / 2)).toString('hex'), old, place + ' 0x' + o.toString(16)); b.set(Buffer.from(nw, 'hex'), o); } };
  const all = Uint8Array.from(orig);
  for (const place of Object.keys(D.sizes)) {
    const b = Uint8Array.from(orig); put(b, place); put(all, place);
    const s = scan.scan(b, orig);
    assert.strictEqual(s.unknownBytes, 0, place);
    assert.deepStrictEqual(labels(s), ['League sizes of ' + D.sizes[place].season + ': ' + place + ' (CM Database Builder)']);
    for (const p of cat.CATALOG) assert.ok(['off', 'off-assumed'].includes(cat.stateOf(b, p).state), place + ': ' + p.id);
    const [o, old] = D.sizes[place].runs.find(x => x[1] !== x[2]);
    b.set(Buffer.from(old, 'hex'), o);
    const half = scan.scan(b, orig, { maker: false });
    assert.ok(half.unknownBytes > 0 && half.unknownBytes === half.diffBytes, place + ' half');
  }
  sy.writeYear(all, 1980); sy.writeOldYears(all, 1980);
  const s = scan.scan(all, orig);
  assert.strictEqual(s.unknownBytes, 0);
  assert.strictEqual(labels(s).filter(l => /^League sizes/.test(l)).length, Object.keys(D.sizes).length);
});

test('a patch and the league sizes do not touch the same bytes: every patch still goes in and comes out', { skip }, () => {
  const b = Uint8Array.from(orig);
  for (const l of Object.values(D.sizes)) for (const [o, , nw] of l.runs) b.set(Buffer.from(nw, 'hex'), o);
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

// ---- changes of CM Database Builder 3.1 to 3.3 (core 2.5 to 2.7)
const put = (b, l) => { for (const [o, old, nw] of l) { assert.strictEqual(Buffer.from(orig.subarray(o, o + old.length / 2)).toString('hex'), old, '0x' + o.toString(16)); b.set(Buffer.from(nw, 'hex'), o); } return b; };
const put2 = (b, l) => { for (const [o, , nw] of l) b.set(Buffer.from(nw, 'hex'), o); };   // over the start year
const copy = () => Uint8Array.from(orig);
const only = (b, label, name) => { const s = scan.scan(b, orig, { maker: false }); assert.strictEqual(s.unknownBytes, 0, name); assert.deepStrictEqual(labels(s), [label], name); };

test('promotion and relegation: every set of numbers has a name, half of one has not', { skip }, () => {
  for (const [place, l] of Object.entries(D.promotion)) for (const o of l) {
    const b = put(copy(), o.runs), name = place + ' ' + o.name;
    only(b, 'Promotion and relegation: ' + place + ' (CM Database Builder)', name);
    const last = o.runs[o.runs.length - 1]; b.set(Buffer.from(last[1], 'hex'), last[0]);
    const s = scan.scan(b, orig, { maker: false }); assert.ok(s.unknownBytes > 0 && s.unknownBytes === s.diffBytes, name + ' half');
  }
});

test('cups: every cup has a name with what was chosen, and a value that the Builder cannot write has none', { skip }, () => {
  const ROW = 49;
  for (const c of D.cups) c.shapes.forEach((sh, i) => {
    const make = (f) => { const b = copy(); b.set(Buffer.from(sh.code, 'hex'), sh.at); put(b, sh.extra); const v = new DataView(b.buffer); for (let r = 0; r < sh.rounds; r++) f(v, sh.at + sh.table + r * ROW); return b; };
    const label = (what) => 'Cup: ' + c.name + (i ? ', number of clubs' : '') + what + ' (CM Database Builder)', name = c.name + ' ' + i;
    // the name of each choice; the whole scan once for each cup
    const named = (f, what) => assert.deepStrictEqual(builder.find(make(f)).map(x => x.label), [label(what)], name);
    named(() => {}, '');
    named((v, r) => { v.setInt32(r + 32, 5000, true); v.setInt32(r + 36, 100, true); }, ', prize money');
    named((v, r) => v.setUint16(r + 6, v.getUint16(r + 6, true) ^ 0x400, true), ', draw');
    only(make((v, r) => { v.setUint16(r + 6, (v.getUint16(r + 6, true) & 0x700), true); v.setUint16(r + 8, 7, true); v.setUint16(r + 10, 0, true); v.setInt32(r + 12, 0, true); v.setUint8(r + 25, 0); v.setUint8(r + 26, 2); v.setUint8(r + 27, 13); }), label(', rounds'), name);
    for (const bad of [(v, r) => v.setInt32(r + 32, 21e6, true), (v, r) => v.setUint8(r + 26, 3), (v, r) => v.setUint8(r, v.getUint8(r) ^ 1)]) assert.deepStrictEqual(builder.find(make(bad)), [], name + ' bad value');
  });
});

test('German Cup and Time Machine', { skip }, () => {
  for (const l of D.filling) only(put(copy(), l), 'Cup: German Cup, clubs of the lower divisions (CM Database Builder)', 'filling');
  assert.deepStrictEqual(D.seasons.map(s => s.year), Array.from({ length: 36 }, (_, i) => 1965 + i));
  for (const y of D.seasons) {
    const b = copy(); put(b, y.world); for (const l of [...Object.values(y.points), ...Object.values(y.places), ...Object.values(y.leagues)]) put(b, l);
    sy.writeYear(b, y.year); sy.writeOldYears(b, y.year); for (const l of [...Object.values(y.leagues), ...Object.values(y.places), ...Object.values(y.points), y.world]) put2(b, l);
    const s = scan.scan(b, orig, { maker: false }), all = labels(s).join('\n'), name = y.year + '-' + String(y.year + 1).slice(2);
    assert.strictEqual(s.unknownBytes, 0, name);
    for (const [k, l] of Object.entries(y.points)) if (l.some(x => x[1] !== x[2])) assert.ok(all.includes('Time Machine ' + name + ': two points for a win' + (k === 'points' ? '' : ', ' + k)), name + ' ' + k);
    for (const k of Object.keys(y.leagues)) assert.ok(all.includes('Time Machine ' + name + ': ' + k), k);
    assert.ok(all.includes('World Cups and European Championships')); for (const k of Object.keys(y.places)) assert.match(all, new RegExp('promotion and relegation[:,] ' + k, 'i'));
    // the seasons share changes: only the season of the start year gives its name
    for (const l of labels(s)) assert.ok(!/^Time Machine/.test(l) || l.startsWith('Time Machine ' + name), name + ': ' + l);
    // an exe of the Builder up to 4.4 (four seasons), and one of 4.5 or 4.6 (30 seasons have other leagues now)
    const earlier = builder.OLDER.filter(o => o.year === y.year);
    for (const o of earlier) {
      const older = Uint8Array.from(b), part = o.leagues['leagues of the time'] ? 'leagues of the time' : 'French rules of 2001 left out';
      for (const l of [y.leagues[part], ...(o.world.length ? [y.world] : [])]) for (const [at, was] of l) older.set(Buffer.from(was, 'hex'), at);
      sy.writeYear(older, y.year); sy.writeOldYears(older, y.year); for (const l of [...Object.entries(y.leagues).filter(x => x[0] !== part).map(x => x[1]), ...Object.values(y.places), ...Object.values(y.points), ...Object.values(o.leagues), o.world.length ? o.world : y.world]) put2(older, l);
      const r = scan.scan(older, orig, { maker: false }); assert.strictEqual(r.unknownBytes, 0, name + ' older'); assert.deepStrictEqual(new Set(labels(r)), new Set(labels(s)), name + ' older');
    }
    // half of the leagues of the time is an unknown change
    const both = earlier.map(o => o.leagues['leagues of the time']).filter(Boolean).map(l => new Set(l.map(x => x[0])));   // a place that every way of writing the season has
    const pts = (o) => D.points.some(l => o >= l.at && o < l.at + l.code[0][0].length / 2), [o, old] = y.leagues['leagues of the time'].find(x => x[1] !== x[2] && !pts(x[0]) && both.every(s => s.has(x[0]))), half = Uint8Array.from(b); half.set(Buffer.from(old, 'hex'), o);
    // it loses its name; the leagues of the season before or after can be the same but for that place
    assert.ok(!builder.find(half).some(x => x.label.startsWith('Time Machine ' + name + ': leagues of the time')), name + ' half');
  }
});

test('points for a win: every league has a name with two and with three points, half of one has not', { skip }, () => {
  assert.strictEqual(D.points.length, 69);
  for (const l of D.points) l.code.forEach(([three, two], i) => {
    const place = Buffer.from(orig.subarray(l.at, l.at + three.length / 2)).toString('hex'); if (!i) assert.strictEqual(place, three, l.name);
    const b = copy(); b.set(Buffer.from(two, 'hex'), l.at);
    const found = builder.find(b); assert.ok(found.some(x => x.label === 'Two points for a win: ' + l.name + ' (CM Database Builder)'), l.name + ' ' + i);
    if (i) return;
    assert.strictEqual(scan.scan(b, orig, { maker: false }).unknownBytes, 0, l.name);
    const diff = [...Buffer.from(two, 'hex')].flatMap((v, k) => (v === orig[l.at + k] ? [] : [l.at + k]));
    if (diff.length > 1) { b[diff[0]] = orig[diff[0]]; assert.ok(scan.scan(b, orig, { maker: false }).unknownBytes > 0, l.name + ' half'); }
  });
  const all = copy(); for (const l of D.points) all.set(Buffer.from(l.code[0][1], 'hex'), l.at);
  const s = scan.scan(all, orig, { maker: false }); assert.strictEqual(s.unknownBytes, 0); assert.strictEqual(labels(s).length, 69);
});

test('a season of the Time Machine where the user changed the points of some leagues', { skip }, () => {
  for (const year of [1970, 1984, 1996]) {
    const y = D.seasons.find(s => s.year === year), b = copy(), name = 'Time Machine ' + year + '-' + (year + 1) % 100;
    for (const l of [y.world, ...Object.values(y.points), ...Object.values(y.places)]) put2(b, l);
    sy.writeYear(b, year); sy.writeOldYears(b, year); for (const l of [...Object.values(y.leagues), ...Object.values(y.places), ...Object.values(y.points), y.world]) put2(b, l);
    let n = 0; const is = (l, h) => Buffer.from(b.subarray(l.at, l.at + h.length / 2)).toString('hex') === h;
    D.points.forEach((l, i) => { if (i % 2) return; for (const [three, two] of l.code) { if (is(l, three)) b.set(Buffer.from(two, 'hex'), l.at); else if (is(l, two)) b.set(Buffer.from(three, 'hex'), l.at); else continue; n++; break; } });
    const s = scan.scan(b, orig, { maker: false }); assert.ok(n > 25, String(n)); assert.strictEqual(s.unknownBytes, 0, name);
    assert.ok(labels(s).includes(name + ': leagues of the time (CM Database Builder)')); assert.ok(labels(s).filter(l => / points for a win: /.test(l)).length > 10);
    for (const l of labels(s)) assert.ok(!/^Time Machine/.test(l) || l.startsWith(name), l);
  }
});

test('the first World Cup of a start in 2005 to 2025 belongs to the start year', { skip }, () => {
  for (const y of [2005, 2009, 2013, 2017, 2021, 2025]) { const b = copy(); sy.writeYear(b, y); sy.writeOldYears(b, y); const s = scan.scan(b, orig, { maker: false }); assert.strictEqual(s.unknownBytes, 0, String(y)); assert.deepStrictEqual(labels(s), ['Start year ' + y]); }
});

test('League Sizes: own numbers of clubs in 17 nations have a name, half of them have not', { skip }, () => {
  const { freeSizeBytes, freeProblem, seasonSizes } = require('../src/core/sizes'), F = D.free, seen = new Set();
  const PLACES = { England: ['English Premier Division', 'English First Division', 'English Second Division', 'English Third Division', 'English Conference'], Italy: ['Italian Serie A'], Germany: ['German First Division', 'German Second Division'], Spain: ['Spanish First Division', 'Spanish Second Division'], France: ['French First Division', 'French Second Division'], Holland: ['Dutch Premier Division', 'Dutch First Division'], Belgium: ['Belgian First Division', 'Belgian Second Division'], Turkey: ['Turkish Premier Division', 'Turkish 2. Division Category A'], Russia: ['Russian Premier Division', 'Russian First Division'], Croatia: ['Croatian First Division', 'Croatian Second Division North', 'Croatian Second Division South'], Scotland: ['Scottish First Division', 'Scottish Second Division', 'Scottish Third Division'], 'Northern Ireland': ['Northern Irish League Premier Division', 'Northern Irish League First Division'], Sweden: ['Swedish Premier Division'], Denmark: ['Danish Premier Division', 'Danish First Division', 'Danish Second Division'], Japan: ['Japanese J-League 2'], Greece: ['Greek National A Division', 'Greek National B Division'], Portugal: ['Portuguese Premier League', 'Portuguese Second League'] };
  assert.strictEqual(Object.values(PLACES).flat().length, Object.keys(F).length);
  for (const [place, divs] of Object.entries(PLACES)) for (const pick of [d => F[d].min, d => F[d].max, d => F[d].min + 1, d => F[d].clubs + 1, d => F[d].clubs - 1]) {
    const s = Object.fromEntries(divs.map(d => [d, Math.max(F[d].min, Math.min(F[d].max, pick(d)))])); if (place === 'England') Object.assign(s, { [divs[0]]: 24, [divs[1]]: 22, [divs[2]]: 24, [divs[3]]: 22 });
    if (freeProblem(place, s)) continue; const l = freeSizeBytes(place, s); if (!l.length) continue; seen.add(place);
    const b = put(copy(), l.map(x => [x.at, x.old, x.new])), r = scan.scan(b, orig, { maker: false }); assert.strictEqual(r.unknownBytes, 0, place + ' ' + Object.values(s)); assert.deepStrictEqual(labels(r), ['League sizes of the user: ' + place + ' ' + Object.values(s).join(', ') + ' (CM Database Builder)']);
    const x = l.find(x => x.old !== x.new); b.set(Buffer.from(x.old, 'hex'), x.at); assert.ok(scan.scan(b, orig, { maker: false }).unknownBytes > 0, place + ' half');
  }
  assert.strictEqual(seen.size, 17, [...seen].join());
});

test('the cups of the time and the names of the competitions by year have a name, half of one has not', { skip }, () => {
  const pt = require('../src/cm0102-core/exe/core/patcher'), big = Uint8Array.from(pt.expand(Buffer.from(orig))), base = scan.scan(big, orig, { maker: false }).unknownBytes;
  for (const [k, label] of [['cwc', "European Cups Of The Time, With The Cup Winners' Cup"], ['southam', 'South American Cups Of The Time'], ['cupnames', 'Names Of The Competitions By Year'], ['emptyrows', 'No Empty Years In The History Of These Cups']]) {
    const c = D[k], b = Uint8Array.from(big); put2(b, c.runs); if (c.realAt || c.namesAt) b.set([1, 2, 3, 4, 5], c.realAt || c.namesAt);
    const r = scan.scan(b, orig, { maker: false }); assert.strictEqual(r.unknownBytes, base, k); assert.ok(labels(r).includes(label + ' (CM Database Builder)'), k);
    const [o] = c.runs[0]; b[o] ^= 1; assert.ok(scan.scan(b, orig, { maker: false }).unknownBytes > base, k + ' half');
  }
});

test('an old start year without the seasons of CM Start Year 2.9 gets a note', { skip }, () => {
  const note = (year, f) => { const b = copy(); sy.writeYear(b, year); f(b); return known.seasonsNote(b, orig); };
  for (const [y, re] of [[1970, /no league match/], [1979, /no league match/], [1980, /World Cup qualifiers/], [1990, /World Cup qualifiers/]]) { assert.match(note(y, b => sy.writeLongAgo(b, y)), re, String(y)); assert.strictEqual(note(y, b => sy.writeOldYears(b, y)), '', String(y)); }
  for (const y of [2001, 2026]) assert.strictEqual(note(y, () => {}), '', String(y));
});

test('no patch of the catalog alone looks like a change of the Builder', { skip }, () => {
  for (const p of cat.CATALOG) { const plan = cat.planApply(orig, need(p.id)); if (plan.ok) assert.deepStrictEqual(builder.find(plan.buf).map(x => x.label), [], p.id); }
});

test('a patch does not write over a change of the Builder and does not take one out', { skip }, () => {
  const jap = cat.byId.get('fo:Japan 2nd Division: 2 relegation places'), b = put(copy(), D.promotion.Japan[0].runs);
  assert.strictEqual(cat.planApply(b, [jap.id]).ok, false);
  assert.deepStrictEqual(known.blockers(b, jap, known.explain(b).labels), ['Promotion and relegation: Japan (CM Database Builder)']);
  // a patch of the user in the code of a cup: at a byte that the cup did not change, and with the byte that the cup has
  const sh = D.cups[0].shapes[0], code = Buffer.from(sh.code, 'hex'), c = copy(); c.set(code, sh.at);
  const free = [...code].findIndex((v, i) => orig[sh.at + i] === v), same = [...code].findIndex((v, i) => orig[sh.at + i] !== v);
  const h2 = (v) => v.toString(16).padStart(2, '0');
  const mk = (id, i, nw) => cat.addEntry(pf.toEntry(id, id, '0x' + (sh.at + i).toString(16) + ' 0x' + h2(orig[sh.at + i]) + ' 0x' + h2(nw), orig));
  mk('user:free', free, code[free] ^ 1); mk('user:same', same, code[same]);
  try {
    assert.match(cat.planApply(c, ['user:free']).errors.join(), /a change of this database is there/);
    assert.match(cat.planRemove(c, ['user:same']).errors.join(), /a change of this database is there/);
    assert.ok(cat.planApply(orig, ['user:free']).ok);
  } finally { cat.removeEntry('user:free'); cat.removeEntry('user:same'); }
});

test('exes made by CM Database Builder are fully explained', { skip: process.env.CMDB_EXES ? skip : 'CMDB_EXES not set (exes with ; between them)' }, () => {
  for (const f of process.env.CMDB_EXES.split(';')) assert.strictEqual(scan.scan(new Uint8Array(fs.readFileSync(f)), orig, { maker: false }).unknownBytes, 0, f);
});
