'use strict';
// The changes that CM Database Builder (Make Game Exe) and CM Database Tool (Adapt To CM0102) write into the exe,
// apart from the names (known.js): league sizes, places in the European cups, nation swaps, competitions that are
// switched off or hidden. Read only: they belong to a database, so this tool names them and never writes them.
// A change is named only when ALL its bytes are there; half of one stays an unknown change.
const D = require('../../data/builder-changes.json');

const u32 = (b, o) => (o + 4 <= b.length ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : -1);
const le = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
const bytes = (h) => Uint8Array.from(Buffer.from(h, 'hex'));
const at = (buf, o, list) => o >= 0 && o + list.length <= buf.length && list.every((v, i) => buf[o + i] === v);

const SIZES = Object.entries(D.sizes).map(([place, l]) => ({ place, runs: l.map(([o, , nw]) => [o, [...bytes(nw)]]) }));
const NATION = new Map();   // value in the exe -> name
for (const [n, v] of Object.entries(D.nations)) if (!NATION.has(v)) NATION.set(v, n.replace(/(^|[\s&-])([a-z])/g, (_m, a, b) => a + b.toUpperCase()));

// Numbers of the European cup places (db/europlaces.ts): the sets of values that are written together, 7 places
const EURO_AT = [0x5043ed, 0x50440f, 0x503d48, 0x504755, 0x503da1, 0x5045f1, 0x503dac];
const EURO_SETS = [];
for (const [two, groups] of [[15, 9], [31, 12]]) for (const [mid, rest] of [[3, 2], [3, 3], [5, 4], [5, 5]]) EURO_SETS.push([groups, two, two, mid, mid, rest, rest]);
// a nation without a national cup gets its UEFA Cup places from the league (db/swap.ts)
const NO_CUP = [0x504819, [0xe9, 0x0a, 0x03, 0x00, 0x00]];

// "Hide leagues that are switched off" (db/adapt.ts): a jump in the list of the start screen and its code at the end of .text
const HIDE_SITE = 0x41d767, HIDE_CAVE = 0x5660e5, HIDE_BACK = 0x41d76d, HIDE_SKIP = 0x41db7e;
function hideCode(ids) {
  const c = [], rel = (to) => c.push(...le(to - (HIDE_CAVE + c.length + 4)));
  const hide = 6 + 10 * ids.length + 5;
  c.push(0x0f, 0x84); rel(HIDE_SKIP);
  for (const id of ids) { c.push(0x80, 0x7d, 0x00, id, 0x0f, 0x84); rel(HIDE_CAVE + hide); }
  c.push(0xe9); rel(HIDE_BACK);
  c.push(0xc6, 0x85, 0x1c, 0x01, 0x00, 0x00, 0x00, 0x83, 0x3d, 0x04, 0x2d, 0xae, 0x00, 0x10, 0x7e, 0x0a, 0xc7, 0x05, 0x04, 0x2d, 0xae, 0x00, 0x10, 0x00, 0x00, 0x00, 0xe9); rel(HIDE_SKIP);
  return c;
}
function hidden(buf) {
  if (!at(buf, HIDE_SITE, [0xe9, ...le(HIDE_CAVE - HIDE_SITE - 5), 0x90])) return null;
  const ids = [];
  for (let o = HIDE_CAVE + 6; at(buf, o, [0x80, 0x7d, 0x00]) && ids.length < 256; o += 10) ids.push(buf[o + 3]);
  const code = hideCode(ids);
  return ids.length && at(buf, HIDE_CAVE, code) ? { ids, code } : null;
}

// [{ label, runs: [[offset, bytes]] }]: every change of the two tools that this exe holds
function find(buf) {
  const out = [];
  for (const s of SIZES) if (s.runs.every(([o, b]) => at(buf, o, b))) out.push({ label: 'League sizes of 1980-81: ' + s.place + ' (CM Database Builder)', runs: s.runs });
  const euro = EURO_AT.map(o => buf[o]), set = EURO_SETS.findIndex(x => x.every((v, i) => v === euro[i]));
  if (set > 0) out.push({ label: 'Places in the European cups (CM Database Builder)', runs: EURO_AT.map((o, i) => [o, [euro[i]]]) });

  // who plays in which place
  const holder = new Map();
  for (const [place, p] of Object.entries(D.places)) {
    const v = u32(buf, p.sites[0]), own = D.nations[place.toLowerCase()];
    if (!NATION.has(v) || !p.sites.every(o => u32(buf, o) === v)) continue;
    holder.set(v, place);
    if (v !== own) out.push({ label: 'Nation swap: ' + NATION.get(v) + ' in the place of ' + place + ' (CM Database Builder or Database Tool)', runs: p.sites.map(o => [o, le(v)]) });
  }
  for (const [nation, c] of Object.entries(D.continental)) {
    const place = holder.get(D.nations[nation.toLowerCase()]);
    if (!place || place === nation) continue;
    const runs = [...c.top.map(o => [o, le(D.places[place].top)]), ...c.cup.map(o => [o, le(D.places[place].cup)])];
    if (runs.every(([o, b]) => at(buf, o, b))) out.push({ label: 'Nation swap: continental cups of ' + nation + ' (CM Database Builder or Database Tool)', runs });
  }
  if (at(buf, ...NO_CUP)) out.push({ label: 'Nation swap: UEFA Cup places of a nation without a cup (CM Database Builder or Database Tool)', runs: [NO_CUP] });

  const off = D.switches.filter(o => buf[o] === 0xeb);
  if (off.length) out.push({ label: 'Competitions switched off (CM Database Tool)', runs: off.map(o => [o, [0xeb]]) });
  const h = hidden(buf);
  if (h) {
    const pe = u32(buf, 0x3c), sec = pe + 24 + (buf[pe + 20] | (buf[pe + 21] << 8)), rawSize = u32(buf, sec + 16);
    const runs = [[HIDE_SITE, [...buf.subarray(HIDE_SITE, HIDE_SITE + 6)]], [HIDE_CAVE, h.code]];
    if (u32(buf, sec + 8) === rawSize) runs.push([sec + 8, le(rawSize)]);   // the section is mapped to its end
    out.push({ label: 'Leagues hidden on the start screen (CM Database Tool)', runs });
  }
  return out;
}
module.exports = { find, DATA: D };
