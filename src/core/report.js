'use strict';
// A text report: what an exe differs in from the original 3.9.68.
const cat = require('./catalog');
const sy = require('../cm0102-core/exe/core/startyear');
const hx = (n) => '0x' + n.toString(16);

function build({ exePath, buf, sha, scan, orig, states, journal, version }) {
  const L = [];
  L.push('CM Patch Manager ' + version + ' - report');
  L.push('Exe: ' + exePath);
  L.push('Size: ' + buf.length + ' bytes   SHA-256: ' + sha);
  L.push('Start year in the exe: ' + sy.currentYear(buf));
  L.push('');
  L.push('PATCHES (' + cat.CATALOG.filter(p => !p.hidden).length + ' known)');
  const label = { on: 'IN', off: 'out', partial: 'PARTLY IN', 'partial-other': 'PARTLY IN (other code too)', changed: 'BLOCKED (other code there)', 'off-assumed': 'out' };
  for (const src of ['CM0102Patcher', 'Patch file', 'Your patch file']) {
    const list = cat.CATALOG.filter(p => p.source === src && !p.hidden);
    if (!list.length) continue;
    L.push('');
    L.push('  ' + src);
    for (const p of list) L.push('    [' + (label[states[p.id].state] || states[p.id].state) + '] ' + p.name);
  }
  if (!scan) {
    L.push('');
    L.push(orig ? 'No scan was made.' : 'No original exe was found, so the bytes that differ from the original are not listed. Choose it with File > Choose the original exe.');
    return L.join('\r\n') + '\r\n';
  }
  L.push('');
  L.push('WHAT DIFFERS FROM THE ORIGINAL 3.9.68');
  L.push('  ' + scan.diffBytes + ' bytes differ. Explained: ' + (scan.diffBytes - scan.unknownBytes) + '. Not explained by any known patch (unknown changes): ' + scan.unknownBytes + '.');
  for (const e of scan.explained) L.push('    ' + String(e.bytes).padStart(8) + '  ' + e.label);
  if (scan.groups.length) {
    L.push('');
    L.push('UNKNOWN CHANGES, by place (a guess from the cm0102 function map, not a proof)');
    for (const g of scan.groups.slice(0, 200)) {
      L.push('  ' + (g.kind === 'function' ? g.name + ' (' + g.file + ')' : g.kind === 'global' ? 'data ' + g.name : 'area ' + g.name) + ': ' + g.bytes + ' bytes in ' + g.ranges.length + ' places');
      if (g.purpose) L.push('      ' + g.purpose);
      for (const r of g.ranges.slice(0, 6)) L.push('      file ' + hx(r.off) + (r.va ? ' (address ' + hx(r.va) + ')' : '') + ', ' + r.len + ' bytes');
      if (g.ranges.length > 6) L.push('      ... ' + (g.ranges.length - 6) + ' more');
    }
    if (scan.groups.length > 200) L.push('  ... ' + (scan.groups.length - 200) + ' more places');
  }
  if (journal && journal.length) {
    L.push('');
    L.push('CHANGES MADE BY THIS TOOL');
    for (const j of journal) L.push('  ' + j.time + '  ' + j.label);
  }
  return L.join('\r\n') + '\r\n';
}
module.exports = { build };
