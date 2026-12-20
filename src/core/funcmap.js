'use strict';
// cm0102 function map (every function and global of cm0102.exe 3.9.68, by address).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
let M = null;
function load() {
  if (!M) {
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'funcmap.json.gz'))).toString('utf8'));
    M = { fns: j.fns.map(([a, size, file, name, purpose, conf]) => ({ addr: a, size, file, name, purpose, conf })),
      globals: j.globals.map(([a, size, file, type, name, desc, conf]) => ({ addr: a, size, file, type, name, desc, conf })) };
  }
  return M;
}
function find(list, va) {
  let lo = 0, hi = list.length - 1, best = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (list[mid].addr <= va) { best = mid; lo = mid + 1; } else hi = mid - 1; }
  return best;
}
// the function that holds address va (null when none, or when va is past its end)
function functionAt(va) {
  const L = load().fns, i = find(L, va);
  if (i < 0) return null;
  const f = L[i];
  return va < f.addr + Math.max(f.size, 1) ? f : null;
}
function globalAt(va) {
  const L = load().globals, i = find(L, va);
  if (i < 0) return null;
  const g = L[i];
  return va < g.addr + Math.max(g.size, 1) ? g : null;
}
module.exports = { functionAt, globalAt, load };
