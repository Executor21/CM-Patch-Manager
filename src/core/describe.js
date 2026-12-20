'use strict';
// What an unknown change likely does: the function it sits in (cm0102 function map), the code before and
// after (x86 disassembly), the texts it touches, and where it jumps. A guess made from the code, not a proof.
const cs = require('capstone-wasm');
const exe = require('./exe');
const fm = require('./funcmap');

let capstone = null;
async function init() {
  if (!capstone) { await cs.loadCapstone(); capstone = new cs.Capstone(cs.Const.CS_ARCH_X86, cs.Const.CS_MODE_32); }
  return capstone;
}
const hx = (n) => '0x' + Number(n).toString(16);
const bytesHex = (b) => Array.from(b, x => x.toString(16).padStart(2, '0')).join(' ');
const MAX_LINES = 40;

// a name for the address in an instruction: the function a jump or call goes to, or the global it reads
function annotate(mn, text) {
  const m = /0x([0-9a-f]{6,8})/.exec(text);
  if (!m) return '';
  const v = parseInt(m[1], 16);
  if (v < 0x400000 || v > 0x1000000) return '';
  if (/^(jmp|call|j[a-z]+)$/.test(mn)) { const f = fm.functionAt(v); return f ? f.name : (v >= 0xde7000 ? 'added section' : ''); }
  const g = fm.globalAt(v);
  return g ? g.name : '';
}

// instructions of `buf` around [off, off+len): start at the function start (when there is one) so the
// instructions line up like the game's own code
function disasmWindow(buf, secs, va, fnStart, off, len, otherBuf) {
  const startVa = fnStart && fnStart <= va ? fnStart : va;
  const startF = exe.fileOfVa(secs, startVa);
  if (startF < 0) return [];
  const endVa = va + len + 24;
  const from = Math.max(0, startF), to = Math.min(buf.length, startF + (endVa - startVa) + 16);
  let ins;
  try { ins = capstone.disasm(buf.subarray(from, to), { address: startVa }); } catch (e) { return []; }
  const lo = va - 12, hi = va + len + 12;
  const out = [];
  for (const i of ins) {
    const a = Number(i.address);
    if (a + i.size <= lo) continue;
    if (a >= hi) break;
    const f = startF + (a - startVa);
    let changed = false;
    for (let k = 0; k < i.size; k++) if (otherBuf && (f + k < otherBuf.length ? otherBuf[f + k] : 0) !== buf[f + k]) { changed = true; break; }
    if (a >= va + len && Array.from(i.bytes).every(x => x === 0)) break;   // empty space after the code
    const text = (i.mnemonic + ' ' + i.opStr).trim();
    out.push({ addr: a, bytes: bytesHex(i.bytes), text, changed, note: annotate(i.mnemonic, text) });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

function operandTexts(lines, buf, secs) {
  const seen = new Map();
  for (const l of lines) {
    for (const m of l.text.matchAll(/0x([0-9a-f]{5,8})/g)) {
      const v = parseInt(m[1], 16);
      if (v < 0x400000 || v > 0x1000000) continue;
      const f = exe.fileOfVa(secs, v);
      if (f < 0) continue;
      const g = fm.globalAt(v);
      const t = exe.textAt(buf, f);
      if (g && !seen.has(v)) seen.set(v, { va: v, name: g.name, what: g.desc, text: t });
      else if (t && !seen.has(v)) seen.set(v, { va: v, text: t });
    }
  }
  return [...seen.values()].slice(0, 12);
}

function strings(buf, from, to) {
  const out = [];
  let s = '', start = 0;
  for (let i = from; i < Math.min(to, buf.length); i++) {
    const c = buf[i];
    if (c >= 0x20 && c <= 0x7e) { if (!s) start = i; s += String.fromCharCode(c); }
    else { if (s.length >= 3) out.push({ off: start, text: s.slice(0, 80) }); s = ''; }
  }
  if (s.length >= 3) out.push({ off: start, text: s.slice(0, 80) });
  return out.slice(0, 20);
}

// buf: the exe, orig: original. Returns a plain object for the window.
async function describeRange(buf, orig, off, len) {
  await init();
  const secsNow = exe.sections(buf), secsOrig = exe.sections(orig);
  const sec = exe.sectionOfFile(secsNow, off);
  const va = sec && sec.va !== undefined ? sec.va + (off - sec.raw) : null;
  const fn = va ? fm.functionAt(va) : null;
  const glob = va && !fn ? fm.globalAt(va) : null;
  const res = { off, len, va, section: sec ? sec.name : '?', fn: fn && { name: fn.name, addr: fn.addr, size: fn.size, file: fn.file, purpose: fn.purpose, conf: fn.conf },
    global: glob && { name: glob.name, addr: glob.addr, size: glob.size, what: glob.desc }, before: [], after: [], texts: { before: [], after: [] }, notes: [], kind: 'data' };
  const bBytes = Uint8Array.from({ length: len }, (_, i) => off + i < orig.length ? orig[off + i] : 0);
  const aBytes = buf.subarray(off, off + len);
  res.bytesBefore = bytesHex(bBytes.subarray(0, 48)) + (len > 48 ? ' ...' : '');
  res.bytesAfter = bytesHex(aBytes.subarray(0, 48)) + (len > 48 ? ' ...' : '');
  const isCode = sec && (sec.name === '.text' || sec.name === '.nick' || (fn && true));
  if (isCode && va) {
    res.kind = sec.name === '.nick' ? 'added' : 'code';
    const fnStart = fn ? fn.addr : null;
    res.before = disasmWindow(orig, secsOrig, va, fnStart, off, len, buf);
    res.after = disasmWindow(buf, secsNow, va, fnStart, off, len, orig);
    res.texts.before = operandTexts(res.before, orig, secsOrig);
    res.texts.after = operandTexts(res.after, buf, secsNow);
    // where does it jump?
    const ju = res.after.find(l => l.changed && /^(jmp|call|j[a-z]+) 0x[0-9a-f]+$/.test(l.text));
    if (ju) {
      const t = parseInt(ju.text.split(' ')[1], 16);
      if (t >= 0xde7000) res.notes.push('Jumps from ' + hx(ju.addr) + ' to ' + hx(t) + ', in the part that a patch added to the exe: this looks like the hook of a patch whose code is there.');
      else { const tf = fm.functionAt(t); if (tf) res.notes.push('Jumps to ' + tf.name + ' (' + tf.file + '): ' + tf.purpose); }
    }
    if (sec.name === '.nick') res.notes.push('This code is in the added section: no original function exists here. It was put there by a patch, or by the maker of a database.');
  } else {
    res.texts.before = strings(orig, off - 8, off + len + 8).map(t => ({ text: t.text }));
    res.texts.after = strings(buf, off - 8, off + len + 8).map(t => ({ text: t.text }));
  }
  // one honest sentence
  const parts = [];
  if (fn) parts.push('Inside ' + fn.name + ' (' + fn.file + (fn.conf && fn.conf !== 'high' ? ', name ' + fn.conf + ' confidence' : '') + '): ' + fn.purpose);
  else if (glob) parts.push('Data of ' + glob.name + ': ' + glob.desc);
  else if (res.section === '.nick') parts.push('In the added section, where patches keep their own code and variables.');
  else if (res.section === '.data' || res.section === '.rdata') parts.push('In the ' + res.section + ' section (texts and numbers); no variable of the function map is here.');
  else parts.push('In ' + res.section + '.');
  const tx = res.texts.after.filter(t => t.text).slice(0, 3).map(t => '"' + t.text + '"');
  if (tx.length) parts.push('Texts: ' + tx.join(', ') + '.');
  parts.push('Only an estimate from the code, read the code before you rely on it.');
  res.summary = parts.join(' ');
  return res;
}
module.exports = { describeRange, init };
