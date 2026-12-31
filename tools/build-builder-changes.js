'use strict';
// data/builder-changes.json: the changes of the exe that CM Database Builder and CM Database Tool write, for the
// scan (src/core/builder.js). Taken from the shared library and from the Builder, never typed by hand:
//   node tools/build-builder-changes.js <cm0102-core folder> <CM Database Builder folder>
const fs = require('fs'), path = require('path');
const [, , core, app] = process.argv;
if (!core || !app) { console.error('usage: node tools/build-builder-changes.js <cm0102-core folder> <CM Database Builder folder>'); process.exit(1); }
const from = (dir, f) => require(path.resolve(dir, f));
const version = from(core, 'package.json').version;
const sizes = from(core, 'src/db/sizesdata.json'), swap = from(core, 'src/db/swapdata.json'), comps = from(core, 'src/db/compsdata.json');
const { ONOFF } = from(core, 'dist/src/db/onoff.js'), { germanCupFilling } = from(core, 'dist/src/db/comps.js');
const sy = from(core, 'src/exe/core/startyear.js');
const runs = (l) => l.map(b => [b.at, b.old, b.new]);

// how many clubs of the lower divisions the German Cup can take: each number of clubs of the cup, with and without the other league sizes
const filling = new Map();
comps.cups.GerCup.shapes.forEach((_s, shape) => { for (const sized of [[], ['Germany']]) {
  const p = germanCupFilling(new Map([['GerCup', { shape }]]), sized);
  if (p) filling.set(p.bytes[0].new, runs(p.bytes));
} });

// the Time Machine of the Builder: a file for each season
const dir = path.resolve(app, 'src/core/seasons');
const seasons = fs.readdirSync(dir).filter(f => /^\d{4}\.json$/.test(f)).sort().map(f => {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const places = Object.keys(s.patches).filter(k => k.endsWith(':places')), points = Object.keys(s.patches).filter(k => !k.includes(':') && k !== 'world');
  // leagues: divisions with sizes that League Sizes does not have (sizes), and the leagues that take another nation's place or that only this season has (era)
  // france: places where the Builder writes another number than Start Year, or where Start Year writes nothing (the French rules of 2001 that a season does not use)
  const year = Number(f.slice(0, 4)), own = new Map(); { const b = new Uint8Array(0x8dc000); sy.writeYear(b, year, own); sy.writeOldYears(b, year, own); }
  const france = s.startYear.filter(x => x.new.length === 2 && own.get(x.at) !== parseInt(x.new, 16));
  const extra = (s.extraSizes || []).flatMap(x => x.bytes), leagues = { ...(extra.length && { 'league sizes': runs(extra) }), ...(s.era && { 'leagues of the time': runs(s.era.bytes) }), ...(france.length && { 'French rules of 2001 left out': runs(france) }) };
  return { year, leagues, world: runs(s.patches.world), points: Object.fromEntries(points.map(k => [k, runs(s.patches[k])])), places: Object.fromEntries(places.map(k => [k.slice(0, -7), runs(s.patches[k])])) };
});

// points for a win: for each league its code, [with three points, with two points] for each number of clubs that the tools give it
const points = Object.values(from(app, 'src/core/pointsdata.json')).map(l => ({ name: l.comp, at: l.at, code: l.code }));

const out = {
  core: version, builder: from(app, 'package.json').version.replace(/\.0$/, ''),
  // league sizes: place -> [offset, old, new]
  sizes: Object.fromEntries(Object.entries(sizes).map(([k, p]) => [k, { season: p.season || '1980-81', runs: runs(p.bytes) }])),
  // nation swap: the value of each nation in the exe; the places that ask for the nation of a league; its first division and cup
  nations: swap.nationKeys,
  places: Object.fromEntries(Object.entries(swap.slots).map(([k, s]) => [k, { sites: s.sites, top: s.top, cup: s.cup }])),
  continental: swap.continental,
  // competitions that can be switched off (file offset of a 0x74 that becomes 0xeb)
  switches: ONOFF.map(([va]) => va - 0x400000),
  // promotion and relegation: place -> the sets of numbers it can have
  promotion: Object.fromEntries(Object.entries(comps.places).map(([k, p]) => [k, p.options.map(o => ({ name: o.name, runs: runs(o.bytes) }))])),
  // cups: the function that makes the rounds, with its table; what the user chose is in the table (rounds: how many rows it has)
  cups: Object.values(comps.cups).map(c => ({ name: c.name, shapes: c.shapes.map(s => ({ at: s.at, code: s.new, table: s.table, rounds: s.rounds.length, extra: runs(s.extra) })) })),
  filling: [...filling.values()],
  seasons,
  // what the Builder up to 4.4 wrote in another way for the four seasons that it had (taken from its data, tools/older-seasons.json)
  older: require('./older-seasons.json'),
  points,
};
fs.writeFileSync(path.join(__dirname, '..', 'data', 'builder-changes.json'), JSON.stringify(out));
console.log('cm0102-core ' + version + ', CM Database Builder ' + out.builder + ': ' + Object.keys(out.sizes).length + ' league sizes, ' + Object.keys(out.places).length + ' places, ' + out.switches.length + ' switches, '
  + Object.keys(out.promotion).length + ' nations with promotion, ' + out.cups.length + ' cups, ' + out.seasons.length + ' season(s), ' + out.points.length + ' leagues with points for a win');
