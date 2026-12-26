'use strict';
// data/builder-changes.json: the changes of the exe that CM Database Builder and CM Database Tool write, for the
// scan (src/core/builder.js). Taken from the shared library, never typed by hand:
//   node tools/build-builder-changes.js <cm0102-core folder>
const fs = require('fs'), path = require('path');
const core = process.argv[2];
if (!core) { console.error('usage: node tools/build-builder-changes.js <cm0102-core folder>'); process.exit(1); }
const version = require(path.resolve(core, 'package.json')).version;
const sizes = require(path.resolve(core, 'src/db/sizesdata.json')), swap = require(path.resolve(core, 'src/db/swapdata.json'));
const { ONOFF } = require(path.resolve(core, 'dist/src/db/onoff.js'));
const out = {
  core: version,
  // league sizes: place -> [offset, old, new]
  sizes: Object.fromEntries(Object.entries(sizes).map(([k, p]) => [k, p.bytes.map(b => [b.at, b.old, b.new])])),
  // nation swap: the value of each nation in the exe; the places that ask for the nation of a league; its first division and cup
  nations: swap.nationKeys,
  places: Object.fromEntries(Object.entries(swap.slots).map(([k, s]) => [k, { sites: s.sites, top: s.top, cup: s.cup }])),
  continental: swap.continental,
  // competitions that can be switched off (file offset of a 0x74 that becomes 0xeb)
  switches: ONOFF.map(([va]) => va - 0x400000),
};
fs.writeFileSync(path.join(__dirname, '..', 'data', 'builder-changes.json'), JSON.stringify(out));
console.log('cm0102-core ' + version + ': ' + Object.keys(out.sizes).length + ' league sizes, ' + Object.keys(out.places).length + ' places, ' + out.switches.length + ' switches');
