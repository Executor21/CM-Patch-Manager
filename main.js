'use strict';
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const cat = require('./src/core/catalog');
const pt = require('./src/cm0102-core/exe/core/patcher');
const sy = require('./src/cm0102-core/exe/core/startyear');
const check = require('./src/cm0102-core/exe/core/check');
const exeu = require('./src/core/exe');
const scanner = require('./src/core/scan');
const describer = require('./src/core/describe');
const pf = require('./src/core/patchfile');
const journal = require('./src/core/journal');
const report = require('./src/core/report');
const known = require('./src/core/known');
const solver = require('./src/core/solve');
const EL = require('./src/renderer/lang_el');

const APP_NAME = 'CM Patch Manager';
app.setName(APP_NAME);
// settings in %APPDATA%\CM Patch Manager, also for the portable exe
app.setPath('userData', path.join(app.getPath('appData'), APP_NAME));

let win = null;
let ORIG = null;          // { path, buf }  the original 3.9.68 exe, for the comparison
let CUR = null;           // { path, buf, scan }

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function readSettings() { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch (e) { return {}; } }
function writeSettings(obj) { try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(obj, null, 2)); } catch (e) { /* ignore */ } }
function patchSettings(p) { const s = { ...readSettings(), ...p }; writeSettings(s); return s; }
const userPatchDir = () => path.join(app.getPath('userData'), 'patches');

const send = (action) => { if (win && !win.isDestroyed()) win.webContents.send('menu', action); };
// texts of the menu bar and of the windows of Windows that choose a file; everything else is translated in the window
const T = (t) => (readSettings().lang === 'el' && EL.text[t]) || t;
function buildMenu() {
  const s = readSettings(), dark = s.theme !== 'light', el = s.lang === 'el';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: T('&File'), submenu: [
      { label: T('&Open cm0102.exe…'), accelerator: 'CmdOrCtrl+O', click: () => send('open') },
      { label: T('Open The Game &Folder'), click: () => send('openFolder') },
      { type: 'separator' },
      { label: T('Choose The &Original Exe For The Comparison…'), click: () => send('chooseOriginal') },
      { label: T('&Add A .patch File…'), click: () => send('addPatch') },
      { type: 'separator' },
      { label: T('&Save The Report…'), accelerator: 'CmdOrCtrl+S', click: () => send('report') },
      { label: T('Save The Unknown Changes As A &.patch File…'), click: () => send('exportUnknown') },
      { type: 'separator' },
      { label: T('E&xit'), click: () => app.quit() },
    ] },
    { label: T('&Edit'), submenu: [
      { label: T('&Undo The Last Change'), accelerator: 'CmdOrCtrl+Z', click: () => send('undo') },
      { label: T('&Restore The Backup'), click: () => send('restore') },
      { type: 'separator' },
      { label: T('&Scan Again'), accelerator: 'F5', click: () => send('rescan') },
    ] },
    { label: T('&View'), submenu: [
      { label: T('&Patches'), accelerator: 'CmdOrCtrl+1', click: () => send('tabPatches') },
      { label: T('&Check And Fix'), accelerator: 'CmdOrCtrl+2', click: () => send('tabFix') },
      { label: T('&Unknown Changes'), accelerator: 'CmdOrCtrl+3', click: () => send('tabUnknown') },
      { label: T('&History'), accelerator: 'CmdOrCtrl+4', click: () => send('tabHistory') },
      { type: 'separator' },
      { label: T('&Dark Theme'), type: 'radio', checked: dark, click: () => send('themeDark') },
      { label: T('&Light Theme'), type: 'radio', checked: !dark, click: () => send('themeLight') },
      { type: 'separator' },
      { label: 'English', type: 'radio', checked: !el, click: () => send('langEn') },
      { label: 'Ελληνικά', type: 'radio', checked: el, click: () => send('langEl') },
    ] },
    { label: T('&Help'), submenu: [{ label: T('&How To Use'), accelerator: 'F1', click: () => send('guide') }, { type: 'separator' }, { label: T('&About ') + APP_NAME, click: () => send('about') }] },
  ]));
}

function createWindow() {
  const s = readSettings(), b = s.bounds || {};
  win = new BrowserWindow({
    width: b.width || 1100, height: b.height || 800, x: b.x, y: b.y, minWidth: 820, minHeight: 560,
    title: APP_NAME, backgroundColor: '#0f1626', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  if (s.maximized) win.maximize();
  buildMenu();
  win.loadFile(path.join(__dirname, 'src', 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\/github\.com\/Executor21\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.on('close', () => {
    const cur = readSettings();
    cur.maximized = win.isMaximized();
    if (!win.isMaximized() && !win.isMinimized()) cur.bounds = win.getBounds();
    writeSettings(cur);
  });
  win.on('closed', () => { win = null; });
}

// ---------------------------------------------------------------- messages in the app's own window
let askSeq = 0;
function ask(opts) {
  if (process.env.CMPM_TEST_ANSWER != null) return Promise.resolve({ response: Number(process.env.CMPM_TEST_ANSWER) });
  if (!win || win.isDestroyed()) return Promise.resolve({ response: opts.cancelId != null ? opts.cancelId : 1 });
  const id = ++askSeq;
  return new Promise((resolve) => {
    ipcMain.once('ask:answer:' + id, (_e, r) => resolve({ response: Number.isInteger(r) ? r : opts.cancelId }));
    win.webContents.send('ask', { id, type: opts.type || 'question', message: opts.message || '', detail: opts.detail || '',
      buttons: opts.buttons || ['OK'], defaultId: opts.defaultId != null ? opts.defaultId : 0, cancelId: opts.cancelId != null ? opts.cancelId : 1 });
  });
}
const tell = (message, detail, type) => ask({ type: type || 'info', message, detail, buttons: ['OK'], defaultId: 0, cancelId: 0 });
function friendly(e) {
  if (e && (e.code === 'EBUSY' || e.code === 'EPERM' || e.code === 'EACCES'))
    return 'Windows did not allow writing ' + (e.path ? path.basename(e.path) : 'a file') + '. Close the game if it is running, and check that the folder is not read-only (a game in Program Files may need this tool to be run as administrator).';
  return e && e.message ? e.message : String(e);
}

// ---------------------------------------------------------------- files
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const readExe = (p) => new Uint8Array(fs.readFileSync(p));

// the original exe: the one chosen before, or an exe next to this one (or a backup) that is the untouched 3.9.68
function findOriginal(exe, buf) {
  const tryPath = (p) => {
    try {
      const st = fs.statSync(p);
      if (!st.isFile() || st.size !== exeu.ORIGINAL_SIZE) return null;
      const b = readExe(p);
      return sha256(b) === exeu.ORIGINAL_SHA256 ? { path: p, buf: b } : null;
    } catch (e) { return null; }
  };
  if (buf && buf.length === exeu.ORIGINAL_SIZE && sha256(buf) === exeu.ORIGINAL_SHA256) return { path: exe, buf };
  const s = readSettings();
  const cands = [];
  if (s.original) cands.push(s.original);
  if (exe) {
    cands.push(journal.backupPath(exe), exe + '.before-start-year.bak');
    const dir = path.dirname(exe);
    try { for (const f of fs.readdirSync(dir)) if (/\.(exe|bak)$/i.test(f) || /cm0102/i.test(f)) cands.push(path.join(dir, f)); } catch (e) { /* ignore */ }
    cands.push(path.join(dir, 'game', 'cm0102.exe'), path.join(dir, '..', 'game', 'cm0102.exe'), path.join(dir, '..', 'cm0102.exe'));
  }
  for (const c of cands) { if (exe && path.resolve(c) === path.resolve(exe)) continue; const r = tryPath(c); if (r) return r; }
  return null;
}

function findBosman(exe) {
  let d = path.dirname(exe);
  for (let i = 0; i < 3; i++, d = path.dirname(d)) {
    try { if (fs.readdirSync(d).some(f => /^CM 01-02 Bosman Edition\.exe$/i.test(f))) return d; } catch (e) { /* ignore */ }
  }
  return null;
}

// a start before 2001 written by CM0102Patcher or by CM Start Year 2.7 and older: the 1997 of the transfer lists did not move
const longAgoStays = (buf) => !sy.longAgoRight(buf) && sy.longAgo(buf).every(y => y === 1997);

function describe(p) {
  const out = { path: p, ok: false };
  let buf;
  try { buf = readExe(p); } catch (e) { out.error = friendly(e); return out; }
  if (!sy.isV3968(buf)) { out.error = 'This is not the exe of Championship Manager 01/02 version 3.9.68 (the version text is missing). This tool works with the original game exe only.'; return out; }
  const sh = sha256(buf);
  const original = sh === exeu.ORIGINAL_SHA256;
  ORIG = findOriginal(p, buf);
  // the user's patch files are read against the original exe: again when it was found (or lost) after they were read
  if (!!ORIG !== userPatchesWithOrig) { loadUserPatches(); out.catalogChanged = true; }
  CUR = { path: p, buf, scan: null };
  const { labels, states } = known.explain(buf);
  const patches = {};
  for (const [id, s] of Object.entries(states)) patches[id] = { state: s.state, total: s.total, nw: s.nw, old: s.old, other: s.other, by: s.other ? known.blockers(buf, cat.byId.get(id), labels) : [] };
  const problems = check.checkExe(buf, {}).map(x => ({ level: x.level, text: check.describe(x) }));
  if (longAgoStays(buf)) problems.push({ level: 'warn', text: 'The game starts in ' + sy.currentYear(buf) + ', but a fixed date of the transfer lists is still 1997: a game like this can stop with "transfer_manager..cpp 10691". CM Start Year 2.8 or newer puts it right: open this exe there and apply the same start year again.' });
  const seasons = ORIG && known.seasonsNote(buf, ORIG.buf); if (seasons) problems.push({ level: 'warn', text: seasons });
  Object.assign(out, {
    ok: true, size: buf.length, sha: sh, original, expanded: pt.isExpanded(buf), tapani: pt.isTapani(buf), bosman: findBosman(p),
    year: sy.currentYear(buf), patches, problems,
    originalRef: ORIG ? { path: ORIG.path, self: ORIG.path === p } : null,
    backup: fs.existsSync(journal.backupPath(p)) ? journal.backupPath(p) : null, history: journal.history(p),
  });
  return out;
}

function runScan() {
  if (!CUR) return null;
  if (!ORIG) return { noOriginal: true };
  CUR.scan = scanner.scan(CUR.buf, ORIG.buf);
  const s = CUR.scan;
  // the window gets the groups with ranges (positions only)
  return {
    size: s.size, diffBytes: s.diffBytes, unknownBytes: s.unknownBytes, explained: s.explained,
    groups: s.groups.map(g => ({ key: g.key, kind: g.kind, name: g.name, file: g.file, purpose: g.purpose, conf: g.conf, addr: g.addr, bytes: g.bytes,
      ranges: g.ranges.map(r => ({ off: r.off, len: r.len, va: r.va, section: r.section, changed: r.changed })), count: g.ranges.length })),
  };
}

// ---------------------------------------------------------------- IPC
ipcMain.handle('settings:get', () => readSettings());
ipcMain.handle('settings:set', (_e, p) => { const s = patchSettings(p); if (p && (p.lang || p.theme)) buildMenu(); return s; });
ipcMain.handle('app:info', () => ({
  version: app.getVersion().replace(/\.0$/, ''),
  patches: cat.CATALOG.filter(p => !p.hidden).map(p => ({ id: p.id, name: p.name, source: p.source, group: p.group || 'Other', desc: p.desc || '', note: p.note || '', file: p.file || '',
    bytes: p.runs.reduce((s, r) => s + r.nw.length, 0), edits: p.runs.length, expand: !!p.needsExpanded, user: !!p.user,
    needs: cat.relations.needs(p.id), clash: cat.relations.clash(p.id), neededBy: cat.relations.neededBy(p.id), oldDiffers: p.runs.some(r => r.fo) })),
}));

ipcMain.handle('exe:choose', async () => {
  const s = readSettings();
  const r = await dialog.showOpenDialog(win, {
    title: T('Choose the game\'s cm0102.exe'), defaultPath: s.exe ? path.dirname(s.exe) : undefined,
    filters: [{ name: 'cm0102.exe', extensions: ['exe'] }, { name: T('All files'), extensions: ['*'] }], properties: ['openFile'],
  });
  if (r.canceled || !r.filePaths.length) return null;
  patchSettings({ exe: r.filePaths[0] });
  return describe(r.filePaths[0]);
});
ipcMain.handle('exe:describe', (_e, p) => (p && fs.existsSync(p) ? describe(p) : null));
ipcMain.handle('exe:openFolder', (_e, p) => { if (p && fs.existsSync(p)) shell.showItemInFolder(p); });
ipcMain.handle('orig:choose', async () => {
  const s = readSettings();
  const r = await dialog.showOpenDialog(win, { title: T('Choose the original cm0102.exe (3.9.68, untouched)'), defaultPath: s.original ? path.dirname(s.original) : (CUR ? path.dirname(CUR.path) : undefined),
    filters: [{ name: 'cm0102.exe', extensions: ['exe'] }, { name: T('All files'), extensions: ['*'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths.length) return null;
  const p = r.filePaths[0];
  let b; try { b = readExe(p); } catch (e) { await tell('Cannot read this file', friendly(e), 'warning'); return null; }
  if (sha256(b) !== exeu.ORIGINAL_SHA256) { await tell('This is not the original exe', 'The comparison needs the untouched cm0102.exe 3.9.68 (7,192,576 bytes, SHA-256 0c78e7da...). This file is different: it has been patched or it is another version.', 'warning'); return null; }
  patchSettings({ original: p });
  return CUR ? describe(CUR.path) : null;
});
ipcMain.handle('scan:run', () => runScan());
ipcMain.handle('range:describe', async (_e, off, len) => {
  if (!CUR || !ORIG) return null;
  const r = await describer.describeRange(CUR.buf, ORIG.buf, off, len);
  // the code a hook jumps to: is that code an unknown change too?
  const secs = exeu.sections(CUR.buf);
  for (const l of r.after) {
    const m = l.changed && /^(jmp|call) 0x([0-9a-f]+)$/.exec(l.text);
    if (!m) continue;
    const f = exeu.fileOfVa(secs, parseInt(m[2], 16));
    const hit = f >= 0 && CUR.scan ? CUR.scan.ranges.find(x => f >= x.off && f < x.off + x.len) : null;
    if (hit) r.notes.push('The code it jumps to is another unknown change (file 0x' + hit.off.toString(16) + ', ' + hit.len + ' bytes): the two belong together.');
  }
  return r;
});

// ---- put a patch in / take it out
function needClosure(buf, id, seen = new Set()) {
  const out = [];
  const visit = (x) => {
    if (seen.has(x)) return; seen.add(x);
    for (const q of cat.relations.needs(x)) visit(q);
    if (x !== id && cat.stateOf(buf, cat.byId.get(x)).state !== 'on') out.push(x);
  };
  visit(id);
  return out;
}
const nameOf = (id) => cat.byId.get(id).name;
const listNames = (ids) => ids.map(nameOf).join(', ');

ipcMain.handle('patch:apply', async (_e, id) => {
  if (!CUR) return null;
  const p = cat.byId.get(id);
  try {
    let buf = readExe(CUR.path);
    const before = buf;
    let ids = [...needClosure(buf, id), id];
    const clashing = cat.relations.clash(id).filter(q => ['on', 'partial'].includes(cat.stateOf(buf, cat.byId.get(q)).state));
    let removed = [];
    if (clashing.length) {
      const a = await ask({ type: 'warning', message: p.name + ' clashes with ' + listNames(clashing),
        detail: 'They write different bytes in the same place of the exe, so only one of them can be in.\n\nTake ' + listNames(clashing) + ' out and put ' + p.name + ' in?', buttons: ['Replace', 'Cancel'], defaultId: 0, cancelId: 1 });
      if (a.response !== 0) return describe(CUR.path);
      const rm = cat.planRemove(buf, clashing);
      if (!rm.ok) { await tell(listNames(clashing) + ' cannot be taken out', rm.errors.join('\n'), 'warning'); return describe(CUR.path); }
      buf = rm.buf; removed = clashing;
    }
    const plan = cat.planApply(buf, ids);
    if (!plan.ok) { await tell(p.name + ' is not put in', plan.errors.join('\n\n'), 'warning'); return describe(CUR.path); }
    const nb = plan.edits.reduce((s, e) => s + e.after.length, 0);
    const lines = [];
    if (ids.length > 1) lines.push('It also needs: ' + listNames(ids.slice(0, -1)) + ' (they are put in too).');
    if (removed.length) lines.push('Taken out first: ' + listNames(removed) + '.');
    lines.push('About ' + nb + ' bytes change. All old bytes were checked: they are what the patch expects.');
    if (plan.expand) lines.push('The exe grows by 2 MB (the added section that CM0102Patcher also adds).');
    lines.push('A backup of the exe as it is now is kept (first change only) and the change can be undone (Edit > Undo).');
    for (const w of plan.warnings) lines.push('Note: ' + w);
    const a = await ask({ type: plan.warnings.length ? 'warning' : 'question', message: 'Put in ' + p.name + '?', detail: lines.join('\n\n'), buttons: ['Put in', 'Cancel'], defaultId: 0, cancelId: 1 });
    if (a.response !== 0) return describe(CUR.path);
    journal.commit(CUR.path, before, plan.buf, 'Put in ' + listNames(ids) + (removed.length ? ' (took out ' + listNames(removed) + ')' : ''), ids);
    return describe(CUR.path);
  } catch (e) { await tell('Nothing was written', friendly(e), 'warning'); return describe(CUR.path); }
});

ipcMain.handle('patch:remove', async (_e, id) => {
  if (!CUR) return null;
  const p = cat.byId.get(id);
  try {
    const buf = readExe(CUR.path);
    const dependents = cat.relations.neededBy(id).filter(q => cat.stateOf(buf, cat.byId.get(q)).state === 'on');
    let ids = [id];
    if (dependents.length) {
      const a = await ask({ type: 'warning', message: listNames(dependents) + ' needs ' + p.name,
        detail: 'Taking ' + p.name + ' out leaves ' + listNames(dependents) + ' without the code it was made for.\n\nTake ' + listNames(dependents) + ' out too?', buttons: ['Take both out', 'Cancel'], defaultId: 0, cancelId: 1 });
      if (a.response !== 0) return describe(CUR.path);
      ids = [...dependents, id];
    }
    const plan = cat.planRemove(buf, ids);
    if (!plan.ok) { await tell(p.name + ' is not taken out', plan.errors.join('\n\n'), 'warning'); return describe(CUR.path); }
    const nb = plan.edits.reduce((s, e) => s + e.after.length, 0);
    const lines = ['About ' + nb + ' bytes go back to the original 3.9.68 code. Every byte was checked first: it is what the patch wrote.', ...plan.warnings.map(w => 'Note: ' + w), 'The change can be undone (Edit > Undo).'];
    const a = await ask({ type: 'question', message: 'Take out ' + listNames(ids) + '?', detail: lines.join('\n\n'), buttons: ['Take out', 'Cancel'], defaultId: 0, cancelId: 1 });
    if (a.response !== 0) return describe(CUR.path);
    journal.commit(CUR.path, buf, plan.buf, 'Took out ' + listNames(ids), ids);
    return describe(CUR.path);
  } catch (e) { await tell('Nothing was written', friendly(e), 'warning'); return describe(CUR.path); }
});

// ---- the problems of the exe and their ways out
const solveCtx = () => ({ bosman: !!findBosman(CUR.path) });
ipcMain.handle('solve:list', () => (CUR ? solver.problems(CUR.buf, ORIG && ORIG.buf, solveCtx()) : []));
ipcMain.handle('solve:apply', async (_e, picks) => {
  if (!CUR) return null;
  try {
    const before = readExe(CUR.path), r = solver.solve(before, ORIG && ORIG.buf, picks, solveCtx());
    if (Buffer.compare(Buffer.from(before), Buffer.from(r.buf)) === 0) { await tell('Nothing to write', r.notes.join('\n') || 'The exe stays as it is.'); return describe(CUR.path); }
    const a = await ask({ type: 'question', message: 'Write these changes?', detail: r.notes.join('\n') + '\n\nEverything goes in as one change: Edit > Undo takes all of it back.', buttons: ['Write Them', 'Cancel'], defaultId: 0, cancelId: 1 });
    if (a.response !== 0) return describe(CUR.path);
    journal.commit(CUR.path, before, r.buf, 'Check And Fix: ' + r.notes.join(' '), r.ids);
    return describe(CUR.path);
  } catch (e) { await tell('Nothing was written', friendly(e), 'warning'); return describe(CUR.path); }
});

ipcMain.handle('exe:undo', async () => {
  if (!CUR) return null;
  try {
    const buf = readExe(CUR.path);
    const r = journal.undoLast(CUR.path, buf);
    if (r.error) { await tell('Cannot undo', r.error, 'warning'); return describe(CUR.path); }
    const a = await ask({ type: 'question', message: 'Undo "' + r.entry.label + '"?', detail: 'The exe goes back to what it was before that change (' + new Date(r.entry.time).toLocaleString() + ').', buttons: ['Undo', 'Cancel'], defaultId: 0, cancelId: 1 });
    if (a.response !== 0) return describe(CUR.path);
    const tmp = CUR.path + '.pm-tmp';
    fs.writeFileSync(tmp, r.next); fs.renameSync(tmp, CUR.path);
    journal.dropLast(CUR.path, r.journal);
    return describe(CUR.path);
  } catch (e) { await tell('Nothing was written', friendly(e), 'warning'); return describe(CUR.path); }
});

ipcMain.handle('exe:restoreBackup', async () => {
  if (!CUR) return null;
  const bp = journal.backupPath(CUR.path);
  if (!fs.existsSync(bp)) { await tell('There is no backup', 'The backup is made when this tool changes the exe for the first time.', 'info'); return describe(CUR.path); }
  const a = await ask({ type: 'warning', message: 'Restore the backup?', detail: 'The exe goes back to what it was before this tool changed it the first time (' + path.basename(bp) + '). Every change made since, by this tool or another, is lost, and the history is cleared.', buttons: ['Restore', 'Cancel'], defaultId: 1, cancelId: 1 });
  if (a.response !== 0) return describe(CUR.path);
  try {
    fs.copyFileSync(bp, CUR.path);
    try { fs.unlinkSync(journal.journalPath(CUR.path)); } catch (e) { /* none */ }
    return describe(CUR.path);
  } catch (e) { await tell('Nothing was restored', friendly(e), 'warning'); return describe(CUR.path); }
});

// ---- patch files
let userPatchesWithOrig = false;
function loadUserPatches() {
  userPatchesWithOrig = !!ORIG;
  try {
    for (const f of fs.readdirSync(userPatchDir())) {
      if (!f.endsWith('.patch')) continue;
      try { cat.addEntry(pf.toEntry('user:' + f.replace(/\.patch$/, ''), f.replace(/\.patch$/, ''), fs.readFileSync(path.join(userPatchDir(), f), 'latin1'), ORIG && ORIG.buf)); } catch (e) { /* skip a bad file */ }
    }
  } catch (e) { /* no folder yet */ }
}
ipcMain.handle('patchfile:add', async () => {
  const r = await dialog.showOpenDialog(win, { title: T('Add a .patch file'), filters: [{ name: T('Patch files'), extensions: ['patch', 'txt'] }, { name: T('All files'), extensions: ['*'] }], properties: ['openFile', 'multiSelections'] });
  if (r.canceled) return false;
  let added = 0;
  for (const p of r.filePaths) {
    try {
      const text = fs.readFileSync(p, 'latin1');
      const name = path.basename(p).replace(/\.(patch|txt)$/i, '');
      cat.addEntry(pf.toEntry('user:' + name, name, text, ORIG && ORIG.buf));
      fs.mkdirSync(userPatchDir(), { recursive: true });
      fs.writeFileSync(path.join(userPatchDir(), name + '.patch'), text, 'latin1');
      added++;
    } catch (e) { await tell('Cannot add ' + path.basename(p), friendly(e), 'warning'); }
  }
  return added > 0;
});
ipcMain.handle('patchfile:remove', async (_e, id) => {
  const p = cat.byId.get(id);
  if (!p || !p.user) return false;
  const a = await ask({ type: 'question', message: 'Forget the patch file "' + p.name + '"?', detail: 'Only this tool\'s copy of the file is removed from the list. The exe is not changed.', buttons: ['Forget it', 'Cancel'], defaultId: 0, cancelId: 1 });
  if (a.response !== 0) return false;
  try { fs.unlinkSync(path.join(userPatchDir(), p.name + '.patch')); } catch (e) { /* gone */ }
  cat.removeEntry(id);
  return true;
});
ipcMain.handle('patch:export', async (_e, id) => {
  const p = cat.byId.get(id);
  if (!p) return false;
  const r = await dialog.showSaveDialog(win, { title: T('Save as a .patch file'), defaultPath: p.name + '.patch', filters: [{ name: T('Patch file'), extensions: ['patch'] }] });
  if (r.canceled || !r.filePath) return false;
  const edits = p.runs.map(x => ({ o: x.o, before: x.old, after: x.nw }));
  fs.writeFileSync(r.filePath, pf.toText(edits), 'latin1');
  return true;
});
ipcMain.handle('unknown:export', async (_e, offs) => {
  if (!CUR || !CUR.scan || !ORIG) return false;
  const ranges = offs ? CUR.scan.ranges.filter(r => offs.includes(r.off)) : CUR.scan.ranges;
  const r = await dialog.showSaveDialog(win, { title: T('Save the unknown changes as a .patch file'), defaultPath: 'unknown changes.patch', filters: [{ name: T('Patch file'), extensions: ['patch'] }] });
  if (r.canceled || !r.filePath) return false;
  const edits = ranges.map(x => ({ o: x.off, before: Uint8Array.from({ length: x.len }, (_, i) => (x.off + i < ORIG.buf.length ? ORIG.buf[x.off + i] : 0)), after: CUR.buf.subarray(x.off, x.off + x.len) }));
  fs.writeFileSync(r.filePath, pf.toText(edits), 'latin1');
  return true;
});
ipcMain.handle('report:save', async () => {
  if (!CUR) return false;
  if (!CUR.scan && ORIG) runScan();
  const text = report.build({ exePath: CUR.path, buf: CUR.buf, sha: sha256(CUR.buf), scan: CUR.scan, orig: ORIG, states: cat.stateAll(CUR.buf), journal: journal.history(CUR.path), version: app.getVersion() });
  const r = await dialog.showSaveDialog(win, { title: T('Save the report'), defaultPath: 'cm0102 exe report.txt', filters: [{ name: T('Text'), extensions: ['txt'] }] });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, text, 'utf8');
  return true;
});

app.whenReady().then(() => {
  loadUserPatches(); createWindow();
  // automatic UI test: CMPM_TEST_SCRIPT = a file of steps "js <code>", "wait <ms>", "shot <png>"
  if (process.env.CMPM_TEST_SCRIPT) {
    win.webContents.once('did-finish-load', async () => {
      const lines = fs.readFileSync(process.env.CMPM_TEST_SCRIPT, 'utf8').split(/\r?\n/).filter(Boolean);
      for (const l of lines) {
        const sp = l.indexOf(' '), cmd = sp < 0 ? l : l.slice(0, sp), arg = sp < 0 ? '' : l.slice(sp + 1);
        if (cmd === 'wait') await new Promise(r => setTimeout(r, Number(arg)));
        else if (cmd === 'js') { try { const v = await win.webContents.executeJavaScript(arg); if (v !== undefined) console.log('js:', JSON.stringify(v).slice(0, 400)); } catch (e) { console.log('js error', e.message); } }
        else if (cmd === 'shot') { const img = await win.webContents.capturePage(); fs.writeFileSync(arg, img.toPNG()); }
      }
      app.quit();
    });
  }
});
app.on('window-all-closed', () => app.quit());
