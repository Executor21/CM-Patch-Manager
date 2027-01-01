'use strict';
const $ = (id) => document.getElementById(id);
let INFO = null, EXE = null, SCAN = null, SELG = null, SELR = null, ASK = null;
const OPEN = new Set();
const CLOSED = new Set();
const GROUPS = ['Screens And Menus', 'Game Speed', 'Match Engine Fixes', 'Colours And Kits', 'Texts', 'Economy And Board', 'Game Rules', 'Bug Fixes', 'Database And Competitions', 'Start And System', 'For Testing', 'Base Code'];
const GROUP_HELP = {
  'Colours And Kits': 'Colour changers by melanzalko keep their colour in a few bytes at the start of the patch; put in, then change the colour with a hex editor or save the patch as a .patch file and edit it.',
  'Bug Fixes': 'Forum fixes marked untested are code readings by the forum members and have not been played through.',
  'Match Engine Fixes': 'Fixes for how attributes count inside a match, benchmarked by Agevak. Positioning Marking Remove Mega Boost and Marking Cap 75 Repatch fix the same bug in two ways: use one of them.',
  'For Testing': 'Patches for benchmarking (running many seasons by program, with the Benchmarker tool by Agevak). Not meant for normal play.',
  'Base Code': 'Code that other patches need. Put in automatically when a patch needs it.',
};

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const hx = (n) => '0x' + Number(n).toString(16);
const size = (n) => n.toLocaleString('en-US');
const bytesOf = (n) => size(n) + (n === 1 ? ' byte' : ' bytes');
const picked = (id, v) => document.querySelectorAll('#' + id + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
function setTheme(t) { document.documentElement.dataset.theme = t; picked('pTheme', t); window.api.setSettings({ theme: t }); }
function setLang(l) { I18N.set(l); picked('pLang', l); window.api.setSettings({ lang: l }); if (INFO) { renderExe(); renderUnknown(); } }
document.querySelectorAll('#pTheme button').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.v)));
document.querySelectorAll('#pLang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.v)));
// what a patch does, in the language of the window
const descOf = (p) => (I18N.lang() === 'el' && PATCHES_EL[p.id]) || p.desc;
const firstSentence = (s) => { const m = /^.*?[.!;](?= [A-ZΑ-ΩΆΈΉΊΌΎΏ(]|$)/.exec(s); return m ? m[0] : s; };
function showModal(html, guide) { $('modal').firstElementChild.classList.toggle('guide', !!guide); $('modalBody').innerHTML = html; $('modal').classList.remove('hidden'); $('modalOk').focus(); }
$('modalOk').addEventListener('click', () => $('modal').classList.add('hidden'));
const nameOf = (id) => { const p = INFO.patches.find(x => x.id === id); return p ? p.name : id; };

// ------------------------------------------------------------ tabs
function tab(name) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('hidden', p.id !== 'page-' + name));
  document.querySelector('main').scrollTop = 0;
  if (name === 'fix' && EXE && EXE.ok && !FIX) loadFix();
  if (name === 'unknown' && EXE && EXE.ok && !SCAN) rescan();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));

// ------------------------------------------------------------ exe
function renderExe() {
  const box = $('exeInfo');
  $('startBox').classList.toggle('hidden', !!(EXE && EXE.ok));
  if (!EXE) { $('exePath').value = ''; box.innerHTML = ''; renderPatches(); renderHistory(); return; }
  $('exePath').value = EXE.path;
  if (!EXE.ok) { box.innerHTML = '<span class="err">' + esc(EXE.error || 'Cannot read this file.') + '</span>'; renderPatches(); renderHistory(); return; }
  const L = [];
  L.push('<span class="k">Version</span><span class="ok">3.9.68</span> &middot; ' + size(EXE.size) + ' bytes &middot; ' + (EXE.original ? '<span class="ok">the untouched original</span>' : '<span>changed (patched)</span>')
    + (EXE.expanded ? ' &middot; <span>with the 2 MB added section</span>' : '') + (EXE.tapani ? ' &middot; <span class="warn">Tapani patch found</span>' : ''));
  L.push('<span class="k">Original for comparison</span>' + (EXE.originalRef ? '<span class="ok">found</span>: ' + esc(EXE.originalRef.self ? 'this exe' : EXE.originalRef.path)
    : '<span class="warn">not found</span>. <span>Without it the Unknown Changes page is empty.</span> <button id="bOrig" class="btn tiny">Choose it...</button>'));
  if (EXE.bosman) L.push('<span class="k">Bosman Edition</span><span class="warn">This folder belongs to CM 01-02 Bosman Edition. Its launcher only starts an untouched cm0102.exe, so patches do not belong in it.</span>');
  const pr = EXE.problems || [];
  L.push('<span class="k">Patch check</span>' + (pr.length ? pr.map(p => '<span class="' + (p.level === 'stop' ? 'err' : 'warn') + '">' + esc(p.text) + '</span>').join('<br><span class="k"></span>')
    : '<span class="ok">no problem found</span>'));
  L.push('<span class="k">Backup</span>' + (EXE.backup ? '<span class="notr">' + esc(EXE.backup.split(/[\\/]/).pop()) + '</span>' : '<span>none yet (made at the first change)</span>'));
  box.innerHTML = L.join('<br>');
  const b = $('bOrig'); if (b) b.addEventListener('click', chooseOriginal);
  renderPatches(); renderHistory();
}

async function load(r) {
  EXE = r; SCAN = null; SELG = null; SELR = null; FIX = null;
  if (r && r.catalogChanged) await refreshInfo();
  renderExe(); renderUnknown();
  if (r && r.ok) loadFix(); else renderFix();
  if (r && r.ok && !$('page-unknown').classList.contains('hidden')) rescan();
}
async function choose() { const r = await window.api.choose(); if (r) load(r); }
async function chooseOriginal() { const r = await window.api.chooseOriginal(); if (r) load(r); }

// ------------------------------------------------------------ patches
const STATE = {
  on: ['on', 'In The Exe'], off: ['off', 'Not In'], 'off-assumed': ['off', 'Not In'], partial: ['part', 'Partly In'],
  'partial-other': ['bad', 'Partly In, Other Code Too'], changed: ['bad', 'Blocked: Other Code Is There'],
};
function renderPatches() {
  const body = $('patchBody');
  if (!EXE || !EXE.ok || !INFO) { body.innerHTML = '<tr><td colspan="4" class="muted">Choose the game\'s cm0102.exe.</td></tr>'; $('patchNote').innerHTML = ''; return; }
  const fs = $('fState').value, src = $('fSource').value, q = $('fFind').value.trim().toLowerCase();
  const inCount = INFO.patches.filter(p => EXE.patches[p.id] && EXE.patches[p.id].state === 'on').length;
  $('patchNote').innerHTML = inCount + ' of ' + INFO.patches.length + ' known patches are in this exe.';
  const grp = $('fGroup').value;
  // group by group, in the order of GROUPS; a group header opens and closes its patches (a search or a filter opens all)
  const rows = new Map();
  for (const p of INFO.patches) {
    const st = EXE.patches[p.id]; if (!st) continue;
    const on = st.state === 'on';
    if (fs === 'in' && !(on || st.state.startsWith('partial'))) continue;
    if (fs === 'out' && (on)) continue;
    if (src !== 'all' && p.source !== src) continue;
    if (grp !== 'all' && p.group !== grp) continue;
    if (q && !p.name.toLowerCase().includes(q) && !descOf(p).toLowerCase().includes(q)) continue;
    if (!rows.has(p.group)) rows.set(p.group, []);
    rows.get(p.group).push(p);
  }
  const filtering = fs !== 'all' || src !== 'all' || grp !== 'all' || q;
  let html = '';
  const order = [...GROUPS, ...[...rows.keys()].filter(g => !GROUPS.includes(g))];
  for (const g of order) {
    const list = rows.get(g); if (!list) continue;
    const inG = list.filter(p => EXE.patches[p.id].state === 'on').length;
    const open = filtering || !CLOSED.has(g);
    html += '<tr class="grp" data-group="' + esc(g) + '"><td colspan="4"><span class="arrow">' + (open ? '&#9662;' : '&#9656;') + '</span> ' + esc(g)
      + ' <span class="muted small">' + list.length + ' patch' + (list.length === 1 ? '' : 'es') + (inG ? ', ' + inG + ' in the exe' : '') + '</span>'
      + (GROUP_HELP[g] ? '<div class="muted small ghelp">' + esc(GROUP_HELP[g]) + '</div>' : '') + '</td></tr>';
    if (!open) continue;
    for (const p of list) {
    const st = EXE.patches[p.id];
    const on = st.state === 'on';
    const [cls, txt] = STATE[st.state] || ['off', st.state];
    const rel = [];
    if (p.needs.length) rel.push('<span>Needs ' + p.needs.map(nameOf).map(esc).join(', ') + '</span>');
    if (p.clash.length) rel.push('<span class="warn">Clashes With '  + p.clash.map(nameOf).map(esc).join(', ') + '</span>');
    if (p.expand) rel.push('<span>Needs The 2 MB Added Section</span>');
    const canPut = !on && st.state !== 'changed';
    html += '<tr class="prow" data-id="' + esc(p.id) + '"><td><b class="notr">' + esc(p.name) + '</b>' + (OPEN.has(p.id) ? '' : '<div class="pdesc notr">' + esc(firstSentence(descOf(p))) + '</div>') + '</td><td><span class="pill ' + cls + '">' + txt + '</span></td><td class="muted">' + (rel.join(' &middot; ') || '') + '</td><td class="act">'
      + (on || st.state.startsWith('partial') ? '<button class="btn mini" data-act="remove" data-id="' + esc(p.id) + '">Take out</button> ' : '')
      + (canPut ? '<button class="btn mini def" data-act="apply" data-id="' + esc(p.id) + '">Put in</button>' : '') + '</td></tr>';
    if (OPEN.has(p.id)) {
      const d = [];
      if (p.desc) d.push('<span class="notr">' + esc(descOf(p)) + '</span>');
      if (st.by && st.by.length) d.push('<span class="err">Why it cannot go in: this exe has other changes in the same place.</span><br><span class="err">' + st.by.map(esc).join('</span><br><span class="err">') + '</span>');
      else if (st.state === 'changed') d.push('<span class="err">Why it cannot go in: this exe has other changes in the same place.</span>');
      d.push('Changes ' + size(p.bytes) + (p.bytes === 1 ? ' byte in ' : ' bytes in ') + p.edits + ' place' + (p.edits === 1 ? '' : 's') + (p.file ? ' (file ' + esc(p.file) + ')' : '') + '.');

      if (st.total) d.push('In this exe: ' + st.nw + ' of ' + st.total + ' bytes are the patch\'s, ' + st.old + ' are original, ' + st.other + ' are something else.');
      if (p.note) d.push('<span class="warn">' + esc(p.note) + '</span>');
      if (p.neededBy.length) d.push('Needed by ' + p.neededBy.map(nameOf).map(esc).join(', ') + '.');
      d.push('<button class="btn mini" data-act="export" data-id="' + esc(p.id) + '">Save as a .patch file...</button>' + (p.user ? ' <button class="btn mini" data-act="forget" data-id="' + esc(p.id) + '">Forget this file</button>' : ''));
      html += '<tr class="det"><td colspan="4">' + d.join('<br>') + '</td></tr>';
    }
    }
  }
  body.innerHTML = html || '<tr><td colspan="4" class="muted">No patch matches.</td></tr>';
}
$('patchBody').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-act]');
  if (b) {
    e.stopPropagation();
    const id = b.dataset.id, act = b.dataset.act;
    if (act === 'apply') { const r = await window.api.apply(id); if (r) load(r); }
    else if (act === 'remove') { const r = await window.api.remove(id); if (r) load(r); }
    else if (act === 'export') await window.api.exportPatch(id);
    else if (act === 'forget') { if (await window.api.forgetPatchFile(id)) { await refreshInfo(); renderExe(); } }
    return;
  }
  const gh = e.target.closest('tr.grp');
  if (gh) { const g = gh.dataset.group; if (CLOSED.has(g)) CLOSED.delete(g); else CLOSED.add(g); renderPatches(); return; }
  const row = e.target.closest('tr.prow');
  if (row) { const id = row.dataset.id; if (OPEN.has(id)) OPEN.delete(id); else OPEN.add(id); renderPatches(); }
});
['fState', 'fSource', 'fGroup', 'fFind'].forEach(id => $(id).addEventListener('input', renderPatches));
$('bAddPatch').addEventListener('click', addPatchFile);
async function addPatchFile() { if (await window.api.addPatchFile()) { await refreshInfo(); if (EXE && EXE.path) load(await window.api.describe(EXE.path)); } }
async function refreshInfo() {
  INFO = await window.api.info();
  const sources = [...new Set(INFO.patches.map(p => p.source))];
  const cur = $('fSource').value;
  $('fSource').innerHTML = '<option value="all">All Sources</option>' + sources.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
  $('fSource').value = sources.includes(cur) ? cur : 'all';
  const groups = [...new Set(INFO.patches.map(p => p.group))].sort((x, y) => (GROUPS.indexOf(x) + 99) % 99 - (GROUPS.indexOf(y) + 99) % 99);
  const gc = $('fGroup').value;
  $('fGroup').innerHTML = '<option value="all">All Groups</option>' + groups.map(g => '<option value="' + esc(g) + '">' + esc(g) + '</option>').join('');
  $('fGroup').value = groups.includes(gc) ? gc : 'all';
}

// ------------------------------------------------------------ problems and their ways out
let FIX = null, PICKS = {}, fixSeq = 0;
const LEVEL = { stop: ['bad', 'Stops The Game'], warn: ['part', 'Warning'], tip: ['off', 'Suggestion'] };
async function loadFix() {
  const my = ++fixSeq; FIX = null; renderFix();
  const l = await window.api.problems(); if (my !== fixSeq) return;
  FIX = l; PICKS = Object.fromEntries(l.map(p => [p.id, p.recommended])); renderFix();
}
const works = (w) => w !== 'leave' && w !== 'hand';
function renderFix() {
  const top = $('fixTop'), body = $('fixBody'), count = $('fixCount'), n = FIX ? FIX.filter(p => p.level !== 'tip').length : 0;
  count.textContent = n; count.classList.toggle('hidden', !n);
  if (!EXE || !EXE.ok) { top.innerHTML = '<span class="muted">Choose the game\'s cm0102.exe.</span>'; body.innerHTML = ''; return; }
  if (!FIX) { top.innerHTML = '<span class="muted">Checking the exe...</span>'; body.innerHTML = ''; return; }
  const auto = FIX.filter(p => works(p.recommended)).length, hand = FIX.filter(p => p.recommended === 'hand').length;
  const same = FIX.every(p => PICKS[p.id] === p.recommended), any = Object.values(PICKS).some(works);
  top.innerHTML = '<b>Recommended</b><p><span>' + (!FIX.length ? 'Everything is in order.' : auto ? auto + ' of ' + FIX.length + ' findings are put right in one go with the ways that are marked.' : hand ? 'What is left needs you.' : 'What is left does no harm.') + '</span></p>'
    + (any ? '<button id="bFixAll" class="btn def">' + (same ? 'Do All Recommended' : 'Do What Is Chosen') + '</button> ' : '') + (same ? '' : '<button id="bFixBack" class="btn">Choose The Recommended Again</button>');
  body.innerHTML = FIX.map(p => '<div class="problem"><b>' + esc(p.title) + '</b> <span class="pill ' + LEVEL[p.level][0] + '">' + LEVEL[p.level][1] + '</span><div class="muted">' + esc(p.info) + '</div>'
    + p.options.map(o => '<label class="way' + (o.id === p.recommended ? ' rec' : '') + '"><input type="radio" name="' + esc('w ' + p.id) + '" data-id="' + esc(p.id) + '" value="' + o.id + '"' + (PICKS[p.id] === o.id ? ' checked' : '') + '><b>' + esc(o.label) + '</b>' + (o.id === p.recommended ? ' <span class="pill on">Recommended</span>' : '') + '<div class="muted small">' + esc(o.text) + '</div></label>').join('') + '</div>').join('');
  const go = $('bFixAll'), back = $('bFixBack');
  if (go) go.addEventListener('click', async () => { go.disabled = true; const r = await window.api.solve(PICKS); if (r) load(r); });
  if (back) back.addEventListener('click', () => { PICKS = Object.fromEntries(FIX.map(p => [p.id, p.recommended])); renderFix(); });
}
$('fixBody').addEventListener('change', (e) => { const i = e.target; if (i.dataset.id) { PICKS[i.dataset.id] = i.value; renderFix(); } });

// ------------------------------------------------------------ unknown changes
async function rescan() {
  if (!EXE || !EXE.ok) return;
  $('scanInfo').innerHTML = 'Scanning...';
  SCAN = await window.api.scan();
  renderUnknown();
}
// the changes that a tool makes for a database can be many (51 cups): one line for each kind, that opens
const KIND = [[/^League sizes of ([\d-]+): (.+)$/, 'League Sizes', m => m[2] + ', ' + m[1]], [/^League sizes of the user: (.+)$/, 'League Sizes'], [/^Promotion and relegation: (.+)$/, 'Promotion And Relegation'], [/^Cup: ([^,]+)(?:, (.+))?$/, 'Cups', m => m[1] + (m[2] ? ': ' + m[2] : '')],
  [/^(Two|Three) points for a win: (.+)$/, 'Points For A Win', m => m[2] + ', ' + m[1].toLowerCase() + ' points'],
  [/^Nation swap: (.+)$/, 'Nation Swaps'], [/^Time Machine ([\d-]+): (.+)$/, m => 'Time Machine ' + m[1], m => m[2]]];
const OPENED = new Set();
function explainedHtml(list) {
  const lines = new Map();
  for (const e of list) {
    const tool = / \((CM Database [^)]+)\)$/.exec(e.label), text = tool ? e.label.slice(0, tool.index) : e.label;
    let head = null, item = null;
    if (tool) for (const [re, h, i] of KIND) { const m = re.exec(text); if (m) { head = (typeof h === 'function' ? h(m) : h); item = i ? i(m) : m[1]; break; } }
    const key = head || e.label; if (!lines.has(key)) lines.set(key, { head, by: tool ? tool[1] : '', bytes: 0, items: [], text });
    const l = lines.get(key); l.bytes += e.bytes; if (item) l.items.push([e.bytes, item]);
  }
  const n = (v) => '<span class="n">' + size(v) + '</span>', by = (l) => (l.by ? ' <span class="muted">(' + esc(l.by) + ')</span>' : '');
  return [...lines.values()].sort((a, b) => b.bytes - a.bytes).map(l => l.head
    ? '<details data-key="' + esc(l.head) + '"' + (OPENED.has(l.head) ? ' open' : '') + '><summary>' + n(l.bytes) + ' <span>' + esc(l.head) + '</span> <span class="muted">' + l.items.length + '</span>' + by(l) + '</summary>' + l.items.map(([v, t]) => '<div>' + n(v) + '<span>' + esc(t) + '</span></div>').join('') + '</details>'
    : '<div>' + n(l.bytes) + '<span><span>' + esc(l.text) + '</span>' + by(l) + '</span></div>').join('');
}
$('scanInfo').addEventListener('toggle', (e) => { const k = e.target.dataset && e.target.dataset.key; if (k) { if (e.target.open) OPENED.add(k); else OPENED.delete(k); } }, true);
function renderUnknown() {
  const box = $('scanInfo');
  $('unknownBox').classList.toggle('hidden', !(SCAN && SCAN.unknownBytes));
  $('bExportAll').disabled = true; $('bExportOne').disabled = true;
  if (!EXE || !EXE.ok) { box.innerHTML = '<span class="muted">Choose the game\'s cm0102.exe.</span>'; $('groupBody').innerHTML = ''; $('groupDetail').innerHTML = ''; return; }
  if (!SCAN) { box.innerHTML = '<span class="muted">Scan to compare this exe with the original.</span>'; $('groupBody').innerHTML = ''; $('groupDetail').innerHTML = ''; return; }
  if (SCAN.noOriginal) { box.innerHTML = '<span class="warn">The original exe was not found next to this one. Choose it, then scan again.</span> <button id="bOrig2" class="btn tiny">Choose it...</button>'; $('bOrig2').addEventListener('click', chooseOriginal); $('groupBody').innerHTML = ''; $('groupDetail').innerHTML = ''; return; }
  const known = SCAN.diffBytes - SCAN.unknownBytes;
  const L = [];
  if (SCAN.diffBytes && !SCAN.unknownBytes) L.push('<div class="ok">Every changed byte is explained.</div>');
  L.push('<div class="sum"><b>' + size(SCAN.diffBytes) + ' bytes differ from the original.</b> <span class="ok">' + size(known) + ' explained</span> &middot; <span class="' + (SCAN.unknownBytes ? 'warn' : 'ok') + '">' + size(SCAN.unknownBytes) + ' unknown</span></div>');
  if (SCAN.diffBytes) L.push('<div class="bar"><i class="k"></i><i class="u"></i></div>');
  if (SCAN.explained.length) L.push('<div class="muted small">Who made them, with the number of bytes. Click a line with an arrow to open it.</div><div class="explained">' + explainedHtml(SCAN.explained) + '</div>');
  box.innerHTML = L.join('');
  // the page does not allow style in the text of the HTML
  const bar = box.querySelector('.bar'); if (bar) { bar.children[0].style.width = 100 * known / SCAN.diffBytes + '%'; bar.children[1].style.width = 100 * SCAN.unknownBytes / SCAN.diffBytes + '%'; }
  $('bExportAll').disabled = !SCAN.unknownBytes;
  const gb = $('groupBody');
  gb.innerHTML = SCAN.groups.map(g => '<tr class="prow' + (SELG === g.key ? ' sel' : '') + '" data-key="' + esc(g.key) + '"><td><span class="notr">' + esc(g.name) + '</span><div class="muted small">' + esc(g.kind === 'function' ? g.file : g.kind === 'global' ? 'data' : 'area') + '</div></td><td>' + size(g.bytes) + '</td></tr>').join('')
    || '<tr><td colspan="2" class="ok">Every changed byte is explained.</td></tr>';
  renderGroup();
}
$('groupBody').addEventListener('click', (e) => { const r = e.target.closest('tr.prow'); if (r) { SELG = r.dataset.key; SELR = null; renderUnknown(); } });
function renderGroup() {
  const d = $('groupDetail');
  const g = SCAN && SCAN.groups.find(x => x.key === SELG);
  $('bExportOne').disabled = !g;
  if (!g) { d.innerHTML = '<div class="muted">Choose a place on the left.</div>'; return; }
  let h = '<div class="sum"><b class="notr">' + esc(g.name) + '</b>' + (g.file ? ' <span class="muted notr">(' + esc(g.file) + ')</span>' : '') + '<br>' + (g.purpose ? '<span class="notr">' + esc(g.purpose) + '</span>' + (g.conf && g.conf !== 'high' ? ' <span class="muted">(name ' + esc(g.conf) + ' confidence)</span>' : '') : '<span class="muted">No function or variable of the map is here.</span>')
    + '<br><span class="muted">' + size(g.bytes) + ' changed bytes in ' + g.count + ' place' + (g.count === 1 ? '' : 's') + '</span></div>';
  h += '<div class="rangeList"><table class="list"><thead><tr><th>File offset</th><th>Address</th><th>Size</th></tr></thead><tbody id="rangeBody"></tbody></table></div>';
  h += '<div id="rangeDetail"></div>';
  d.innerHTML = h;
  // every place, with a scroll bar
  longList($('rangeBody'), { total: g.ranges.length, key: 'ranges', sig: g.key, row: (i) => {
    const r = g.ranges[i], tr = document.createElement('tr');
    tr.className = 'prow' + (SELR === r.off ? ' sel' : ''); tr.dataset.off = r.off;
    tr.innerHTML = '<td class="mono">' + hx(r.off) + '</td><td class="mono">' + (r.va ? hx(r.va) : '') + '</td><td>' + bytesOf(r.len) + '</td>';
    tr.addEventListener('click', () => showRange(r.off, r.len));
    return tr;
  } }).refresh();
  if (SELR !== null) { const r = g.ranges.find(x => x.off === SELR); if (r) showRange(r.off, r.len); }
}
function codeBlock(lines) {
  if (!lines.length) return '<span class="muted">(no code here)</span>';
  return lines.map(l => (l.changed ? '<span class="chg">' : '') + esc(hx(l.addr).padEnd(9)) + ' ' + esc(l.bytes.padEnd(18)) + ' ' + esc(l.text) + (l.note ? '  <span class="cmt">; ' + esc(l.note) + '</span>' : '') + (l.changed ? '</span>' : '')).join('\n');
}
async function showRange(off, len) {
  SELR = off;
  document.querySelectorAll('#groupDetail tr.prow').forEach(tr => tr.classList.toggle('sel', Number(tr.dataset.off) === off));
  const box = $('rangeDetail'); box.innerHTML = '<div class="muted">Reading the code...</div>';
  const r = await window.api.describeRange(off, len);
  if (!r) { box.innerHTML = ''; return; }
  let h = '<div class="sum"><b>' + hx(off) + '</b>, ' + bytesOf(len) + (r.va ? ' (address ' + hx(r.va) + ', ' + esc(r.section) + ')' : '') + '<br>' + esc(r.summary) + '</div>';
  for (const n of r.notes) h += '<div class="sum">' + esc(n) + '</div>';
  h += '<div class="hexline"><span>Before:</span> ' + esc(r.bytesBefore) + '<br><span>Now:</span> ' + esc(r.bytesAfter) + '</div>';
  if (r.before.length || r.after.length) h += '<div class="code"><div><h3>Original code</h3><pre class="notr">' + codeBlock(r.before) + '</pre></div><div><h3>Code now</h3><pre class="notr">' + codeBlock(r.after) + '</pre></div></div>';
  const tx = (list) => list.map(t => (t.va ? hx(t.va) + ' ' : '') + (t.name ? t.name + ' ' : '') + (t.text ? '"' + t.text + '"' : '')).join('<br>');
  const tb = r.texts.before.length ? tx(r.texts.before.map(t => ({ ...t, name: esc(t.name || ''), text: esc(t.text || '') }))) : '', ta = r.texts.after.length ? tx(r.texts.after.map(t => ({ ...t, name: esc(t.name || ''), text: esc(t.text || '') }))) : '';
  if (tb || ta) h += '<div class="code gap"><div><h3>Texts it touched</h3><div class="hexline notr">' + (tb || '-') + '</div></div><div><h3>Texts it touches now</h3><div class="hexline notr">' + (ta || '-') + '</div></div></div>';
  box.innerHTML = h;
  box.scrollIntoView({ block: 'nearest' });
}
$('bRescan').addEventListener('click', rescan);
$('bExportAll').addEventListener('click', () => window.api.exportUnknown(null));
$('bExportOne').addEventListener('click', () => { const g = SCAN && SCAN.groups.find(x => x.key === SELG); if (g) window.api.exportUnknown(g.ranges.map(r => r.off)); });

// ------------------------------------------------------------ history
function renderHistory() {
  const h = EXE && EXE.ok ? EXE.history : [];
  $('histBody').innerHTML = h.length ? h.slice().reverse().map(e => '<tr><td>' + esc(new Date(e.time).toLocaleString()) + '</td><td>' + esc(e.label) + '</td><td>' + size(e.bytes) + '</td></tr>').join('') : '<tr><td colspan="3" class="muted">Nothing was changed by this tool yet.</td></tr>';
  $('histInfo').textContent = EXE && EXE.ok ? 'The backup is a copy of the whole exe, in the same folder.' : '';
  $('bUndo').disabled = !h.length; $('bRestore').disabled = !(EXE && EXE.backup);
}
$('bUndo').addEventListener('click', async () => { const r = await window.api.undo(); if (r) load(r); });
$('bRestore').addEventListener('click', async () => { const r = await window.api.restoreBackup(); if (r) load(r); });
$('bChoose').addEventListener('click', choose);

// ------------------------------------------------------------ messages in the app's window
function showAsk(q) {
  ASK = q;
  $('askIcon').textContent = q.type === 'warning' ? '!' : 'i';
  $('askIcon').className = 'askIcon ' + q.type;
  $('askMsg').textContent = q.message;
  $('askDetail').textContent = q.detail;
  const box = $('askButtons'); box.innerHTML = '';
  q.buttons.forEach((label, i) => {
    const b = document.createElement('button');
    b.className = 'btn' + (i === q.defaultId ? ' def' : '');
    b.textContent = label;
    b.addEventListener('click', () => answerAsk(i));
    box.appendChild(b);
  });
  $('ask').classList.remove('hidden');
  const def = box.children[q.defaultId]; if (def) def.focus();
}
function answerAsk(i) { if (!ASK) return; const id = ASK.id; ASK = null; $('ask').classList.add('hidden'); window.api.answer(id, i); }
document.addEventListener('keydown', (e) => { if (ASK && e.key === 'Escape') answerAsk(ASK.cancelId); });

const GUIDE = [
  ['Put A Patch In', ['Choose the cm0102.exe of your game.', 'In Patches, click a name to read what it does.', 'Click Put In. A box says what will change. Say yes, and it is done.', 'Close the game first: Windows does not let anyone change an exe that is running.']],
  ['Go Back', ['Take Out removes one patch. Edit > Undo The Last Change takes one step back. In History, Restore The Backup brings back the exe from before the first change.']],
  ['Check And Fix', ['Shows what is not right in the exe: a patch that is only half there, a patch without the one that it needs, a start year that is not whole. Every problem has its ways out, and one is marked Recommended. Do All Recommended does them in one go, and one Undo takes all of it back.']],
  ['What The Colours Say', ['In The Exe: your game has it. Not In: you can put it in. Partly In: only a part of it is there. Blocked: something else is written in the same place. Click the patch to see what.']],
  ['Needs And Clashes', ['Some patches need another one. It goes in together with them. Two patches that clash cannot be in the same exe: the tool offers to replace one with the other.']],
  ['Unknown Changes', ['Shows everything that is different from the original exe, and who made it. League sizes, promotion, cups, points for a win and the Time Machine belong to a database: change them in CM Database Builder, not here.']],
  ['Good To Know', ['Works only with the original exe, version 3.9.68. The launcher of CM 01-02 Bosman Edition does not start a changed exe.', 'A patch that says "not tested in game" was only checked in the code. Keep a copy of your saves.']],
];
const showGuide = () => showModal('<div class="guideText">' + GUIDE.map(([h, l]) => '<h3>' + h + '</h3>' + l.map(t => '<div>' + esc(t) + '</div>').join('')).join('') + '</div>', true);
$('bHelp').addEventListener('click', showGuide);
async function init() {
  const s = await window.api.getSettings();
  document.documentElement.dataset.theme = s.theme === 'light' ? 'light' : 'dark';
  picked('pTheme', s.theme === 'light' ? 'light' : 'dark'); I18N.set(s.lang); picked('pLang', I18N.lang());
  await refreshInfo();
  window.api.onAsk(showAsk);
  window.api.onMenu(async (a) => {
    if (a === 'open') choose();
    else if (a === 'openFolder') { if (EXE) window.api.openFolder(EXE.path); }
    else if (a === 'chooseOriginal') chooseOriginal();
    else if (a === 'addPatch') addPatchFile();
    else if (a === 'report') window.api.saveReport();
    else if (a === 'exportUnknown') { tab('unknown'); if (!SCAN) await rescan(); window.api.exportUnknown(null); }
    else if (a === 'undo') { const r = await window.api.undo(); if (r) load(r); }
    else if (a === 'restore') { const r = await window.api.restoreBackup(); if (r) load(r); }
    else if (a === 'rescan') { tab('unknown'); rescan(); }
    else if (a === 'tabPatches') tab('patches');
    else if (a === 'tabFix') tab('fix');
    else if (a === 'tabUnknown') tab('unknown');
    else if (a === 'tabHistory') tab('history');
    else if (a === 'themeDark') setTheme('dark');
    else if (a === 'themeLight') setTheme('light');
    else if (a === 'langEn') setLang('en');
    else if (a === 'langEl') setLang('el');
    else if (a === 'guide') showGuide();
    else if (a === 'about') showModal('<b>CM Patch Manager</b><br>Version ' + esc(INFO.version) + '<br><br>Shows which patches the original Championship Manager 01/02 exe (cm0102.exe 3.9.68) has, puts patches in and takes them out after checking every old byte, and finds changes that no known patch explains.<br><br>'
      + 'Patches: CM0102Patcher by Nick (with work by Tapani, Saturn, xeno and the champman0102.co.uk community), the match engine, display and benchmark patches of Agevak (github.com/agevak/CM0102), the fault behind More Staff Rows found by maxevans60 (CM 01/02 Bosman Edition), and the .patch files of the community, by their authors. Function and variable names: CM 01/02 function map by maxevans60 (CC BY 4.0, github.com/maxevans60/cm0102-function-map). Disassembly: Capstone.<br><br>Free and open source software (MIT license): everyone can take the code.<br>Parts of CM 01-02 Bosman Edition (maxevans60): PolyForm Noncommercial, not for sale.<br><a href="https://github.com/Executor21/CM-Patch-Manager" target="_blank">github.com/Executor21/CM-Patch-Manager</a><br><br>\u00a9 2026 Executor21');
  });
  renderExe(); renderUnknown();
  if (s.exe) { const r = await window.api.describe(s.exe); if (r) load(r); }
}
init();
