'use strict';
// Builds data/funcmap.json.gz from the cm0102-function-map repository (Source Codes/cm0102-function-map):
// every function and global variable of cm0102.exe 3.9.68 with its name and one sentence.
// usage: node tools/build-funcmap.js <cm0102-function-map folder>
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const dir = process.argv[2];
const rows = (f) => fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map(l => l.split('\t'));
const fns = rows('map/functions.tsv').map(([a, size, doc, name, conv, purpose, conf]) => [parseInt(a, 16), parseInt(size, 10), doc, name, purpose, conf]);
const globals = rows('data-map/data.tsv').map(([a, size, doc, type, name, desc, conf]) => [parseInt(a, 16), parseInt(size, 10), doc, type, name, desc, conf]);
fns.sort((a, b) => a[0] - b[0]); globals.sort((a, b) => a[0] - b[0]);
fs.writeFileSync(path.join(__dirname, '..', 'data', 'funcmap.json.gz'), zlib.gzipSync(JSON.stringify({ fns, globals })));
console.log(fns.length, 'functions', globals.length, 'globals');
