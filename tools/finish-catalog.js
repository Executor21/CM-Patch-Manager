'use strict';
// Last step of the catalog build: adds the Rust v2.0 patches, sets every patch's description and writes every
// name in Title Case. usage: node tools/finish-catalog.js <original cm0102.exe>   (run by build-catalog.js too)
const fs = require('fs');
const path = require('path');
const { titleCase, TEXTS, RUST } = require('./catalog-texts');
function finish(catalog, orig) {
  for (const r of RUST) {
    const edits = r.edits.map(([o, ov, nv]) => {
      const n = ov.length / 2, real = Buffer.from(orig.subarray(o, o + n)).toString('hex');
      if (real !== ov) throw new Error(r.id + ': original bytes at 0x' + o.toString(16) + ' are ' + real + ', expected ' + ov);
      return [o, ov, nv];
    });
    const i = catalog.findIndex(c => c.id === r.id);
    const e = { id: r.id, name: r.name, source: r.source || 'Rust CM0102 v2.0 bug list', desc: r.desc, group: r.group || 'Bug fixes', edits, needsExpanded: false, requires: [],
      note: r.note || 'Made from the Rust CM0102 v2.0 bug list (the place and the cause of the bug); the bytes were worked out from the original code. Not tested in game.' };
    if (i >= 0) catalog[i] = e; else catalog.push(e);
  }
  for (const c of catalog) {
    if (TEXTS[c.id] === undefined) throw new Error('no description for ' + c.id);
    c.desc = TEXTS[c.id];
    c.name = titleCase(c.name);
    c.group = titleCase(c.group || 'Other');
    c.source = titleCase(c.source).replace(/Davdav/g, 'DavDav').replace(/Maxevans60/g, 'maxevans60');
  }
  return catalog;
}
module.exports = { finish };
if (require.main === module) {
  const orig = fs.readFileSync(process.argv[2]);
  const f = path.join(__dirname, '..', 'data', 'catalog.json');
  const cat = finish(JSON.parse(fs.readFileSync(f, 'utf8')), orig);
  fs.writeFileSync(f, JSON.stringify(cat));
  console.log(cat.length, 'patches');
}
