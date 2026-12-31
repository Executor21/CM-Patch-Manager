'use strict';
// Compares an exe with the original 3.9.68 and explains every changed byte: by a known patch or setting,
// by the code of a database maker (CM 65-66 ... 84-85), or not at all ("unknown change").
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const known = require('./known');
const exe = require('./exe');
const fm = require('./funcmap');

const MAKER_DIR = path.join(__dirname, '..', '..', 'data', 'dbcode');
let makers = null;
function loadMakers() {
  if (!makers) {
    makers = fs.readdirSync(MAKER_DIR).filter(f => f.endsWith('.json.gz')).map(f => {
      const p = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(MAKER_DIR, f))).toString('utf8'));
      const vals = new Uint8Array(p.size), mask = new Uint8Array(p.size);
      for (const [o, b64] of p.runs) { const b = Buffer.from(b64, 'base64'); vals.set(b, o); mask.fill(1, o, o + b.length); }
      const tail = Buffer.from(p.tail, 'base64'); vals.set(tail, 0x6dc000); mask.fill(1, 0x6dc000, 0x6dc000 + tail.length);
      return { id: p.id, title: p.title, vals, mask, size: p.size };
    });
  }
  return makers;
}

const GAP = 8;   // changed bytes less than this far apart are one change

// buf: the exe; orig: the original 3.9.68 exe. opts.maker: also explain by maker code.
function scan(buf, orig, opts = {}) {
  const n = Math.max(buf.length, orig.length);
  const { labels, states, namesAreas } = known.explain(buf);
  const secs = exe.sections(buf);
  const diff = [];   // changed offsets
  for (let i = 0; i < n; i++) {
    const a = i < buf.length ? buf[i] : 0, b = i < orig.length ? orig[i] : 0;
    if (a !== b) diff.push(i);
  }
  // coverage
  const explainedBy = new Map();   // label -> bytes
  let unknown = [];
  const mk = opts.maker === false ? [] : loadMakers();
  const makerBytes = new Map();
  // bytes after the last section (CM0102Patcher appends its log) are not code
  let end = 0;
  for (const sc of secs) end = Math.max(end, sc.raw + sc.rsize);
  const tailAt = end && end < buf.length ? end : buf.length;
  // pointers of the names fix: a changed dword in the game's code that points into the names areas
  const vaAreas = namesAreas.map(([a, b]) => [exe.vaOfFile(secs, a), exe.vaOfFile(secs, b - 1)]);
  const pointsIntoNames = (i) => {
    if (!vaAreas.length) return false;
    for (let k = 0; k < 4; k++) {
      const q = i - k;
      if (q < 1 || q + 4 > buf.length) continue;
      const v = (buf[q] | (buf[q + 1] << 8) | (buf[q + 2] << 16) | (buf[q + 3] << 24)) >>> 0;
      if (vaAreas.some(([a, b]) => v >= a && v <= b)) return true;
    }
    return false;
  };
  for (const i of diff) {
    if (!labels.has(i) && pointsIntoNames(i)) labels.set(i, known.NAMES_LABEL);
    if (i >= tailAt) { const t = 'Text appended after the last section (a tool\'s log)'; explainedBy.set(t, (explainedBy.get(t) || 0) + 1); continue; }
    const l = labels.get(i);
    if (l) { explainedBy.set(l, (explainedBy.get(l) || 0) + 1); continue; }
    unknown.push(i);
  }
  // maker code: the byte is the same as the maker's exe has it
  const stillUnknown = [];
  if (mk.length && unknown.length) {
    const score = mk.map(() => 0);
    for (const i of unknown) mk.forEach((m, k) => { if (i < m.size && m.mask[i] && m.vals[i] === buf[i]) score[k]++; });
    let best = -1;
    score.forEach((s, k) => { if (best < 0 || s > score[best]) best = k; });
    const m = best >= 0 && score[best] > unknown.length * 0.3 ? mk[best] : null;
    for (const i of unknown) {
      if (m && i < m.size && m.mask[i] && m.vals[i] === buf[i]) makerBytes.set(m.title, (makerBytes.get(m.title) || 0) + 1);
      else stillUnknown.push(i);
    }
    // the exe of a maker has two points for a win and swapped nations of its own: such a byte is the maker's, not a change of our tools
    if (m) for (const i of diff) {
      const l = labels.get(i);
      if (i < tailAt && i < m.size && l && / \(CM Database /.test(l) && m.mask[i] && m.vals[i] === buf[i]) { makerBytes.set(m.title, (makerBytes.get(m.title) || 0) + 1); const n = explainedBy.get(l) - 1; if (n) explainedBy.set(l, n); else explainedBy.delete(l); }
    }
  } else stillUnknown.push(...unknown);
  for (const [t, c] of makerBytes) explainedBy.set('Code of the database maker: ' + t, c);

  // ranges of unknown bytes
  const ranges = [];
  for (const i of stillUnknown) {
    const l = ranges[ranges.length - 1];
    if (l && i - (l.off + l.len) < GAP) l.len = i - l.off + 1;
    else ranges.push({ off: i, len: 1 });
  }
  for (const r of ranges) {
    const sec = exe.sectionOfFile(secs, r.off);
    r.section = sec ? sec.name : (r.off >= buf.length ? 'after the exe' : '?');
    r.va = sec && sec.va !== undefined ? sec.va + (r.off - sec.raw) : null;
    r.fn = r.va ? fm.functionAt(r.va) : null;
    r.global = r.va && !r.fn ? fm.globalAt(r.va) : null;
    r.changed = 0;
    for (let k = 0; k < r.len; k++) { const o = r.off + k; const a = o < buf.length ? buf[o] : 0, b = o < orig.length ? orig[o] : 0; if (a !== b) r.changed++; }
  }
  // by function
  const groups = new Map();
  for (const r of ranges) {
    const key = r.fn ? 'f:' + r.fn.addr : r.global ? 'g:' + r.global.addr : 's:' + r.section;
    let g = groups.get(key);
    if (!g) {
      g = { key, kind: r.fn ? 'function' : r.global ? 'global' : 'area', name: r.fn ? r.fn.name : r.global ? r.global.name : r.section,
        file: r.fn ? r.fn.file : r.global ? r.global.file : '', purpose: r.fn ? r.fn.purpose : r.global ? r.global.desc : '',
        conf: r.fn ? r.fn.conf : r.global ? r.global.conf : '', addr: r.fn ? r.fn.addr : r.global ? r.global.addr : (r.va || 0), size: r.fn ? r.fn.size : 0, ranges: [], bytes: 0 };
      groups.set(key, g);
    }
    g.ranges.push(r); g.bytes += r.changed;
  }
  const patchStates = {};
  for (const [id, s] of Object.entries(states)) patchStates[id] = s.state;
  return {
    size: buf.length, diffBytes: diff.length, unknownBytes: stillUnknown.length,
    explained: [...explainedBy].map(([label, bytes]) => ({ label, bytes })).sort((a, b) => b.bytes - a.bytes),
    ranges, groups: [...groups.values()].sort((a, b) => b.bytes - a.bytes), patchStates,
  };
}
module.exports = { scan, loadMakers };
