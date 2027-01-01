// Made by npm run builder from cm0102-core (src/db/sizes.ts). Do not edit it here.
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../CM0102-Tools-Core/src/db/sizes.ts
var sizes_exports = {};
__export(sizes_exports, {
  SEASON_FIRST: () => SEASON_FIRST,
  SEASON_LAST: () => SEASON_LAST,
  changedSizes: () => changedSizes,
  freeProblem: () => freeProblem,
  freeSizeBytes: () => freeSizeBytes,
  freeSizesIn: () => freeSizesIn,
  isFreeSizePatch: () => isFreeSizePatch,
  isSizePatch: () => isSizePatch,
  previewSizes: () => previewSizes,
  seasonSizes: () => seasonSizes,
  sizeChoices: () => sizeChoices,
  sizedPlaces: () => sizedPlaces,
  sizesNow: () => sizesNow,
  writeSizes: () => writeSizes
});
module.exports = __toCommonJS(sizes_exports);

// ../CM0102-Tools-Core/src/db/binary.ts
var fsx = __toESM(require("fs"));

// ../CM0102-Tools-Core/src/db/progress.ts
var sink = null;
var last = 0;
var traceSink = null;
function trace(msg) {
  if (traceSink) try {
    traceSink(msg);
  } catch {
  }
}
function progress(stage, done, total, force = false) {
  if (!sink) return;
  const now = Date.now();
  if (!force && now - last < 120) return;
  last = now;
  sink({ stage, done, total });
}

// ../CM0102-Tools-Core/src/db/binary.ts
var CMError = class extends Error {
  constructor(msg) {
    super(msg);
    this.name = "CMError";
  }
};
var SPECIAL = { "\xDF": "ss", "\xE6": "ae", "\u0153": "oe", "\xF8": "o", "\u0111": "d", "\xF0": "d", "\xFE": "th", "\u0142": "l", "\u0131": "i" };
function norm(s) {
  const f = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ßæœøđðþłı]/g, (c) => SPECIAL[c]);
  return f.split(/\s+/).filter(Boolean).join(" ");
}
function replaceFile(tmp, target) {
  let last2 = null;
  for (let i = 0; i < 8; i++) {
    try {
      fsx.renameSync(tmp, target);
      return;
    } catch (e) {
      last2 = e;
      if (!["EPERM", "EBUSY", "EACCES"].includes(e.code)) throw e;
      trace(`replace ${target}: ${e.code}, try ${i + 2}`);
      try {
        fsx.chmodSync(target, 438);
      } catch {
      }
      const t = Date.now();
      while (Date.now() - t < 150 * (i + 1)) {
      }
    }
  }
  try {
    fsx.copyFileSync(tmp, target);
    try {
      fsx.unlinkSync(tmp);
    } catch {
    }
    return;
  } catch (e) {
    try {
      fsx.unlinkSync(tmp);
    } catch {
    }
    throw new CMError(`Cannot write ${target} (${e.code || (last2 == null ? void 0 : last2.code)}). The file is locked or protected: close the CM 01/02 Editor/game and any program using this folder, check that the file is not read-only and that Windows "Controlled folder access"/antivirus is not blocking the program (the Desktop is a protected folder - try a copy of the database in another folder, e.g. C:\\CM).`);
  }
}

// ../CM0102-Tools-Core/src/db/database.ts
var fs = __toESM(require("fs"));
var path = __toESM(require("path"));

// ../CM0102-Tools-Core/src/errors.ts
var CMError2 = class extends Error {
  constructor(message, code = "cm") {
    super(message);
    this.code = code;
    this.name = "CMError";
  }
};

// ../CM0102-Tools-Core/src/text.ts
var W1252_HIGH = [
  8364,
  129,
  8218,
  402,
  8222,
  8230,
  8224,
  8225,
  710,
  8240,
  352,
  8249,
  338,
  141,
  381,
  143,
  144,
  8216,
  8217,
  8220,
  8221,
  8226,
  8211,
  8212,
  732,
  8482,
  353,
  8250,
  339,
  157,
  382,
  376
];
function tables(map) {
  const dec = [];
  for (let b = 0; b < 256; b++) dec.push(String.fromCharCode(b));
  for (const [b, cp] of map) dec[b] = String.fromCodePoint(cp);
  const enc = /* @__PURE__ */ new Map();
  dec.forEach((ch, b) => enc.set(ch.codePointAt(0), b));
  return { dec, enc };
}
var TABLES = {
  "windows-1252": tables(W1252_HIGH.map((cp, i) => [128 + i, cp]))
};
function decodeText(bytes, offset = 0, size = bytes.length - offset, encoding = "windows-1252") {
  const dec = TABLES[encoding].dec;
  let s = "";
  const end = Math.min(offset + size, bytes.length);
  for (let i = offset; i < end; i++) {
    const b = bytes[i];
    if (b === 0) break;
    s += dec[b];
  }
  return s;
}
function canEncodeText(s, encoding = "windows-1252") {
  const enc = TABLES[encoding].enc;
  for (const ch of s) if (!enc.has(ch.codePointAt(0))) return false;
  return true;
}
function encodeTextBytes(s, encoding = "windows-1252") {
  const enc = TABLES[encoding].enc;
  const out = [];
  for (const ch of s) {
    const b = enc.get(ch.codePointAt(0));
    if (b === void 0) throw new CMError2(`"${s}" holds a character the game cannot show ("${ch}")`, "text_char");
    if (b === 0) throw new CMError2(`"${s}" holds a 0 character`, "text_char");
    out.push(b);
  }
  return Uint8Array.from(out);
}

// ../CM0102-Tools-Core/src/db/text.ts
function decodeText2(buf, off, n) {
  return decodeText(buf, off, Math.min(n, buf.length - off));
}
function encodeText(s, n) {
  const out = Buffer.alloc(n);
  const chars = Array.from(s);
  if (chars.length >= n) throw new CMError(`text too long (max ${n - 1} characters): "${s}"`);
  let k = 0;
  for (const ch of chars) {
    if (!canEncodeText(ch)) throw new CMError(`text "${s}" contains characters the game cannot display ("${ch}")`);
    out[k++] = ch === "\0" ? 0 : encodeTextBytes(ch)[0];
  }
  return out;
}

// ../CM0102-Tools-Core/src/db/schema.ts
var KNOWN_SIZES = {
  "club.dat": 581,
  "nat_club.dat": 581,
  "nation.dat": 290,
  "continent.dat": 198,
  "officials.dat": 43,
  "stadium.dat": 78,
  "staff_comp.dat": 101,
  "city.dat": 56,
  "club_comp.dat": 107,
  "nation_comp.dat": 107,
  "first_names.dat": 60,
  "second_names.dat": 60,
  "common_names.dat": 60,
  "staff_history.dat": 17,
  "staff_comp_history.dat": 58,
  "club_comp_history.dat": 26,
  "nation_comp_history.dat": 26
};
var NAME_SIZE = 60;
var CLUB_SIZE = 581;
var NATION_SIZE = 290;
var COMP_SIZE = 107;
var NP_SIZE = 68;
var PL_SIZE = 70;
var PREF_SIZE = 52;
var USED_FILES = /* @__PURE__ */ new Set([
  "club.dat",
  "nat_club.dat",
  "nation.dat",
  "first_names.dat",
  "second_names.dat",
  "common_names.dat",
  "club_comp.dat"
]);
var T_STAFF = 6;
var T_NONPLAYER = 9;
var T_PLAYER = 10;
var T_PREFS = 22;
var T_NAME = { first: 13, second: 14, common: 15 };
var NAME_FILE = { first: "first_names.dat", second: "second_names.dat", common: "common_names.dat" };
var S_FIRST = 4;
var S_SECOND = 8;
var S_COMMON = 12;
var S_NATION1 = 26;
var S_CAPS = 34;
var S_GOALS = 35;
var S_NATION_CONTRACTED = 36;
var S_JOB_NATION = 40;
var S_CLUB = 57;
var S_JOB_CLUB = 61;
var S_WAGE = 78;
var S_VALUE = 82;
var S_HIDDEN = 86;
var LAYOUTS = {
  v1: { size: 157, pl_ptr: 145, np_ptr: 153, pf_ptr: null },
  v2: { size: 110, pl_ptr: 97, pf_ptr: 101, np_ptr: 105 }
};
var HIDDEN = [
  "adaptability",
  "ambition",
  "determination",
  "loyalty",
  "pressure",
  "professionalism",
  "sportsmanship",
  "temperament"
];
var P_SQUADNO = 4;
var P_CA = 5;
var P_PA = 7;
var P_HOME = 9;
var P_CUR = 11;
var P_WORLD = 13;
var POSITIONS = [
  ["gk", 15],
  ["sw", 16],
  ["d", 17],
  ["dm", 18],
  ["m", 19],
  ["am", 20],
  ["st", 21],
  ["wb", 22],
  ["right", 23],
  ["left", 24],
  ["centre", 25],
  ["fr", 26]
];
var ATTR_NAMES = [
  "acceleration",
  "aggression",
  "agility",
  "anticipation",
  "balance",
  "bravery",
  "consistency",
  "corners",
  "crossing",
  "decisions",
  "dirtiness",
  "dribbling",
  "finishing",
  "flair",
  "freekicks",
  "handling",
  "heading",
  "importantmatches",
  "injuryproneness",
  "jumping",
  "leadership",
  "leftfoot",
  "longshots",
  "marking",
  "movement",
  "naturalfitness",
  "oneonones",
  "pace",
  "passing",
  "penalties",
  "positioning",
  "reflexes",
  "rightfoot",
  "stamina",
  "strength",
  "tackling",
  "teamwork",
  "technique",
  "throwins",
  "versatility",
  "vision",
  "workrate"
];
var ATTRS = ATTR_NAMES.map((n, i) => [n, 27 + i]);
var NP_CA = 4;
var NP_PA = 6;
var NP_HOME = 8;
var NP_CUR = 10;
var NP_WORLD = 12;
var NP_ATTR0 = 14;
var NP_PREF0 = 35;
var NP_FORMATION = 67;
var PREF_CLUBS = 4;
var V1_PREF_CLUBS = 97;
var NP_ATTR_NAMES = [
  "attacking",
  "business",
  "coaching",
  "coaching_gks",
  "coaching_technique",
  "directness",
  "discipline",
  "free_roles",
  "interference",
  "judgement",
  "judging_potential",
  "man_handling",
  "marking_np",
  "motivating",
  "offside",
  "patience",
  "physiotherapy",
  "pressing",
  "resources",
  "tactics",
  "youngsters"
];
var NP_PREF_NAMES = ["pref_gk", "pref_sw", "pref_d", "pref_dm", "pref_m", "pref_am", "pref_st", "pref_wb"];
var C_NAME = 4;
var C_SHORT = 56;
var C_NATION = 83;
var C_DIV = 87;
var C_LASTPOS = 95;
var C_PROSTATUS = 100;
var C_CASH = 101;
var C_ATT = 115;
var C_MINATT = 119;
var C_MAXATT = 123;
var C_TRAINING = 127;
var C_REP = 128;
var C_PLC = 130;
var ROSTER0 = 191;
var ROSTER_N = 71;
var R_CHAIR = 0;
var R_DIR = 1;
var R_MAN = 4;
var R_ASS = 5;
var R_SQUAD = 6;
var R_COACH = 56;
var R_SCOUT = 61;
var R_PHYSIO = 68;
var SQUAD_SIZE = 50;
var N_NAME = 4;
var N_CLUBS = 134;
var N_STAFF = 136;
var F = (name, scope, kind, off, lo, hi) => ({ name, scope, kind, off, lo, hi });
var STAFF_FIELDS = [
  F("value", "s", "i", S_VALUE, 0, 2 ** 31 - 1),
  F("wage", "s", "i", S_WAGE, 0, 2 ** 31 - 1),
  F("caps", "s", "B", S_CAPS, 0, 255),
  F("goals", "s", "B", S_GOALS, 0, 255),
  ...HIDDEN.map((n, i) => F(n, "s", "B", S_HIDDEN + i, 0, 20))
];
var PLAYER_FIELDS = [
  F("squad_number", "p", "b", P_SQUADNO, 0, 99),
  F("ca", "p", "h", P_CA, 0, 200),
  F("pa", "p", "h", P_PA, -2, 200),
  F("home_rep", "p", "h", P_HOME, -1, 200),
  F("current_rep", "p", "h", P_CUR, -1, 200),
  F("world_rep", "p", "h", P_WORLD, -1, 200),
  ...POSITIONS.map(([n, o]) => F(n, "p", "B", o, 0, 20)),
  ...ATTRS.map(([n, o]) => F(n, "p", "B", o, 0, 20))
];
var NONPLAYER_FIELDS = [
  F("ca", "n", "h", NP_CA, -1, 200),
  F("pa", "n", "h", NP_PA, -2, 200),
  F("home_rep", "n", "h", NP_HOME, 0, 200),
  F("current_rep", "n", "h", NP_CUR, -1, 200),
  F("world_rep", "n", "h", NP_WORLD, -1, 200),
  ...NP_ATTR_NAMES.map((n, i) => F(n, "n", "B", NP_ATTR0 + i, 0, 20)),
  ...NP_PREF_NAMES.map((n, i) => F(n, "n", "i", NP_PREF0 + 4 * i, -2e9, 2e9)),
  F("formation_preferred", "n", "b", NP_FORMATION, -1, 127)
];
var CLUB_FIELDS = [
  F("last_position", "c", "b", C_LASTPOS, 0, 50),
  F("professional_status", "c", "b", C_PROSTATUS, 0, 3),
  F("cash", "c", "i", C_CASH, -99999999, 149999999),
  F("attendance", "c", "i", C_ATT, 0, 999999999),
  F("min_attendance", "c", "i", C_MINATT, 0, 999999999),
  F("max_attendance", "c", "i", C_MAXATT, 0, 999999999),
  F("training", "c", "b", C_TRAINING, 0, 20),
  F("plc", "c", "b", C_PLC, -1, 0)
];
var STAFF_BASE_COLS = [
  "staff_id",
  "first_name",
  "second_name",
  "common_name",
  "dob",
  "year_of_birth",
  "nation1",
  "nation1_id",
  "nation2",
  "nation2_id",
  "club",
  "club_id",
  "club_job",
  "club_job_name",
  "contract_start",
  "contract_end",
  ...STAFF_FIELDS.map((f) => f.name)
];
var PLAYER_COLS = [...STAFF_BASE_COLS, ...PLAYER_FIELDS.map((f) => f.name)];
var NONPLAYER_COLS = [...STAFF_BASE_COLS, ...NONPLAYER_FIELDS.map((f) => f.name)];
var ALL_STAFF_COLS = [...STAFF_BASE_COLS, "is_player", "is_nonplayer"];
var CLUB_COLS = [
  "club_id",
  "long_name",
  "short_name",
  "nation",
  "nation_id",
  "division",
  "division_id",
  "last_division",
  "last_division_id",
  "reserve_division",
  "reserve_division_id",
  "reputation",
  ...CLUB_FIELDS.map((f) => f.name)
];

// ../CM0102-Tools-Core/src/db/database.ts
var HDR = 8;
var ENT = 67;
var _Database = class _Database {
  constructor(dir) {
    this.tables = [];
    this.byTid = /* @__PURE__ */ new Map();
    this.problems = [];
    this.badFiles = /* @__PURE__ */ new Set();
    /** table 8 of staff.dat (CM 98/99: 20 rows of 8 bytes, all empty), between the people and the non-players. Kept apart, so that the places in sbuf are the same for every game */
    this.mid = Buffer.alloc(0);
    this.nStaff = 0;
    this.nNp = 0;
    this.nPl = 0;
    this.nPf = 0;
    this.nationId = /* @__PURE__ */ new Map();
    this.clubId = /* @__PURE__ */ new Map();
    this.compId = /* @__PURE__ */ new Map();
    this.dirty = /* @__PURE__ */ new Set();
    /** other whole files to write on save() (same backup / journal / atomic replace), e.g. staff_history.dat from the editor */
    this.extra = /* @__PURE__ */ new Map();
    this._members = null;
    this.clubsBy = null;
    // -- name tables ---------------------------------------------------------------------
    this.nameMap = {};
    this.nameBack = {};
    // The game (0x539750) keeps ONE run of rows for each nation, the last one, and gives the names of that run to the nation's new players;
    // with 10 or fewer first names or 100 or fewer second names there it takes names of other nations. So a new row at the end of the table
    // must not carry a nation that has its names elsewhere: it gets nation -1, which the game skips (the SI database has such rows too).
    // Fault found by maxevans60 (CM 01/02 Bosman Edition, F248).
    this.nameNations = {};
    this.dir = dir;
    const ip = path.join(dir, "index.dat");
    if (!fs.existsSync(ip)) throw new CMError(`index.dat not found in ${dir}`);
    trace(`open database ${dir}`);
    this.index = fs.readFileSync(ip);
    trace("read index.dat");
    if (this.index.length < HDR) throw new CMError("index.dat has an unexpected size");
    const nEnt = Math.floor((this.index.length - HDR) / ENT);
    if (this.index.subarray(HDR + nEnt * ENT).some((b) => b !== 0)) throw new CMError("index.dat has an unexpected size");
    for (let i = 0; i < nEnt; i++) {
      const e = HDR + i * ENT;
      const t = {
        pos: i,
        name: decodeText2(this.index, e, 51),
        tid: this.index.readInt32LE(e + 51),
        count: this.index.readInt32LE(e + 55),
        offset: this.index.readInt32LE(e + 59),
        version: this.index.readInt32LE(e + 63)
      };
      this.tables.push(t);
    }
    for (const t of this.tables) if (!this.byTid.has(t.tid)) this.byTid.set(t.tid, t);
    this.problems = this.validate();
    trace(`sizes checked${this.problems.length ? ": " + this.problems.join("; ") : ""}`);
    this.badFiles = new Set(this.problems.map((p) => p.split(":")[0]));
    this.loadStaff();
    trace("read staff.dat");
    this.nbuf = this.need("nation.dat");
    this.cbuf = this.need("club.dat");
    this.ncbuf = this.need("nat_club.dat");
    const clubTable = this.tables.find((t) => t.name === "club.dat");
    const clubRows = this.cbuf.length / CLUB_SIZE;
    this.nDom = clubTable && clubTable.count > 0 && clubTable.count <= clubRows ? clubTable.count : clubRows;
    this.nNat = this.ncbuf.length / CLUB_SIZE;
    this.names = { first: this.need("first_names.dat"), second: this.need("second_names.dat"), common: this.need("common_names.dat") };
    this.nameList = { first: this.readNames("first"), second: this.readNames("second"), common: this.readNames("common") };
    this.nations = [];
    for (let i = 0; i < this.nbuf.length / NATION_SIZE; i++) this.nations.push(decodeText2(this.nbuf, i * NATION_SIZE + N_NAME, 51));
    this.nations.forEach((n, i) => {
      if (!this.nationId.has(norm(n))) this.nationId.set(norm(n), i);
    });
    this.clubNames = [];
    this.clubShort = [];
    for (let i = 0; i < this.nDom; i++) {
      this.clubNames.push(decodeText2(this.cbuf, i * CLUB_SIZE + C_NAME, 51));
      this.clubShort.push(decodeText2(this.cbuf, i * CLUB_SIZE + C_SHORT, 26));
    }
    this.clubNames.forEach((n, i) => {
      if (!this.clubId.has(norm(n))) this.clubId.set(norm(n), i);
    });
    this.clubShort.forEach((n, i) => {
      if (!this.clubId.has(norm(n))) this.clubId.set(norm(n), i);
    });
    const cc = this.readFile("club_comp.dat");
    this.comps = [];
    for (let i = 0; i < Math.floor(cc.length / COMP_SIZE); i++) this.comps.push(decodeText2(cc, i * COMP_SIZE + 4, 51));
    this.comps.forEach((n, i) => {
      if (!this.compId.has(norm(n))) this.compId.set(norm(n), i);
    });
    trace("database open");
  }
  // -- files ------------------------------------------------------------------
  p(n) {
    return path.join(this.dir, n);
  }
  readFile(n) {
    const p = this.p(n);
    if (!fs.existsSync(p)) throw new CMError(`missing file ${n}`);
    const t0 = Date.now(), b = fs.readFileSync(p);
    trace(`read ${n} (${b.length} bytes) in ${Date.now() - t0} ms`);
    return b;
  }
  need(n) {
    if (this.badFiles.has(n)) throw new CMError(`${n} is damaged: ${this.problems.filter((x) => x.startsWith(n)).join("; ")}`);
    return Buffer.from(this.readFile(n));
  }
  validate() {
    const out = [];
    const by = /* @__PURE__ */ new Map();
    for (const t of this.tables) {
      if (!by.has(t.name)) by.set(t.name, []);
      by.get(t.name).push(t);
    }
    for (const [name, ts] of by) {
      const p = this.p(name);
      if (!fs.existsSync(p)) {
        out.push(`${name}: file missing`);
        continue;
      }
      if (!USED_FILES.has(name)) continue;
      const size = fs.statSync(p).size;
      const rs = KNOWN_SIZES[name];
      if (rs && ts[0].count * rs !== size && !(size > ts[0].count * rs && (size - ts[0].count * rs) % rs === 0))
        out.push(`${name}: index.dat says ${ts[0].count} x ${rs} = ${ts[0].count * rs} bytes, file is ${size} bytes (damaged / truncated)`);
    }
    return out;
  }
  // -- staff.dat ----------------------------------------------------------------
  loadStaff() {
    if (!this.tables.some((t) => t.name === "staff.dat")) throw new CMError("index.dat has no staff.dat");
    const sp = this.p("staff.dat");
    if (!fs.existsSync(sp)) throw new CMError("staff.dat missing");
    const size = fs.statSync(sp).size;
    const base = this.byTid.get(T_STAFF), np = this.byTid.get(T_NONPLAYER), pl = this.byTid.get(T_PLAYER), pf = this.byTid.get(T_PREFS);
    if (!base || !np || !pl) throw new CMError("index.dat: staff tables not found");
    const n = base.count;
    const t8 = this.byTid.get(8), midLen = !pf && t8 && t8.name === "staff.dat" && t8.count > 0 && t8.offset === n * 157 && np.offset === t8.offset + t8.count * 8 ? t8.count * 8 : 0;
    let lay, ok, end;
    if (pf && base.offset === 0) {
      lay = "v2";
      ok = np.offset === n * 110 && pl.offset === np.offset + np.count * NP_SIZE && pf.offset === pl.offset + pl.count * PL_SIZE && pf.count >= 0 && size >= pf.offset + pf.count * PREF_SIZE;
      end = pf.offset + pf.count * PREF_SIZE;
    } else {
      lay = "v1";
      ok = np.offset === n * 157 + midLen && pl.offset === np.offset + np.count * NP_SIZE && size === pl.offset + pl.count * PL_SIZE;
      end = size;
    }
    if (!ok) {
      const msg = `staff.dat: size/layout does not match index.dat (file is ${size} bytes)`;
      this.problems.push(msg);
      this.badFiles.add("staff.dat");
      throw new CMError("staff.dat is damaged: " + msg);
    }
    this.layout = lay;
    this.L = LAYOUTS[lay];
    const all = fs.readFileSync(sp);
    this.mid = Buffer.from(all.subarray(n * 157, n * 157 + midLen));
    this.sbuf = midLen ? Buffer.concat([all.subarray(0, n * 157), all.subarray(n * 157 + midLen, end)]) : Buffer.from(all.subarray(0, end));
    this.tail = Buffer.from(all.subarray(end));
    this.nStaff = n;
    this.nNp = np.count;
    this.nPl = pl.count;
    this.nPf = pf ? pf.count : 0;
  }
  get npOff() {
    return this.nStaff * this.L.size;
  }
  get plOff() {
    return this.npOff + this.nNp * NP_SIZE;
  }
  get pfOff() {
    return this.plOff + this.nPl * PL_SIZE;
  }
  so(sid) {
    if (!(sid >= 0 && sid < this.nStaff) || !Number.isInteger(sid)) throw new CMError(`staff id ${sid} does not exist`);
    return sid * this.L.size;
  }
  /** offset of the 12 preference numbers of a person (favourite clubs 3, disliked clubs 3, favourite people 3, disliked people 3), or -1. The original
   *  database (157-byte people) keeps them inside the person's record; the databases of the Updater have a table of their own. */
  prefsOff(sid) {
    const o = this.so(sid);
    if (this.L.pf_ptr === null) return o + V1_PREF_CLUBS;
    const p = this.sbuf.readInt32LE(o + this.L.pf_ptr);
    return p >= 0 && p < this.nPf ? this.pfOff + p * PREF_SIZE + PREF_CLUBS : -1;
  }
  /** offset of the player record of a staff member, or -1 */
  po(sid) {
    const ptr = this.sbuf.readInt32LE(this.so(sid) + this.L.pl_ptr);
    if (ptr < 0) return -1;
    if (ptr >= this.nPl) throw new CMError(`staff ${sid} has an invalid player pointer`);
    return this.plOff + ptr * PL_SIZE;
  }
  /** offset of the non-player record of a staff member, or -1 */
  nOff(sid) {
    const ptr = this.sbuf.readInt32LE(this.so(sid) + this.L.np_ptr);
    if (ptr < 0) return -1;
    if (ptr >= this.nNp) throw new CMError(`staff ${sid} has an invalid non-player pointer`);
    return this.npOff + ptr * NP_SIZE;
  }
  hasNp(sid) {
    return this.sbuf.readInt32LE(this.so(sid) + this.L.np_ptr) >= 0;
  }
  // -- names / clubs / nations ------------------------------------------------------
  readNames(k) {
    const b = this.names[k], out = [];
    for (let i = 0; i < b.length / NAME_SIZE; i++) out.push(decodeText2(b, i * NAME_SIZE, 51));
    return out;
  }
  nameText(k, idx) {
    if (idx < 0) return "";
    const l = this.nameList[k];
    return idx < l.length ? l[idx] : "?";
  }
  clubName(cid) {
    if (cid >= 0 && cid < this.nDom) return this.clubNames[cid];
    if (cid >= this.nDom && cid < this.nDom + this.nNat) return decodeText2(this.ncbuf, (cid - this.nDom) * CLUB_SIZE + C_NAME, 51);
    return "";
  }
  /** every club with this long name, else every club with this short name */
  clubsNamed(name) {
    if (!this.clubsBy) {
      this.clubsBy = /* @__PURE__ */ new Map();
      for (const [k, l] of [["l", this.clubNames], ["s", this.clubShort]]) l.forEach((n, i) => {
        const x = k + norm(n), a = this.clubsBy.get(x);
        if (a) a.push(i);
        else this.clubsBy.set(x, [i]);
      });
    }
    return this.clubsBy.get("l" + norm(name)) ?? this.clubsBy.get("s" + norm(name)) ?? [];
  }
  nationName(i) {
    return i >= 0 && i < this.nations.length ? this.nations[i] : "";
  }
  compName(i) {
    return i >= 0 && i < this.comps.length ? this.comps[i] : "";
  }
  clubBuf(cid) {
    if (cid >= 0 && cid < this.nDom) return [this.cbuf, cid * CLUB_SIZE];
    if (cid >= this.nDom && cid < this.nDom + this.nNat) return [this.ncbuf, (cid - this.nDom) * CLUB_SIZE];
    return null;
  }
  fullName(sid) {
    const o = this.so(sid), b = this.sbuf;
    const common = this.nameText("common", b.readInt32LE(o + S_COMMON));
    return common || `${this.nameText("first", b.readInt32LE(o + S_FIRST))} ${this.nameText("second", b.readInt32LE(o + S_SECOND))}`.trim();
  }
  // -- rosters (same rules as the Transfer Tool) ------------------------------------
  members() {
    if (!this._members) {
      const m = /* @__PURE__ */ new Map();
      for (let sid = 0; sid < this.nStaff; sid++) {
        const o = sid * this.L.size;
        for (const [ptr, job] of [[S_CLUB, S_JOB_CLUB], [S_NATION_CONTRACTED, S_JOB_NATION]]) {
          const c = this.sbuf.readInt32LE(o + ptr);
          if (c >= 0) {
            if (!m.has(c)) m.set(c, []);
            m.get(c).push([sid, this.sbuf.readInt8(o + job)]);
          }
        }
      }
      this._members = m;
    }
    return this._members;
  }
  resetMembers() {
    this._members = null;
  }
  /** returns the 71 roster slots and the staff ids that did not fit */
  static buildRoster(members) {
    const s = new Array(ROSTER_N).fill(-1);
    const failed = [];
    const firstFree = (a, n) => {
      for (let i = a; i < a + n; i++) if (s[i] < 0) return i;
      return null;
    };
    const put = (sid, idx) => {
      if (idx === null) return false;
      s[idx] = sid;
      return true;
    };
    const ordered = [...members].sort((a, b) => (a[1] === 7 ? 1 : 0) - (b[1] === 7 ? 1 : 0));
    for (const [sid, job] of ordered) {
      let ok = false;
      if (job === 16 || job === 17) ok = true;
      else if (job === 1) ok = put(sid, s[R_CHAIR] < 0 ? R_CHAIR : null);
      else if (job === 2 || job === 3 || job === 4) ok = put(sid, firstFree(R_DIR, 3));
      else if (job === 5) ok = put(sid, s[R_MAN] < 0 ? R_MAN : null);
      else if (job === 7) ok = s[R_ASS] < 0 ? put(sid, R_ASS) : true;
      else if (job === 6) ok = put(sid, s[R_ASS] < 0 ? R_ASS : null);
      else if (job === 8) ok = put(sid, firstFree(R_COACH, 5));
      else if (job === 9) ok = put(sid, firstFree(R_SCOUT, 7));
      else if (job === 10) ok = put(sid, firstFree(R_PHYSIO, 3));
      else if (job === 11) ok = put(sid, firstFree(R_SQUAD, SQUAD_SIZE));
      else if (job === 12 || job === 14 || job === 13) {
        const slot = job === 13 ? R_ASS : R_MAN;
        if (s[slot] < 0) {
          s[slot] = sid;
          ok = put(sid, firstFree(R_SQUAD, SQUAD_SIZE));
        }
      } else if (job === 15) {
        const a = put(sid, firstFree(R_COACH, 5));
        ok = put(sid, firstFree(R_SQUAD, SQUAD_SIZE)) && a;
      }
      if (!ok) failed.push(sid);
    }
    return { slots: s, failed };
  }
  rosterSlots(cid) {
    const cb = this.clubBuf(cid);
    if (!cb) return new Array(ROSTER_N).fill(-1);
    const [buf, o] = cb;
    return Array.from({ length: ROSTER_N }, (_, i) => buf.readInt32LE(o + ROSTER0 + 4 * i));
  }
  /** Minimal roster edit: drop people who left (squad list closed up, order kept), place newcomers in the first free slot. */
  updateRoster(cid, members) {
    const cur = this.rosterSlots(cid);
    const want = new Map(members);
    const s = cur.map((x) => want.has(x) ? x : -1);
    const held = _Database.sectionsHeld(s);
    for (const [sid, job] of members) if (held.has(sid) && !_Database.sectionsFit(job, held.get(sid))) {
      for (let i = 0; i < s.length; i++) if (s[i] === sid) s[i] = -1;
    }
    const sq = s.slice(R_SQUAD, R_SQUAD + SQUAD_SIZE).filter((x) => x >= 0);
    while (sq.length < SQUAD_SIZE) sq.push(-1);
    for (let i = 0; i < SQUAD_SIZE; i++) s[R_SQUAD + i] = sq[i];
    const have = new Set(s.filter((x) => x >= 0));
    const nw = members.filter(([sid]) => !have.has(sid));
    if (nw.length) {
      const newIds = new Set(nw.map(([sid]) => sid));
      const kept = s.filter((x) => x >= 0).map((sid) => [sid, want.get(sid)]);
      const full = _Database.buildRoster([...kept, ...nw]).slots;
      for (let i = 0; i < ROSTER_N; i++) if (s[i] < 0 && full[i] >= 0 && newIds.has(full[i])) s[i] = full[i];
    }
    const fresh = _Database.buildRoster(members).slots;
    const a = new Set(s.filter((x) => x >= 0)), b = new Set(fresh.filter((x) => x >= 0));
    if (a.size !== b.size || [...a].some((x) => !b.has(x))) {
      this.writeRoster(cid, fresh);
      return;
    }
    const hs = _Database.sectionsHeld(s);
    if (members.some(([sid, job]) => hs.has(sid) && !_Database.sectionsFit(job, hs.get(sid)))) {
      this.writeRoster(cid, fresh);
      return;
    }
    this.writeRoster(cid, s);
  }
  /** the roster section of a slot */
  static section(i) {
    return i === R_CHAIR ? "chair" : i < R_MAN ? "dir" : i === R_MAN ? "man" : i === R_ASS ? "ass" : i < R_COACH ? "squad" : i < R_SCOUT ? "coach" : i < R_PHYSIO ? "scout" : "physio";
  }
  static sectionsHeld(slots) {
    const m = /* @__PURE__ */ new Map();
    slots.forEach((sid, i) => {
      if (sid >= 0) {
        if (!m.has(sid)) m.set(sid, /* @__PURE__ */ new Set());
        m.get(sid).add(_Database.section(i));
      }
    });
    return m;
  }
  /** do the sections a person holds match what his job takes? */
  static sectionsFit(job, held) {
    const need = {
      1: ["chair"],
      2: ["dir"],
      3: ["dir"],
      4: ["dir"],
      5: ["man"],
      6: ["ass"],
      8: ["coach"],
      9: ["scout"],
      10: ["physio"],
      11: ["squad"],
      12: ["man", "squad"],
      13: ["ass", "squad"],
      14: ["man", "squad"],
      15: ["coach", "squad"],
      16: [],
      17: []
    };
    if (job === 7) return held.size === 0 || held.size === 1 && held.has("ass");
    const n = need[job];
    if (!n) return true;
    return n.length === held.size && n.every((x) => held.has(x));
  }
  writeRoster(cid, slots) {
    const cb = this.clubBuf(cid);
    if (!cb) return;
    const [buf, o] = cb;
    slots.forEach((v, i) => buf.writeInt32LE(v, o + ROSTER0 + 4 * i));
    this.dirty.add(cid < this.nDom ? "club.dat" : "nat_club.dat");
  }
  // -- derived data check -----------------------------------------------------------
  // The last byte of a name row (+59) is NOT a use count: it is the weight the game uses when it makes up the name of a new
  // (regen) player. cm0102.exe 0x539b90 / 0x539c60 draw 3 or 20 random rows of the nation and keep the one with the highest
  // weight. The SI databases hold weights (e.g. "Adrian" 1 although more than 127 people use it), so the tool never
  // recounts or changes them.
  derivedCounts() {
    const ns = new Array(this.nations.length).fill(0), nc = new Array(this.nations.length).fill(0);
    for (let sid = 0; sid < this.nStaff; sid++) {
      const n = this.sbuf.readInt32LE(sid * this.L.size + S_NATION1);
      if (n >= 0 && n < ns.length) ns[n]++;
    }
    for (let cid = 0; cid < this.nDom; cid++) {
      const n = this.cbuf.readInt32LE(cid * CLUB_SIZE + C_NATION);
      if (n >= 0 && n < nc.length) nc[n]++;
    }
    return { ns, nc };
  }
  /** the club's stored list differs from what its people take: someone missing or extra, or someone in the places of another job */
  rosterDiffers(cid, members) {
    const want = _Database.buildRoster(members).slots, have = this.rosterSlots(cid);
    const a = new Set(have.filter((x) => x >= 0)), b = new Set(want.filter((x) => x >= 0));
    if (a.size !== b.size || [...a].some((x) => !b.has(x))) return true;
    const hs = _Database.sectionsHeld(have);
    return members.some(([sid, job]) => hs.has(sid) && !_Database.sectionsFit(job, hs.get(sid)));
  }
  derivedProblems() {
    const out = { rosters: 0, names: 0, nations: 0 };
    const mem = this.members();
    for (let cid = 0; cid < this.nDom + this.nNat; cid++) {
      if (this.rosterDiffers(cid, mem.get(cid) ?? [])) out.rosters++;
    }
    const { ns, nc } = this.derivedCounts();
    for (let i = 0; i < this.nations.length; i++)
      if (this.nbuf.readInt32LE(i * NATION_SIZE + N_STAFF) !== ns[i] || this.nbuf.readInt16LE(i * NATION_SIZE + N_CLUBS) !== nc[i]) out.nations++;
    return out;
  }
  /** Recomputes the club rosters (minimal edit) and the nation counters from the people (name weights are left alone). Call save() afterwards. */
  repairDerived() {
    const fixed = { rosters: 0, names: 0, nations: 0 };
    const mem = this.members();
    for (let cid = 0; cid < this.nDom + this.nNat; cid++) {
      const members = mem.get(cid) ?? [];
      if (this.rosterDiffers(cid, members)) {
        this.updateRoster(cid, members);
        fixed.rosters++;
      }
    }
    const { ns, nc } = this.derivedCounts();
    for (let i = 0; i < this.nations.length; i++) {
      const o = i * NATION_SIZE;
      if (this.nbuf.readInt32LE(o + N_STAFF) !== ns[i] || this.nbuf.readInt16LE(o + N_CLUBS) !== nc[i]) {
        this.nbuf.writeInt32LE(ns[i], o + N_STAFF);
        this.nbuf.writeInt16LE(nc[i], o + N_CLUBS);
        this.dirty.add("nation.dat");
        fixed.nations++;
      }
    }
    return fixed;
  }
  nameIndex(kind, text, nation) {
    let m = this.nameMap[kind];
    if (!m) {
      m = /* @__PURE__ */ new Map();
      const b = this.names[kind], l = this.nameList[kind];
      for (let i = 0; i < b.length / NAME_SIZE; i++) {
        const k = b.readInt32LE(i * NAME_SIZE + 55) + "|" + l[i];
        if (!m.has(k)) m.set(k, i);
      }
      this.nameMap[kind] = m;
    }
    const r = m.get(nation + "|" + text);
    return r === void 0 ? null : r;
  }
  /** appends one name record; the table grows in large steps (Buffer.concat for every new name copied the whole table each time) */
  appendName(kind, rec) {
    const cur = this.names[kind], need = cur.length + rec.length;
    let back = this.nameBack[kind];
    if (!back || back.length < need || back.buffer !== cur.buffer || cur.byteOffset !== back.byteOffset) {
      back = Buffer.alloc(Math.max(need * 2, 1 << 20));
      cur.copy(back, 0);
      this.nameBack[kind] = back;
    }
    rec.copy(back, cur.length);
    this.names[kind] = back.subarray(0, need);
  }
  rowNation(kind, i) {
    const n = this.names[kind].readInt32LE(i * NAME_SIZE + 55);
    return n >= 0 && n < this.nations.length ? n : -1;
  }
  /** the runs of rows of each nation, in table order, as the game counts them (rows without a nation do not end a run) */
  nameRuns(kind) {
    const out = /* @__PURE__ */ new Map(), rows = this.names[kind].length / NAME_SIZE;
    let cur = -1, run = [];
    for (let i = 0; i < rows; i++) {
      const n = this.rowNation(kind, i);
      if (n < 0) continue;
      if (n !== cur) {
        run = [];
        cur = n;
        const l = out.get(n);
        if (l) l.push(run);
        else out.set(n, [run]);
      }
      run.push(i);
    }
    return out;
  }
  /** nations whose names are in several places of the table, so that the game uses only a small part of them */
  splitNames(kind) {
    const out = [];
    for (const [nation, runs] of this.nameRuns(kind)) {
      if (runs.length < 2) continue;
      const longest = Math.max(...runs.map((r) => r.length)), total = runs.reduce((a, r) => a + r.length, 0), used = runs[runs.length - 1].length;
      if (used < longest || used * 2 < total) out.push({ nation, runs, longest, total, used });
    }
    return out;
  }
  writeNameNation(kind, i, nation) {
    this.names[kind].writeInt32LE(nation, i * NAME_SIZE + 55);
    this.dirty.add(NAME_FILE[kind]);
    delete this.nameMap[kind];
    delete this.nameNations[kind];
  }
  /** Puts the names of such nations right: the longest run keeps the nation and the other rows lose it. When no run has half of the names
   *  they are copied into one new run. No row moves, so everybody keeps his name. Returns the number of nations (per table). */
  repairNames() {
    let fixed = 0;
    for (const kind of ["first", "second", "common"]) for (const { nation, runs, longest, total } of this.splitNames(kind)) {
      const keep = longest * 2 >= total ? runs.filter((r) => r.length === longest).pop() : null;
      for (const r of runs) if (r !== keep) for (const i of r) this.writeNameNation(kind, i, -1);
      if (!keep) this.copyNames(kind, nation, runs.flat());
      fixed++;
    }
    return fixed;
  }
  addName(kind, text, nation, weight) {
    var _a;
    const idx = this.names[kind].length / NAME_SIZE, rec = Buffer.alloc(NAME_SIZE);
    encodeText(text, 51).copy(rec, 0);
    rec.writeInt32LE(idx, 51);
    rec.writeInt32LE(nation, 55);
    rec.writeInt8(weight, 59);
    this.appendName(kind, rec);
    this.nameList[kind].push(text);
    const key = nation + "|" + text, m = this.nameMap[kind];
    if (m && !m.has(key)) m.set(key, idx);
    if (nation >= 0) (_a = this.nameNations[kind]) == null ? void 0 : _a.add(nation);
    this.dirty.add(NAME_FILE[kind]);
    return idx;
  }
  /** copies rows to the end of the table as names of one nation, each text once */
  copyNames(kind, nation, rows) {
    const seen = /* @__PURE__ */ new Set();
    for (const i of rows) {
      const t = this.nameList[kind][i];
      if (!t || seen.has(t)) continue;
      seen.add(t);
      this.addName(kind, t, nation, this.names[kind].readInt8(i * NAME_SIZE + 59));
    }
  }
  /** Gives a nation without names of its own the first and second names of another one, with their weights, in one run (East Germany gets those of Germany),
   *  so that the game can name its new players. People keep their name rows. Returns the number of new rows. */
  copyNationNames(from, to) {
    var _a, _b, _c;
    let n = 0;
    for (const kind of ["first", "second"]) {
      const runs = this.nameRuns(kind), src = (_a = runs.get(from)) == null ? void 0 : _a.slice(-1)[0];
      if (!src || (((_c = (_b = runs.get(to)) == null ? void 0 : _b.slice(-1)[0]) == null ? void 0 : _c.length) ?? 0) > src.length / 2) continue;
      for (const r of runs.get(to) ?? []) for (const i of r) this.writeNameNation(kind, i, -1);
      const rows = this.names[kind].length;
      this.copyNames(kind, to, src);
      n += (this.names[kind].length - rows) / NAME_SIZE;
    }
    return n;
  }
  /** Before many people are added: a nation that has no names yet, or fewer than it gets now (a new nation), gets them in one run. */
  reserveNames(want) {
    for (const kind of ["first", "second", "common"]) {
      const by = /* @__PURE__ */ new Map();
      for (const w of want) if (w.kind === kind && w.text && w.nation >= 0 && w.nation < this.nations.length && this.nameIndex(kind, w.text, w.nation) === null) {
        const l = by.get(w.nation);
        if (l) l.add(w.text);
        else by.set(w.nation, /* @__PURE__ */ new Set([w.text]));
      }
      if (!by.size) continue;
      const runs = this.nameRuns(kind);
      for (const [nation, texts] of by) {
        const old = (runs.get(nation) ?? []).flat();
        if (old.length >= texts.size) continue;
        for (const i of old) this.writeNameNation(kind, i, -1);
        this.copyNames(kind, nation, old);
        for (const t of texts) this.addName(kind, t, nation, 1);
      }
    }
  }
  /** Gives a name row another nation when that leaves the names of every nation together, else no nation (-1). Returns what was written. */
  setNameNation(kind, i, nation) {
    if (this.rowNation(kind, i) === nation) return nation;
    const parts = () => {
      let n = 0;
      for (const r of this.nameRuns(kind).values()) n += r.length - 1;
      return n;
    };
    this.writeNameNation(kind, i, -1);
    if (nation < 0) return -1;
    const before = parts();
    this.writeNameNation(kind, i, nation);
    if (parts() <= before) return nation;
    this.writeNameNation(kind, i, -1);
    return -1;
  }
  getName(kind, text, nation) {
    if (!text) return -1;
    const idx = this.nameIndex(kind, text, nation) ?? this.nameIndex(kind, text, -1);
    if (idx !== null) return idx;
    let own2 = this.nameNations[kind];
    const rows = this.names[kind].length / NAME_SIZE;
    if (!own2) {
      own2 = /* @__PURE__ */ new Set();
      for (let i = 0; i < rows; i++) {
        const n = this.rowNation(kind, i);
        if (n >= 0) own2.add(n);
      }
      this.nameNations[kind] = own2;
    }
    const valid = nation >= 0 && nation < this.nations.length;
    const here = valid && (!own2.has(nation) || this.rowNation(kind, rows - 1) === nation);
    return this.addName(kind, text, here ? nation : -1, 1);
  }
  /** one person fewer uses this name: nothing to change, the name row keeps its weight (see derivedCounts) */
  dropName(_kind, _idx) {
  }
  bumpNation(nid, delta) {
    if (nid >= 0 && nid < this.nations.length) {
      const o = nid * NATION_SIZE + N_STAFF;
      this.nbuf.writeInt32LE(Math.max(0, this.nbuf.readInt32LE(o) + delta), o);
      this.dirty.add("nation.dat");
    }
  }
  // -- saving ----------------------------------------------------------------------------
  setIndex(tid, count, offset) {
    const t = this.byTid.get(tid);
    if (!t) throw new CMError(`index.dat has no table ${tid}`);
    if (count !== void 0) t.count = count;
    if (offset !== void 0) t.offset = offset;
    const e = HDR + t.pos * ENT + 55;
    this.index.writeInt32LE(t.count, e);
    this.index.writeInt32LE(t.offset, e + 4);
    this.index.writeInt32LE(t.version, e + 8);
  }
  syncIndex() {
    this.setIndex(T_STAFF, this.nStaff, 0);
    const m = this.mid.length;
    if (m) this.setIndex(8, m / 8, this.npOff);
    this.setIndex(T_NONPLAYER, this.nNp, this.npOff + m);
    this.setIndex(T_PLAYER, this.nPl, this.plOff + m);
    if (this.layout === "v2") this.setIndex(T_PREFS, this.nPf, this.pfOff);
    for (const k of ["first", "second", "common"])
      if (this.byTid.has(T_NAME[k])) this.setIndex(T_NAME[k], this.names[k].length / NAME_SIZE);
  }
  save(backup = true, keepJournal = false) {
    this.syncIndex();
    if (_Database.guard) _Database.guard(this);
    const files = /* @__PURE__ */ new Map([["staff.dat", Buffer.concat(this.mid.length ? [this.sbuf.subarray(0, this.npOff), this.mid, this.sbuf.subarray(this.npOff), this.tail] : [this.sbuf, this.tail])], ["index.dat", this.index]]);
    for (const [fn, buf] of [
      ["club.dat", this.cbuf],
      ["nat_club.dat", this.ncbuf],
      ["nation.dat", this.nbuf],
      ["first_names.dat", this.names.first],
      ["second_names.dat", this.names.second],
      ["common_names.dat", this.names.common]
    ])
      if (this.dirty.has(fn)) files.set(fn, buf);
    for (const [fn, buf] of this.extra) files.set(fn, buf);
    const changed = /* @__PURE__ */ new Map();
    let t0 = Date.now();
    for (const [name, data] of files) {
      const p = this.p(name);
      const old = fs.existsSync(p) ? fs.readFileSync(p) : null;
      if (!old || !old.equals(data)) changed.set(name, data);
    }
    trace(`save: compared ${files.size} files with the disk in ${Date.now() - t0} ms, ${changed.size} changed`);
    if (!changed.size) return null;
    const d = /* @__PURE__ */ new Date(), z = (n) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
    let bdir = path.join(this.dir, "cm0102db_backup", stamp);
    for (let i = 1; fs.existsSync(bdir); i++) bdir = path.join(this.dir, "cm0102db_backup", `${stamp}_${i}`);
    if (backup) {
      fs.mkdirSync(bdir, { recursive: true });
      for (const name of changed.keys()) if (fs.existsSync(this.p(name))) {
        t0 = Date.now();
        fs.copyFileSync(this.p(name), path.join(bdir, name));
        trace(`save: backup of ${name} in ${Date.now() - t0} ms`);
      }
      fs.writeFileSync(path.join(this.dir, JOURNAL), JSON.stringify({ backup: path.basename(bdir), started: (/* @__PURE__ */ new Date()).toISOString(), files: [...changed.keys()] }));
    }
    let wi = 0;
    for (const [name, data] of changed) {
      progress("save", wi++, changed.size, true);
      const tmp = this.p(name + ".cm0102db.tmp");
      t0 = Date.now();
      const fd = fs.openSync(tmp, "w");
      fs.writeSync(fd, data);
      const tw = Date.now();
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      const ts = Date.now();
      replaceFile(tmp, this.p(name));
      trace(`save: ${name} (${data.length} bytes) write ${tw - t0} ms, flush ${ts - tw} ms, replace ${Date.now() - ts} ms`);
    }
    progress("save", changed.size, changed.size, true);
    if (backup && !keepJournal) clearJournal(this.dir);
    trace("save: done");
    if (_Database.after) _Database.after(this);
    return backup ? bdir : "";
  }
};
/** Writes only changed files (atomically). Returns the backup folder or null when nothing changed. */
/** Builder: checked before every write (throws when the change would make the game stop at its start); `after` runs when the write is done */
_Database.guard = null;
_Database.after = null;
var Database = _Database;
var JOURNAL = "cm0102db_writing.json";
function readJournal(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, JOURNAL), "utf8"));
  } catch {
    return null;
  }
}
function clearJournal(dir) {
  try {
    fs.unlinkSync(path.join(dir, JOURNAL));
  } catch {
  }
}

// ../CM0102-Tools-Core/src/db/config.ts
var CONFIG = {
  /** blank database: keep the latest season of every competition's history (not an empty file) and recompute wrong counters (Database Builder) */
  blankKeepsLastSeason: false,
  /** the name the ORIGINAL cm0102.exe looks for, of a record that the app renamed together with the exe (Database Builder). The checks and the
   *  fixed league sizes go by the original name, so a renamed league keeps its rules. Default: the name itself. */
  originalName: (kind, name) => {
    void kind;
    return name;
  },
  /** the year in which the game of this database starts: ages, the U21 rule and the last sensible year of a history count from it (Time Machine in Database Builder). */
  startYear: 2001,
  /** clubs that the league code needs in a division (original name), when its size was changed (League Sizes in Database Builder). Default: the number of the original game. */
  divisionClubs: (name, normal) => {
    void name;
    return normal;
  }
};

// ../CM0102-Tools-Core/src/db/sizes.ts
var fs2 = __toESM(require("fs"));
var path2 = __toESM(require("path"));

// ../CM0102-Tools-Core/src/db/sizesdata.json
var sizesdata_exports = {};
__export(sizesdata_exports, {
  Croatia: () => Croatia,
  England: () => England,
  Germany: () => Germany,
  Greece: () => Greece,
  Italy: () => Italy,
  Russia: () => Russia,
  default: () => sizesdata_default
});
var England = { tiers: [[["English Premier Division", 20, 22]], [["English First Division", 24, 22]], [["English Second Division", 24, 24]], [["English Third Division", 24, 24]], [["English Conference", 22, 20]]], lower: ["English Southern League Premier Division", "English Northern Premier League Premier Division", "English Isthmian League Premier Division"], bytes: [{ at: 1498777, old: "aa0a000066c7002a", new: "a609000066c70026" }, { at: 1499166, old: "06", new: "05" }, { at: 1499184, old: "06", new: "05" }, { at: 1499201, old: "06", new: "05" }, { at: 1499224, old: "07", new: "06" }, { at: 1499243, old: "07", new: "06" }, { at: 1499266, old: "08", new: "06" }, { at: 1499284, old: "08", new: "06" }, { at: 1499301, old: "08", new: "06" }, { at: 1499324, old: "09", new: "07" }, { at: 1499342, old: "09", new: "07" }, { at: 1499359, old: "09", new: "07" }, { at: 1499382, old: "0a", new: "08" }, { at: 1499401, old: "0a", new: "08" }, { at: 1499424, old: "0b", new: "08" }, { at: 1499442, old: "0b", new: "08" }, { at: 1499459, old: "0b", new: "08" }, { at: 1499482, old: "0c", new: "09" }, { at: 1499500, old: "0c", new: "09" }, { at: 1499517, old: "0c", new: "09" }, { at: 1499540, old: "0d", new: "0a" }, { at: 1499558, old: "0d", new: "0a" }, { at: 1499575, old: "0d", new: "0a" }, { at: 1499598, old: "0e", new: "0b" }, { at: 1499616, old: "0e", new: "0b" }, { at: 1499633, old: "0e", new: "0b" }, { at: 1499656, old: "0f", new: "0c" }, { at: 1499674, old: "0f", new: "0c" }, { at: 1499691, old: "0f", new: "0c" }, { at: 1499714, old: "10", new: "0d" }, { at: 1499732, old: "10", new: "0d" }, { at: 1499749, old: "10", new: "0d" }, { at: 1499772, old: "11", new: "0e" }, { at: 1499790, old: "11", new: "0e" }, { at: 1499807, old: "11", new: "0e" }, { at: 1499830, old: "12", new: "0f" }, { at: 1499848, old: "12", new: "0f" }, { at: 1499865, old: "12", new: "0f" }, { at: 1499888, old: "13", new: "10" }, { at: 1499906, old: "13", new: "10" }, { at: 1499923, old: "13", new: "10" }, { at: 1499946, old: "14", new: "11" }, { at: 1499964, old: "14", new: "11" }, { at: 1499981, old: "14", new: "11" }, { at: 1500014, old: "1405", new: "5104" }, { at: 1500060, old: "15", new: "12" }, { at: 1500076, old: "15", new: "12" }, { at: 1500122, old: "15", new: "12" }, { at: 1500138, old: "15", new: "12" }, { at: 1500184, old: "15", new: "12" }, { at: 1500200, old: "15", new: "12" }, { at: 1500239, old: "15", new: "12" }, { at: 1500255, old: "15", new: "12" }, { at: 1500301, old: "15", new: "12" }, { at: 1500317, old: "15", new: "12" }, { at: 1500360, old: "15", new: "12" }, { at: 1500376, old: "15", new: "12" }, { at: 1500419, old: "15", new: "12" }, { at: 1500435, old: "15", new: "12" }, { at: 1500461, old: "16", new: "13" }, { at: 1500477, old: "16", new: "13" }, { at: 1500597, old: "15", new: "12" }, { at: 1500616, old: "15", new: "12" }, { at: 1500638, old: "16", new: "13" }, { at: 1500657, old: "16", new: "13" }, { at: 1500683, old: "17", new: "14" }, { at: 1500698, old: "17", new: "14" }, { at: 1500718, old: "17", new: "14" }, { at: 1500741, old: "18", new: "15" }, { at: 1500759, old: "18", new: "15" }, { at: 1500776, old: "18", new: "15" }, { at: 1500799, old: "19", new: "16" }, { at: 1500817, old: "19", new: "16" }, { at: 1500834, old: "19", new: "16" }, { at: 1500857, old: "1a", new: "17" }, { at: 1500875, old: "1a", new: "17" }, { at: 1500892, old: "1a", new: "17" }, { at: 1500915, old: "1b", new: "18" }, { at: 1500933, old: "1b", new: "18" }, { at: 1500950, old: "1b", new: "18" }, { at: 1500974, old: "1c", new: "19" }, { at: 1500992, old: "1c", new: "19" }, { at: 1501009, old: "1c", new: "19" }, { at: 1501033, old: "1d", new: "1a" }, { at: 1501051, old: "1d", new: "1a" }, { at: 1501068, old: "1d", new: "1a" }, { at: 1501092, old: "1e", new: "1b" }, { at: 1501110, old: "1e", new: "1b" }, { at: 1501127, old: "1e", new: "1b" }, { at: 1501151, old: "1f", new: "1c" }, { at: 1501169, old: "1f", new: "1c" }, { at: 1501186, old: "1f", new: "1c" }, { at: 1501210, old: "20", new: "1d" }, { at: 1501228, old: "20", new: "1d" }, { at: 1501245, old: "20", new: "1d" }, { at: 1501269, old: "21", new: "1e" }, { at: 1501288, old: "21", new: "1e" }, { at: 1501312, old: "22", new: "1e" }, { at: 1501330, old: "22", new: "1e" }, { at: 1501347, old: "22", new: "1e" }, { at: 1501371, old: "23", new: "1f" }, { at: 1501389, old: "23", new: "1f" }, { at: 1501406, old: "23", new: "1f" }, { at: 1501430, old: "24", new: "20" }, { at: 1501448, old: "24", new: "20" }, { at: 1501465, old: "24", new: "20" }, { at: 1501489, old: "25", new: "21" }, { at: 1501507, old: "25", new: "21" }, { at: 1501524, old: "25", new: "21" }, { at: 1501547, old: "26", new: "22" }, { at: 1501566, old: "26", new: "22" }, { at: 1501590, old: "27", new: "23" }, { at: 1501608, old: "27", new: "23" }, { at: 1501625, old: "27", new: "23" }, { at: 1501649, old: "28", new: "24" }, { at: 1501668, old: "28", new: "24" }, { at: 1501692, old: "29", new: "25" }, { at: 1501711, old: "29", new: "25" }, { at: 1502396, old: "1205", new: "9c04" }, { at: 1502406, old: "16", new: "14" }, { at: 1506018, old: "16c644241326", new: "14c644241328" }, { at: 1506829, old: "15", new: "13" }, { at: 1506987, old: "25", new: "27" }, { at: 1512395, old: "0a", new: "0c" }, { at: 1512411, old: "0a", new: "0c" }, { at: 1512489, old: "3c", new: "48" }, { at: 1513913, old: "ae0b000066c7002e", new: "aa0a000066c7002a" }, { at: 1514868, old: "0d", new: "0c" }, { at: 1514884, old: "0d", new: "0c" }, { at: 1514904, old: "0d", new: "0c" }, { at: 1514927, old: "0e", new: "0d" }, { at: 1514946, old: "0e", new: "0d" }, { at: 1514963, old: "0e", new: "0d" }, { at: 1514980, old: "0e", new: "0d" }, { at: 1515006, old: "0f", new: "0d" }, { at: 1515022, old: "0f", new: "0d" }, { at: 1515042, old: "0f", new: "0d" }, { at: 1515059, old: "0f", new: "0d" }, { at: 1515082, old: "10", new: "0e" }, { at: 1515101, old: "10", new: "0e" }, { at: 1515118, old: "10", new: "0e" }, { at: 1515141, old: "11", new: "0f" }, { at: 1515160, old: "11", new: "0f" }, { at: 1515177, old: "11", new: "0f" }, { at: 1515194, old: "11", new: "0f" }, { at: 1515220, old: "12", new: "10" }, { at: 1515236, old: "12", new: "10" }, { at: 1515256, old: "12", new: "10" }, { at: 1515279, old: "13", new: "11" }, { at: 1515298, old: "13", new: "11" }, { at: 1515315, old: "13", new: "11" }, { at: 1515338, old: "14", new: "12" }, { at: 1515357, old: "14", new: "12" }, { at: 1515374, old: "14", new: "12" }, { at: 1515397, old: "15", new: "13" }, { at: 1515416, old: "15", new: "13" }, { at: 1515433, old: "15", new: "13" }, { at: 1515450, old: "15", new: "13" }, { at: 1515476, old: "16", new: "14" }, { at: 1515492, old: "16", new: "14" }, { at: 1515512, old: "16", new: "14" }, { at: 1515545, old: "96", new: "14" }, { at: 1515591, old: "17", new: "15" }, { at: 1515607, old: "17", new: "15" }, { at: 1515633, old: "18", new: "16" }, { at: 1515649, old: "18", new: "16" }, { at: 1515675, old: "19", new: "17" }, { at: 1515691, old: "19", new: "17" }, { at: 1515737, old: "17", new: "15" }, { at: 1515753, old: "17", new: "15" }, { at: 1515779, old: "18", new: "16" }, { at: 1515795, old: "18", new: "16" }, { at: 1515821, old: "19", new: "17" }, { at: 1515837, old: "19", new: "17" }, { at: 1515883, old: "17", new: "15" }, { at: 1515899, old: "17", new: "15" }, { at: 1515925, old: "18", new: "16" }, { at: 1515941, old: "18", new: "16" }, { at: 1515967, old: "19", new: "17" }, { at: 1515983, old: "19", new: "17" }, { at: 1516029, old: "17", new: "15" }, { at: 1516045, old: "17", new: "15" }, { at: 1516071, old: "18", new: "16" }, { at: 1516087, old: "18", new: "16" }, { at: 1516113, old: "19", new: "17" }, { at: 1516129, old: "19", new: "17" }, { at: 1516175, old: "17", new: "15" }, { at: 1516191, old: "17", new: "15" }, { at: 1516217, old: "18", new: "16" }, { at: 1516233, old: "18", new: "16" }, { at: 1516259, old: "19", new: "17" }, { at: 1516275, old: "19", new: "17" }, { at: 1516321, old: "17", new: "15" }, { at: 1516337, old: "17", new: "15" }, { at: 1516363, old: "18", new: "16" }, { at: 1516379, old: "18", new: "16" }, { at: 1516425, old: "17", new: "15" }, { at: 1516441, old: "17", new: "15" }, { at: 1516467, old: "18", new: "16" }, { at: 1516483, old: "18", new: "16" }, { at: 1516509, old: "19", new: "17" }, { at: 1516525, old: "19", new: "17" }, { at: 1516551, old: "1a", new: "18" }, { at: 1516567, old: "1a", new: "18" }, { at: 1516687, old: "17", new: "15" }, { at: 1516706, old: "17", new: "15" }, { at: 1516728, old: "18", new: "16" }, { at: 1516747, old: "18", new: "16" }, { at: 1516770, old: "19", new: "17" }, { at: 1516789, old: "19", new: "17" }, { at: 1516812, old: "1a", new: "18" }, { at: 1516831, old: "1a", new: "18" }, { at: 1516857, old: "1b", new: "19" }, { at: 1516873, old: "1b", new: "19" }, { at: 1516893, old: "1b", new: "19" }, { at: 1516910, old: "1b", new: "19" }, { at: 1516933, old: "1c", new: "1a" }, { at: 1516952, old: "1c", new: "1a" }, { at: 1516969, old: "1c", new: "1a" }, { at: 1516986, old: "1c", new: "1a" }, { at: 1517013, old: "1d", new: "1b" }, { at: 1517029, old: "1d", new: "1b" }, { at: 1517049, old: "1d", new: "1b" }, { at: 1517066, old: "1d", new: "1b" }, { at: 1517090, old: "1e", new: "1c" }, { at: 1517109, old: "1e", new: "1c" }, { at: 1517126, old: "1e", new: "1c" }, { at: 1517143, old: "1e", new: "1c" }, { at: 1517170, old: "1f", new: "1d" }, { at: 1517186, old: "1f", new: "1d" }, { at: 1517206, old: "1f", new: "1d" }, { at: 1517223, old: "1f", new: "1d" }, { at: 1517247, old: "20", new: "1e" }, { at: 1517266, old: "20", new: "1e" }, { at: 1517283, old: "20", new: "1e" }, { at: 1517307, old: "21", new: "1e" }, { at: 1517326, old: "21", new: "1e" }, { at: 1517343, old: "21", new: "1e" }, { at: 1517360, old: "21", new: "1e" }, { at: 1517387, old: "22", new: "1f" }, { at: 1517403, old: "22", new: "1f" }, { at: 1517423, old: "22", new: "1f" }, { at: 1517440, old: "22", new: "1f" }, { at: 1517464, old: "23", new: "20" }, { at: 1517483, old: "23", new: "20" }, { at: 1517507, old: "24", new: "20" }, { at: 1517526, old: "24", new: "20" }, { at: 1517550, old: "25", new: "21" }, { at: 1517569, old: "25", new: "21" }, { at: 1517586, old: "25", new: "21" }, { at: 1517603, old: "25", new: "21" }, { at: 1517630, old: "26", new: "22" }, { at: 1517646, old: "26", new: "22" }, { at: 1517666, old: "26", new: "22" }, { at: 1517690, old: "27", new: "23" }, { at: 1517709, old: "27", new: "23" }, { at: 1517726, old: "27", new: "23" }, { at: 1517750, old: "28", new: "24" }, { at: 1517769, old: "28", new: "24" }, { at: 1517786, old: "28", new: "24" }, { at: 1517803, old: "28", new: "24" }, { at: 1517830, old: "29", new: "25" }, { at: 1517846, old: "29", new: "25" }, { at: 1517866, old: "29", new: "25" }, { at: 1517889, old: "2a", new: "26" }, { at: 1517908, old: "2a", new: "26" }, { at: 1517932, old: "2b", new: "27" }, { at: 1517951, old: "2b", new: "27" }, { at: 1517968, old: "2b", new: "27" }, { at: 1517992, old: "2c", new: "28" }, { at: 1518011, old: "2c", new: "28" }, { at: 1518028, old: "2c", new: "28" }, { at: 1518052, old: "2d", new: "29" }, { at: 1518071, old: "2d", new: "29" }, { at: 1518589, old: "8805000066c7463e18", new: "1205000066c7463e16" }, { at: 1521302, old: "a609000066c70026", new: "aa0a000066c7002a" }, { at: 1522824, old: "0f", new: "10" }, { at: 1522845, old: "0f", new: "10" }, { at: 1522863, old: "0f", new: "10" }, { at: 1522881, old: "0f", new: "10" }, { at: 1522902, old: "0f", new: "10" }, { at: 1522927, old: "10", new: "11" }, { at: 1522948, old: "10", new: "11" }, { at: 1522966, old: "10", new: "11" }, { at: 1522984, old: "10", new: "11" }, { at: 1523005, old: "10", new: "11" }, { at: 1523030, old: "11", new: "12" }, { at: 1523051, old: "11", new: "12" }, { at: 1523069, old: "11", new: "12" }, { at: 1523087, old: "11", new: "12" }, { at: 1523108, old: "11", new: "12" }, { at: 1523141, old: "51", new: "92" }, { at: 1523160, old: "3205", new: "0700" }, { at: 1523189, old: "12", new: "13" }, { at: 1523207, old: "12", new: "13" }, { at: 1523235, old: "13", new: "14" }, { at: 1523253, old: "13", new: "14" }, { at: 1523281, old: "14", new: "15" }, { at: 1523299, old: "14", new: "15" }, { at: 1523327, old: "15", new: "16" }, { at: 1523345, old: "15", new: "16" }, { at: 1523356, old: "8905", new: "6e04" }, { at: 1523378, old: "12", new: "13" }, { at: 1523396, old: "12", new: "13" }, { at: 1523424, old: "13", new: "14" }, { at: 1523442, old: "13", new: "14" }, { at: 1523470, old: "14", new: "15" }, { at: 1523488, old: "14", new: "15" }, { at: 1523516, old: "15", new: "16" }, { at: 1523534, old: "15", new: "16" }, { at: 1523545, old: "cc04", new: "b103" }, { at: 1523567, old: "12", new: "13" }, { at: 1523585, old: "12", new: "13" }, { at: 1523613, old: "13", new: "14" }, { at: 1523631, old: "13", new: "14" }, { at: 1523659, old: "14", new: "15" }, { at: 1523677, old: "14", new: "15" }, { at: 1523705, old: "15", new: "16" }, { at: 1523723, old: "15", new: "16" }, { at: 1523734, old: "0f04", new: "f402" }, { at: 1523756, old: "12", new: "13" }, { at: 1523774, old: "12", new: "13" }, { at: 1523802, old: "13", new: "14" }, { at: 1523820, old: "13", new: "14" }, { at: 1523848, old: "14", new: "15" }, { at: 1523866, old: "14", new: "15" }, { at: 1523894, old: "15", new: "16" }, { at: 1523912, old: "15", new: "16" }, { at: 1523923, old: "5203", new: "3702" }, { at: 1523945, old: "12", new: "13" }, { at: 1523963, old: "12", new: "13" }, { at: 1523991, old: "13", new: "14" }, { at: 1524009, old: "13", new: "14" }, { at: 1524037, old: "14", new: "15" }, { at: 1524055, old: "14", new: "15" }, { at: 1524083, old: "15", new: "16" }, { at: 1524101, old: "15", new: "16" }, { at: 1524112, old: "9502", new: "7a01" }, { at: 1524134, old: "12", new: "13" }, { at: 1524152, old: "12", new: "13" }, { at: 1524180, old: "13", new: "14" }, { at: 1524198, old: "13", new: "14" }, { at: 1524226, old: "14", new: "15" }, { at: 1524244, old: "14", new: "15" }, { at: 1524272, old: "15", new: "16" }, { at: 1524290, old: "15", new: "16" }, { at: 1524301, old: "d801", new: "bd00" }, { at: 1524323, old: "12", new: "13" }, { at: 1524341, old: "12", new: "13" }, { at: 1524369, old: "13", new: "14" }, { at: 1524387, old: "13", new: "14" }, { at: 1524415, old: "14", new: "15" }, { at: 1524433, old: "14", new: "15" }, { at: 1524461, old: "15", new: "16" }, { at: 1524479, old: "15", new: "16" }, { at: 1524490, old: "1b0100008d8424100100008d4c241050516a006a0068b0439c00e8d6093d0083c4148d9424100100008d44241068730100005250e8ed8d39005068e870980068d024ae00e84c093d006a0068d024ae0068e0709800e82c3f0700c705347ab60000000000668b4f406a00516a016a056a006a0b6a1a6a1256e8d95d110083c4486a006aff6aff6aff6a006a1256e8245e1100668b57406a00526a026a006a006a0b6a1c6a1356e8ab5d110083c4406a006aff6aff6aff6a006a1356e8f65d110066", new: "00000000668b47406a00506a026a026a006a0a6a1d6a0f56e8395e11006a006aff6aff6aff6a006a0f56e8875e110083c440668b47406a00506a026a026a016a006a186a1956e80b5e11006a006aff6aff6aff6a006a1956e8595e110083c440668b47406a00506a026a026a016a026a076a1f56e8dd5d11006a006aff6aff6aff6a006a1f56e82b5e110083c440668b47406a00506a026a026a016a036a046a2256e8af5d11006a006aff6aff6aff6a006a2256e8fd5d110083c440e95e000000" }, { at: 1524700, old: "14", new: "15" }, { at: 1524721, old: "14", new: "15" }, { at: 1524746, old: "15", new: "16" }, { at: 1524767, old: "15", new: "16" }, { at: 1524795, old: "16", new: "17" }, { at: 1524813, old: "16", new: "17" }, { at: 1524834, old: "16", new: "17" }, { at: 1524852, old: "16", new: "17" }, { at: 1524870, old: "16", new: "17" }, { at: 1524898, old: "17", new: "18" }, { at: 1524916, old: "17", new: "18" }, { at: 1524937, old: "17", new: "18" }, { at: 1524955, old: "17", new: "18" }, { at: 1524973, old: "17", new: "18" }, { at: 1525001, old: "18", new: "1a" }, { at: 1525019, old: "18", new: "1a" }, { at: 1525040, old: "18", new: "1a" }, { at: 1525058, old: "18", new: "1a" }, { at: 1525076, old: "18", new: "1a" }, { at: 1525104, old: "19", new: "1b" }, { at: 1525122, old: "19", new: "1b" }, { at: 1525143, old: "19", new: "1b" }, { at: 1525161, old: "19", new: "1b" }, { at: 1525179, old: "19", new: "1b" }, { at: 1525207, old: "1a", new: "1c" }, { at: 1525225, old: "1a", new: "1c" }, { at: 1525246, old: "1a", new: "1c" }, { at: 1525264, old: "1a", new: "1c" }, { at: 1525282, old: "1a", new: "1c" }, { at: 1525310, old: "1b", new: "1d" }, { at: 1525328, old: "1b", new: "1d" }, { at: 1525349, old: "1b", new: "1d" }, { at: 1525367, old: "1b", new: "1d" }, { at: 1525385, old: "1b", new: "1d" }, { at: 1525413, old: "1c", new: "1e" }, { at: 1525431, old: "1c", new: "1e" }, { at: 1525452, old: "1c", new: "1e" }, { at: 1525470, old: "1c", new: "1e" }, { at: 1525488, old: "1c", new: "1e" }, { at: 1525516, old: "1d", new: "20" }, { at: 1525534, old: "1d", new: "20" }, { at: 1525555, old: "1d", new: "20" }, { at: 1525573, old: "1d", new: "20" }, { at: 1525591, old: "1d", new: "20" }, { at: 1525619, old: "1e", new: "21" }, { at: 1525637, old: "1e", new: "21" }, { at: 1525658, old: "1e", new: "21" }, { at: 1525676, old: "1e", new: "21" }, { at: 1525694, old: "1e", new: "21" }, { at: 1525722, old: "1f", new: "23" }, { at: 1525740, old: "1f", new: "23" }, { at: 1525761, old: "1f", new: "23" }, { at: 1525779, old: "1f", new: "23" }, { at: 1525797, old: "1f", new: "23" }, { at: 1525825, old: "20", new: "24" }, { at: 1525843, old: "20", new: "24" }, { at: 1525871, old: "21", new: "25" }, { at: 1525889, old: "21", new: "25" }, { at: 1525917, old: "22", new: "26" }, { at: 1525935, old: "22", new: "26" }, { at: 1525956, old: "22", new: "26" }, { at: 1525974, old: "22", new: "26" }, { at: 1525992, old: "22", new: "26" }, { at: 1526020, old: "23", new: "27" }, { at: 1526038, old: "23", new: "27" }, { at: 1526059, old: "23", new: "27" }, { at: 1526077, old: "23", new: "27" }, { at: 1526095, old: "23", new: "27" }, { at: 1526123, old: "24", new: "28" }, { at: 1526141, old: "24", new: "28" }, { at: 1526162, old: "24", new: "28" }, { at: 1526180, old: "24", new: "28" }, { at: 1526198, old: "24", new: "28" }, { at: 1526226, old: "25", new: "29" }, { at: 1526244, old: "25", new: "29" }, { at: 1526316, old: "9c04", new: "1205" }, { at: 1526326, old: "14", new: "16" }] };
var Germany = { tiers: [[["German First Division", 18, 18]], [["German Second Division", 18, 20]], [["German Regional Division North", 18, 18], ["German Regional Division South", 18, 18]]], lower: ["A Lower Division"], season: "1981-82", bytes: [{ at: 1959430, old: "a208000066c70022", new: "a609000066c70026" }, { at: 1959563, old: "668b47406a00506a016a066a006a066a1e6a0056e8bcba0a006a006a016a026a006a006a0056e80abb0a0083c4406a006a016a026a046a016a0056e8f5ba0a006a006a016a026a046a026a0056e8e3ba0a006a006aff6aff6aff6a036a0056e8d1ba0a00668b4f4083c4546a00516a016a066a006a076a066a0156e855ba0a006a006a016a026a006a006a0156e8a3ba0a0083c4406a006a016a026a046a016a0156e88eba0a006a006a016a026a046a026a0156e87cba0a006a006aff6aff6aff6a036a0156e86aba0a00668b574083c4546a00526a016a066a006a076a0d6a0256e8eeb90a006a006a016a026a006a006a0256e83cba0a0083c4406a006a016a026a046a016a0256e827ba0a006a006a016a026a046a026a0256e815ba0a006a006aff6aff6aff6a036a0256e803ba0a00668b474083c4546a00506a016a066a006a076a146a0356e887b90a006a006a016a026a046a006a0356e8d5b90a0083c4406a006a016a026a046a016a0356e8c0b90a006a006aff6aff6aff6a026a0356e8aeb90a00668b4f406a00516a026a026a006a086a066a0456e835b90a0083c45c6a006aff6aff6aff6a006a0456e880b90a00668b57406a00526a016a066a006a086a0a6a0556e807b90a0083c4406a006a016a026a006a006a0556e852b90a006a006aff6aff6aff6a016a0556e840b90a00668b47406a00506a016a066a006a086a116a0656e8c7b80a0083c45c6a006a016a026a006a006a0656e812b90a006a006a016a026a046a016a0656e800b90a006a006a016a026a046a026a0656e8eeb80a0083c4546a006aff6aff6aff6a036a0656e8d9b80a00668b4f406a00516a016a066a006a086a186a0756e860b80a0083c4406a006a016a026a006a006a0756e8abb80a006a006a016a026a046a016a0756e899b80a006a006a016a026a046a026a0756e887b80a0083c4546a006aff6aff6aff6a036a0756e872b80a00668b57406a00526a016a066a006a096a016a0856e8f9b70a0083c4406a006a016a026a006a006a0856e844b80a006a006a016a026a046a016a0856e832b80a006a006a016a026a046a026a0856e820b80a0083c4546a006aff6aff6aff6a036a0856e80bb80a00668b47406a00506a016a066a006a096a0f6a0956e892b70a0083c4406a006a016a026a006a006a0956e8ddb70a006a006a016a026a046a016a0956e8cbb70a006a006a016a026a046a026a0956e8b9b70a0083c4546a006aff6aff6aff6a036a0956e8a4b70a00668b4f406a00516a016a066a006a096a166a0a56e82bb70a0083c4406a006a016a026a006a006a0a56e876b70a006a006a016a026a046a016a0a56e864b70a006a006a016a026a046a026a0a56e852b70a0083c4546a006aff6aff6aff6a036a0a56e83db70a00668b57406a00526a016a066a006a096a1d6a0b56e8c4b60a0083c4406a006a016a026a006a006a0b56e80fb70a006a006a", new: "68f9e65d008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e897ba0a0083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8d2ba0a0083c41ceb9d59e99c0b0000001e060006014000000201004001040201004002040201004003ffffff000106070006014100000201004101040201004102040201004103ffffff00020d070006014200000201004201040201004202040201004203ffffff000314070006014300000201004301040201004302040201004303ffffff000406080002024400ffffff00050a080006014500000201004501040201004502040201004503ffffff000611080006014600000201004601040201004602040201004603ffffff000718080006014700000201004701040201004702040201004703ffffff000801090006014800000201004801040201004802040201004803ffffff00090f090006014900000201004901040201004902040201004903ffffff000a16090006014a00000201004a01040201004a02040201004a03ffffff000b1d090006014b00000201004b01040201004b02040201004b03ffffff000c050a0006014c00000201004c01040201004c02040201004c03ffffff000d0c0a0006014d00000201004d01040201004d02040201004d03ffffff000e130a0006014e00000201004e01040201004e02040201004e03ffffff000f1a0a0006014f00000201004f01040201004f02040201004f03ffffff0010030b0006015000000201005001040201005002040201005003ffffff00110a0b0006015100040201005101040201005102ffffff00120d0b0002025200ffffff0013110b0006015300ffffff00140e000106015400ffffff001515000106015500ffffff00161c000106015600ffffff001704010106015700000201005701040201005702040201005703ffffff00180b010106015800000201005801040201005802040201005803ffffff001912010106015900000201005901040201005902040201005903ffffff001a15010102025a00ffffff001b19010106015b00000201005b01040201005b02040201005b03ffffff001c04020106015c00000201005c01040201005c02040201005c03ffffff001d0b020106015d00000201005d01040201005d02040201005d03ffffff001e12020106015e00000201005e01040201005e02040201005e03ffffff001f19020106015f00ffffff002001030106016000000201006001040201006002040201006003ffffff002108030106016100000201006101040201006102040201006103ffffff00220f030106016200000201006201040201006202040201006203ffffff002316030106016300000201006301040201006302040201006303ffffff00241d030106016400ffffff002506040106016500ffffff00ff" }, { at: 1962684, old: "26", new: "9c" }, { at: 1962694, old: "12", new: "14" }] };
var Greece = { tiers: [[["Greek National A Division", 16, 18, 14]], [["Greek National B Division", 16, 20, 14]]], lower: ["Greek Lower Division"], bytes: [{ at: 2005857, old: "10", new: "06" }, { at: 2005896, old: "10", new: "06" }, { at: 2008838, old: "9a06000066c7001a", new: "a208000066c70022" }, { at: 2008917, old: "668b47406a00506a016a066a006a086a116a0056e8f2f909006a006aff6aff6aff6a006a0056e840fa0900668b4f4083c4406a00516a016a066a006a086a186a0156e8c4f909006a006aff6aff6aff6a006a0156e812fa0900668b574083c4406a00526a016a066a006a096a016a0256e896f909006a006aff6aff6aff6a006a0256e8e4f90900668b474083c4406a00506a016a066a006a096a0f6a0356e868f909006a006aff6aff6aff6a006a0356e8b6f9090083c4406a00668b4f40516a016a066a006a096a166a0456e83af909006a006aff6aff6aff6a006a0456e888f90900668b574083c4406a00526a016a066a006a096a1d6a0556e80cf909006a006aff6aff6aff6a006a0556e85af90900668b474083c4406a00506a016a066a006a0a6a056a0656e8def809006a006aff6aff6aff6a006a0656e82cf90900668b4f4083c4406a00516a016a066a006a0a6a0c6a0756e8b0f809006a006aff6aff6aff6a006a0756e8fef80900668b574083c4406a00526a016a066a006a0a6a136a0856e882f809006a006aff6aff6aff6a006a0856e8d0f80900668b474083c4406a00506a016a066a006a0a6a1a6a0956e854f809006a006aff6aff6aff6a006a0956e8a2f80900668b4f4083c4406a00516a016a066a006a0b6a036a0a56e826f809006a006aff6aff6aff6a006a0a56e874f80900668b574083c4406a00526a016a066a00", new: "68c3a75e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8cdf9090083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e808fa090083c41ceb9d59e93e040000001b070006014000ffffff00010a080006014100ffffff000211080006014200ffffff000318080006014300ffffff000401090006014400ffffff00050f090006014500ffffff000616090006014600ffffff00071d090006014700ffffff0008050a0006014800ffffff00090c0a0006014900ffffff000a130a0006014a00ffffff000b1a0a0006014b00ffffff000c030b0006014c00ffffff000d0a0b0006014d00ffffff000e110b0006014e00ffffff000f180b0006014f00ffffff001007000106015000ffffff00110e000106015100ffffff001215000106015200ffffff00131c000106015300ffffff001404010106015400ffffff00150b010106015500ffffff001612010106015600ffffff001719010106015700ffffff001804020106015800ffffff00190b020106015900ffffff001a12020106015a00ffffff001b19020106015b00ffffff001c01030106015c00ffffff001d08030106015d00ffffff001e0f030106015e00ffffff001f16030106015f00ffffff00201d030106016000ffffff002106040106016100ffffff00ff" }, { at: 2010476, old: "3a03", new: "2604" }, { at: 2010486, old: "0e", new: "12" }, { at: 2012582, old: "9e07000066c7001e", new: "a609000066c70026" }, { at: 2012660, old: "668b47406a00506a016a056a006a086a106a0056e853eb09006a006aff6aff6aff6a006a0056e8a1eb0900668b4f4083c4406a00516a016a056a006a086a176a0156e825eb09006a006aff6aff6aff6a006a0156e873eb0900668b574083c4406a00526a016a056a006a086a1e6a0256e8f7ea09006a006aff6aff6aff6a006a0256e845eb0900668b474083c4406a00506a016a056a006a096a076a0356e8c9ea09006a006aff6aff6aff6a006a0356e817eb090083c4406a00668b4f40516a016a056a006a096a0e6a0456e89bea09006a006aff6aff6aff6a006a0456e8e9ea0900668b574083c4406a00526a016a056a006a096a156a0556e86dea09006a006aff6aff6aff6a006a0556e8bbea0900668b474083c4406a00506a016a056a006a096a1c6a0656e83fea09006a006aff6aff6aff6a006a0656e88dea0900668b4f4083c4406a00516a016a056a006a0a6a046a0756e811ea09006a006aff6aff6aff6a006a0756e85fea0900668b574083c4406a00526a016a056a006a0a6a0b6a0856e8e3e909006a006aff6aff6aff6a006a0856e831ea0900668b474083c4406a00506a016a056a006a0a6a126a0956e8b5e909006a006aff6aff6aff6a006a0956e803ea0900668b4f4083c4406a00516a016a056a006a0a6a196a0a56e887e909006a006aff6aff6aff6a006a0a56e8d5e90900668b574083c4406a00526a016a056a006a0b6a026a0b56e859e909006a006aff6aff6aff6a006a0b56e8a7e90900668b474083c4406a00506a016a056a006a0b", new: "6862b65e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e82eeb090083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e869eb090083c41ceb9d59e9f60400000013070005014000ffffff00011a070005014100ffffff000202080005014200ffffff000309080005014300ffffff000410080005014400ffffff000517080005014500ffffff00061e080005014600ffffff000707090005014700ffffff00080e090005014800ffffff000915090005014900ffffff000a1c090005014a00ffffff000b040a0005014b00ffffff000c0b0a0005014c00ffffff000d120a0005014d00ffffff000e190a0005014e00ffffff000f020b0005014f00ffffff0010090b0005015000ffffff0011100b0005015100ffffff0012170b0005015200ffffff00131e0b0005015300ffffff001406000105015400ffffff00150d000105015500ffffff001614000105015600ffffff00171b000105015700ffffff001803010105015800ffffff00190a010105015900ffffff001a11010105015a00ffffff001b18010105015b00ffffff001c03020105015c00ffffff001d0a020105015d00ffffff001e11020105015e00ffffff001f18020105015f00ffffff00201f020105016000ffffff002107030105016100ffffff00220e030105016200ffffff002315030105016300ffffff00241c030105016400ffffff002505040105016500ffffff00ff" }, { at: 2014396, old: "3a03", new: "9c04" }, { at: 2014406, old: "0e", new: "14" }, { at: 4359105, old: "0e", new: "12" }, { at: 4359119, old: "0e", new: "14" }] };
var Italy = { tiers: [[["Italian Serie A", 18, 16]], [["Italian Serie B", 20, 20]], [["Italian Serie C1/A", 18, 18], ["Italian Serie C1/B", 18, 18]], [["Italian Serie C2/A", 18, 18], ["Italian Serie C2/B", 18, 18], ["Italian Serie C2/C", 18, 18]]], lower: ["Italian Serie D"], bytes: [{ at: 2358042, old: "05", new: "06" }, { at: 2361833, old: "a208000066c70022", new: "9e07000066c7001e" }, { at: 2361910, old: "668b474053506a016a06536a076a1c5356e814970400536a026a026a06535356e86597040083c440536a026a026a056a015356e852970400536aff6aff6aff6a025356e842970400668b4f4053516a016a06536a086a096a0156e8cb96040083c45c536a026a026a06536a0156e818970400536a026a026a056a016a0156e807970400536aff6aff6aff6a026a0156e8f6960400668b574083c45453526a016a06536a086a106a0256e87c960400536a026a026a06536a0256e8cc96040083c440536a026a026a056a016a0256e8b8960400536aff6aff6aff6a026a0256e8a7960400668b474053506a016a06536a086a176a0356e83096040083c45c536a026a026a06536a0356e87d960400536a026a026a056a016a0356e86c960400536aff6aff6aff6a026a0356e85b960400668b4f4083c45453516a016a06536a086a1e6a0456e8e1950400536a026a026a06536a0456e83196040083c440536a026a026a056a016a0456e81d960400536aff6aff6aff6a026a0456e80c960400668b574053526a016a06536a096a0a6a0556e89595040083c45c536a026a026a06536a0556e8e2950400536a026a026a056a016a0556e8d1950400536aff6aff6aff6a026a0556e8c0950400668b474083c45453506a016a06536a096a0e6a0656e846950400536a026a026a06536a0656e89695040083c440536a026a026a056a016a0656e882950400536aff6aff6aff6a026a0656e871950400668b4f4053516a016a06536a096a156a0756e8fa94040083c45c536a026a026a06536a0756e847950400536a026a026a056a016a0756e836950400536aff6aff6aff6a026a0756e825950400668b574083c45453526a016a06536a096a1c6a0856e8ab940400536a026a026a06536a0856e8fb94040083c440536a026a026a056a016a0856e8e7940400536aff6aff6aff6a026a0856e8d6940400668b474053506a016a06536a0a6a046a0956e85f94040083c45c536a026a026a06536a0956e8ac940400536a026a026a056a016a0956e89b940400536aff6aff6aff6a026a0956e88a940400668b4f4083c45453516a016a06536a", new: "68a40a64008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8ec96040083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e82797040083c41ceb9d59e9130900000009080006014000060202004001050202004002ffffff000110080006014100060202004101050202004102ffffff000217080006014200060202004201050202004202ffffff00031e080006014300060202004301050202004302ffffff00040e090006014400060202004401050202004402ffffff000515090006014500060202004501050202004502ffffff00061c090006014600060202004601050202004602ffffff0007040a0006014700060202004701050202004702ffffff0008120a0006014800060202004801050202004802ffffff0009190a0006014900060202004901050202004902ffffff000a020b0006014a00060202004a01050202004a02ffffff000b090b0006014b00060202004b01050202004b02ffffff000c100b0006014c00060202004c01050202004c02ffffff000d0d000106014d00060202004d01050202004d02ffffff000e14000106014e00060202004e01050202004e02ffffff000f1b000106014f00060202004f01050202004f02ffffff001003010106015000060202005001050202005002ffffff00110a010106015100060202005101050202005102ffffff001211010106015200060202005201050202005202ffffff001318010106015300060202005301050202005302ffffff001403020106015400060202005401050202005402ffffff00150a020106015500060202005501050202005502ffffff001611020106015600060202005601050202005602ffffff001718020106015700060202005701050202005702ffffff001807030106015800060202005801050202005802ffffff00190e030106015900060202005901050202005902ffffff001a15030106015a00ffffff001b1c030106015b00ffffff001c05040106015c00ffffff001d0c040106015d00ffffff00ff" }, { at: 2364700, old: "2604", new: "b003" }, { at: 2364710, old: "12", new: "10" }, { at: 2370160, old: "6a", new: "c3" }] };
var Croatia = { tiers: [[["Croatian First Division", 16, 18]], [["Croatian Second Division North", 16, 16], ["Croatian Second Division South", 16, 16]], [["Croatian Third Division North", null, null], ["Croatian Third Division South", null, null], ["Croatian Third Division East", null, null], ["Croatian Third Division West", null, null], ["Croatian Third Division Central", null, null]]], lower: ["Croatian Lower Division"], bytes: [{ at: 1130777, old: "9e07000066c7001e", new: "a208000066c70022" }, { at: 1130853, old: "668b474053506a016a05536a066a185356e8e55f1700536aff6aff6aff535356e836601700668b4f4083c44053516a016a05536a066a1f6a0156e8bc5f1700536aff6aff6aff536a0156e80c601700668b574083c44053526a016a05536a076a1c6a0256e8925f1700536aff6aff6aff536a0256e8e25f1700668b474083c44053506a026a01536a086a076a0356e8685f1700536aff6aff6aff536a0356e8b85f170083c44053668b4f40516a016a05536a086a0b6a0456e83e5f1700536aff6aff6aff536a0456e88e5f1700668b574083c44053526a016a05536a086a126a0556e8145f1700536aff6aff6aff536a0556e8645f1700668b474083c44053506a016a05536a086a196a0656e8ea5e1700536aff6aff6aff536a0656e83a5f1700668b4f4083c44053516a016a05536a096a026a0756e8c05e1700536aff6aff6aff536a0756e8105f1700668b574083c44053526a026a01536a096a0c6a0856e8965e1700536aff6aff6aff536a0856e8e65e1700668b474083c44053506a016a05536a096a106a0956e86c5e1700536aff6aff6aff536a0956e8bc5e1700668b4f4083c44053516a016a05536a096a176a0a56e8425e1700536aff6aff6aff536a0a56e8925e1700668b574083c44053526a016a05536a096a1e6a0b56e8185e1700536aff6aff6aff536a0b56e8685e1700668b474083c44053506a016a05536a0a6a066a0c", new: "68d34151008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bd5f170083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f85f170083c41ceb9d59e9890400000018060005014000ffffff00011f060005014100ffffff000207070005014200ffffff00030e070005014300ffffff000415070005014400ffffff00051c070005014500ffffff000607080001024600ffffff00070b080005014700ffffff000812080005014800ffffff000919080005014900ffffff000a02090005014a00ffffff000b0c090001024b00ffffff000c10090005014c00ffffff000d17090005014d00ffffff000e1e090005014e00ffffff000f060a0005014f00ffffff0010140a0005015000ffffff00111b0a0005015100ffffff0012040b0005015200ffffff00130b0b0005015300ffffff0014120b0005015400ffffff001512010105015500ffffff001615010101025600ffffff001719010105015700ffffff001804020105015800ffffff00190b020105015900ffffff001a12020105015a00ffffff001b19020105015b00ffffff001c01030105015c00ffffff001d08030105015d00ffffff001e0f030105015e00ffffff001f16030105015f00ffffff00201d030105016000ffffff002106040105016100ffffff00ff" }, { at: 1132476, old: "b003", new: "2604" }, { at: 1132486, old: "10", new: "12" }, { at: 1145966, old: "548b008b0da8f89c003bc174083b05acf89c0075408b8fa70000006a32892c318b97a7000000c64432", new: "498b0081feb40000007d3f3b05a8f89c0074083b05acf89c00752f8b8fa70000006a32892c31c64431" }, { at: 1146028, old: "4c24148b155c23ae008b1d5023ae004183c606894c2414", new: "155c23ae00ff44241483c6069090909090909090909090" }] };
var Russia = { tiers: [[["Russian Premier Division", 16, 18]], [["Russian First Division", 18, 24]], [["Russian Second Division - West", null, null], ["Russian Second Division - Central", null, null], ["Russian Second Division - South", null, null], ["Russian Second Division - East", null, null], ["Russian Second Division - Volga", null, null], ["Russian Second Division - Ural", null, null]]], lower: ["Russian Lower Division"], bytes: [{ at: 4103107, old: "20", new: "1e" }, { at: 4103135, old: "c5", new: "b9" }, { at: 4103150, old: "c4", new: "b8" }, { at: 4103172, old: "c4", new: "b8" }, { at: 4103218, old: "20", new: "1e" }, { at: 4103239, old: "20", new: "1e" }, { at: 4103269, old: "c5", new: "b9" }, { at: 4103285, old: "0ec681c4", new: "06c681b8" }, { at: 4104790, old: "2409000066c70024", new: "ae0b000066c7002e" }, { at: 4104923, old: "668b47406a00506a016a066a006a036a016a0056e86cfee9ff668b4f406a00516a016a056a006a036a076a0156e853fee9ff668b574083c4486a00526a016a056a006a036a0e6a0256e837fee9ff668b47406a00506a026a046a006a036a146a0356e81efee9ff668b4f4083c4486a00516a026a036a006a036a1a6a0456e802fee9ff668b57406a00526a026a026a006a046a026a0556e8e9fde9ff668b474083c4486a00506a026a016a006a046a086a0656e8cdfde9ff6a00668b4f40516a026a006a006a046a0e6a0756e8b4fde9ff668b574083c4486a00526a016a066a006a046a146a0856e898fde9ff668b47406a00506a016a056a006a046a1a6a0956e87ffde9ff668b4f4083c4486a00516a026a046a006a056a016a0a56e863fde9ff668b57406a00526a026a036a006a056a076a0b56e84afde9ff668b474083c4486a00506a026a026a006a056a0d6a0c56e82efde9ff668b4f406a00516a026a016a006a056a136a0d56e815fde9ff83c4486a00668b5740526a026a006a006a056a196a0e56e8f9fce9ff668b47406a00506a026a026a006a066a046a0f56e8e0fce9ff668b4f4083c4486a00516a026a016a006a066a0a6a1056e8c4fce9ff668b57406a00526a016a056a006a066a0e6a1156e8abfce9ff668b474083c4486a00506a026a026a006a066a196a1256e88ffce9ff668b4f406a00516a026a016a006a066a1f6a1356e876fce9ff668b574083c4486a00526a026a006a006a076a066a1456e85afce9ff668b47406a00506a016a066a006a076a0c6a1556e841fce9ff668b4f4083c4486a00516a016a056a006a076a126a1656e825fce9ff668b57406a00526a026a046a006a076a186a1756e80cfce9ff668b474083c4486a00506a026a036a006a076a1e6a1856e8f0fbe9ff668b", new: "6849a37e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e847fee9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e882fee9ff83c41ceb9d59e969030000001f020005014000ffffff000107030005014100ffffff00020b030002024200ffffff00030e030005014300ffffff000412030002024400ffffff000515030005014500ffffff00061c030005014600ffffff000702040002024700ffffff000805040005014800ffffff000909040002024900ffffff000a0c040005014a00ffffff000b10040002024b00ffffff000c13040005014c00ffffff000d1a040005014d00ffffff000e1e040002024e00ffffff000f02050005014f00ffffff001006050002025000ffffff001109050005015100ffffff001210050005015200ffffff001314050002025300ffffff001417050005015400ffffff00151b050002025500ffffff00161e050005015600ffffff001707060005015700ffffff00180b060002025800ffffff00190e060005015900ffffff001a15060005015a00ffffff001b19060002025b00ffffff001c1c060005015c00ffffff001d04070005015d00ffffff001e08070002025e00ffffff001f0b070005015f00ffffff002012070005016000ffffff002116070002026100ffffff002219070005016200ffffff002301080005016300ffffff002408080005016400ffffff00250c080002026500ffffff00260f080005016600ffffff002716080005016700ffffff00281d080005016800ffffff002906090005016900ffffff002a0d090005016a00ffffff002b14090005016b00ffffff002c1b090005016c00ffffff002d030a0005016d00ffffff00ff" }, { at: 4105933, old: "2604", new: "8805" }, { at: 4105943, old: "12", new: "18" }, { at: 4106111, old: "12", new: "18" }, { at: 4107657, old: "9e07000066c7001e", new: "a208000066c70022" }, { at: 4107889, old: "668b4e4053516a016a05536a026a195357e8d9f2e9ff668b564053526a016a05536a036a016a0157e8c2f2e9ff668b464083c44853506a016a05536a036a086a0257e8a8f2e9ff668b4e4053516a026a02536a036a0c6a0357e891f2e9ff668b564083c44853526a016a05536a036a0f6a0457e877f2e9ff668b464053506a016a05536a036a166a0557e860f2e9ff668b4e4083c44853516a026a02536a036a1a6a0657e846f2e9ff53668b5640526a016a06536a036a1e6a0757e82ff2e9ff668b464083c44853506a016a06536a046a076a0857e815f2e9ff668b4e4053516a016a05536a046a0d6a0957e8fef1e9ff668b564083c44853526a026a02536a046a116a0a57e8e4f1e9ff668b464053506a016a05536a046a146a0b57e8cdf1e9ff668b4e4083c44853516a016a06536a046a1c6a0c57e8b3f1e9ff668b564053526a026a02536a046a1f6a0d57e89cf1e9ff83c44853668b4640506a016a05536a066a166a0e57e882f1e9ff668b4e4053516a016a05536a066a1d6a0f57e86bf1e9ff668b564083c44853526a016a05536a076a056a1057e851f1e9ff668b464053506a026a02536a076a096a1157e83af1e9ff668b4e4083c44853516a016a06536a076a0d6a1257e820f1e9ff668b564053526a016a05536a076a136a1357e809f1e9ff668b464083c44853506a016a06536a076a1b6a1457e8eff0e9ff668b4e4053516a", new: "68dfae7e008b0c240fbe0185c0785983042406a840752c6a000fbf5640520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525057e8b1f2e9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525057e8ecf2e9ff83c41ceb9d59e9e50500000019020005014000ffffff000101030005014100ffffff000208030005014200ffffff00030c030002024300ffffff00040f030005014400ffffff000516030005014500ffffff00061a030002024600ffffff00071e030006014700ffffff000807040006014800ffffff00090d040005014900ffffff000a11040002024a00ffffff000b14040005014b00ffffff000c1c040006014c00ffffff000d1f040002024d00ffffff000e16060005014e00ffffff000f1d060005014f00ffffff001002070002025000ffffff001105070005015100ffffff001209070002025200ffffff00130d070006015300ffffff001410070002025400ffffff001513070005015500ffffff00161b070006015600ffffff00171e070002025700ffffff001806080002025800ffffff001914080002025900ffffff001a17080005015a00ffffff001b01090006015b00ffffff001c0e090005015c00ffffff001d12090002025d00ffffff001e15090005015e00ffffff001f1c090005015f00ffffff0020050a0006016000ffffff00210c0a0006016100ffffff00ff" }, { at: 4108654, old: "668b564053526a016a05536a026a195357e8dcefe9ff668b464053506a016a05536a036a016a0157e8c5efe9ff668b4e4083c44853516a016a05536a036a086a0257e8abefe9ff668b564053526a016a05536a036a0f6a0357e894efe9ff668b464083c44853506a016a05536a036a166a0457e87aefe9ff668b4e4053516a016a06536a036a1e6a0557e863efe9ff668b564083c44853526a016a06536a046a076a0657e849efe9ff53668b4640506a016a05536a046a0d6a0757e832efe9ff668b4e4083c44853516a026a02536a046a116a0857e818efe9ff668b564053526a016a06536a046a1a6a0957e801efe9ff668b464083c44853506a026a03536a056a086a0a57e8e7eee9ff668b4e4053516a0253536a056a0c6a0b57e8d1eee9ff668b564083c44853526a016a06536a056a126a0c57e8b7eee9ff668b464053506a016a06536a056a176a0d57e8a0eee9ff83c44853668b4e40516a026a01536a056a1b6a0e57e886eee9ff668b564053526a016a05536a066a086a0f57e86feee9ff668b464083c44853506a016a05536a066a0f6a1057e855eee9ff668b4e4053516a016a05536a066a166a1157e83eeee9ff668b564083c44853526a016a05536a066a1d6a1257e824eee9ff668b464053506a016a05536a076a056a1357e80deee9ff668b4e4083c44853516a016a06536a076a0d6a1457e8f3ede9ff668b564053526a01", new: "68dcb17e008b0c240fbe0185c0785983042406a840752c6a000fbf5640520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525057e8b4efe9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525057e8efefe9ff83c41ceb9d59e9e80200000019020005014000ffffff000101030005014100ffffff000208030005014200ffffff00030f030005014300ffffff000416030005014400ffffff00051e030006014500ffffff000607040006014600ffffff00070d040005014700ffffff000811040002024800ffffff00091a040006014900ffffff000a08050003024a00ffffff000b0c050000024b00ffffff000c11050005014c00ffffff000d18050005014d00ffffff000e1c050002024e00ffffff000f08060005014f00ffffff00100f060005015000ffffff001116060005015100ffffff00121a060002025200ffffff00131d060005015300ffffff001405070005015400ffffff001509070002025500ffffff00160d070006015600ffffff001713070005015700ffffff00181b070006015800ffffff00191e070002025900ffffff001a06080002025a00ffffff001b17080005015b00ffffff001c01090006015c00ffffff001d0e090005015d00ffffff001e12090002025e00ffffff001f15090005015f00ffffff0020050a0006016000ffffff00210c0a0006016100ffffff00ff" }, { at: 4109852, old: "b003", new: "2604" }, { at: 4109862, old: "10", new: "12" }] };
var sizesdata_default = { England, Germany, Greece, Italy, Croatia, Russia };

// ../CM0102-Tools-Core/src/db/freesizes.json
var freesizes_exports = {};
__export(freesizes_exports, {
  "Belgian First Division": () => Belgian_First_Division,
  "Belgian Second Division": () => Belgian_Second_Division,
  "Croatian First Division": () => Croatian_First_Division,
  "Croatian Second Division North": () => Croatian_Second_Division_North,
  "Croatian Second Division South": () => Croatian_Second_Division_South,
  "Danish First Division": () => Danish_First_Division,
  "Danish Premier Division": () => Danish_Premier_Division,
  "Danish Second Division": () => Danish_Second_Division,
  "Dutch First Division": () => Dutch_First_Division,
  "Dutch Premier Division": () => Dutch_Premier_Division,
  "English Conference": () => English_Conference,
  "English First Division": () => English_First_Division,
  "English Premier Division": () => English_Premier_Division,
  "English Second Division": () => English_Second_Division,
  "English Third Division": () => English_Third_Division,
  "French First Division": () => French_First_Division,
  "French Second Division": () => French_Second_Division,
  "German First Division": () => German_First_Division,
  "German Second Division": () => German_Second_Division,
  "Greek National A Division": () => Greek_National_A_Division,
  "Greek National B Division": () => Greek_National_B_Division,
  "Italian Serie A": () => Italian_Serie_A,
  "Japanese J-League 2": () => Japanese_J_League_2,
  "Northern Irish League First Division": () => Northern_Irish_League_First_Division,
  "Northern Irish League Premier Division": () => Northern_Irish_League_Premier_Division,
  "Portuguese Premier League": () => Portuguese_Premier_League,
  "Portuguese Second League": () => Portuguese_Second_League,
  "Russian First Division": () => Russian_First_Division,
  "Russian Premier Division": () => Russian_Premier_Division,
  "Scottish First Division": () => Scottish_First_Division,
  "Scottish Second Division": () => Scottish_Second_Division,
  "Scottish Third Division": () => Scottish_Third_Division,
  "Spanish First Division": () => Spanish_First_Division,
  "Spanish Second Division": () => Spanish_Second_Division,
  "Swedish Premier Division": () => Swedish_Premier_Division,
  "Turkish 2. Division Category A": () => Turkish_2__Division_Category_A,
  "Turkish Premier Division": () => Turkish_Premier_Division,
  default: () => freesizes_default
});
var Greek_National_A_Division = { clubs: 14, rounds: 26, roundsMem: 2008838, roundsAt: 2008845, tableMem: 2010476, clubsAt: 2010486, at: 2008917, code: "68c3a75e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8cdf9090083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e808fa090083c41ceb9d59e93e040000", min: 10, max: 24, old: "668b47406a00506a016a066a006a086a116a0056e8f2f909006a006aff6aff6aff6a006a0056e840fa0900668b4f4083c4406a00516a016a066a006a086a186a0156e8c4f909006a006aff6aff6aff6a006a0156e812fa0900668b574083c4406a00526a016a066a006a096a016a0256e896f909006a006aff6aff6aff6a006a0256e8e4f90900668b474083c4406a00506a016a066a006a096a0f6a0356e868f909006a006aff6aff6aff6a006a0356e8b6f9090083c4406a00668b4f40516a016a066a006a096a166a0456e83af909006a006aff6aff6aff6a006a0456e888f90900668b574083c4406a00526a016a066a006a096a1d6a0556e80cf909006a006aff6aff6aff6a006a0556e85af90900668b474083c4406a00506a016a066a006a0a6a056a0656e8def809006a006aff6aff6aff6a006a0656e82cf90900668b4f4083c4406a00516a016a066a006a0a6a0c6a0756e8b0f809006a006aff6aff6aff6a006a0756e8fef80900668b574083c4406a00526a016a066a006a0a6a136a0856e882f809006a006aff6aff6aff6a006a0856e8d0f80900668b474083c4406a00506a016a066a006a0a6a1a6a0956e854f809006a006aff6aff6aff6a006a0956e8a2f80900668b4f4083c4406a00516a016a066a006a0b6a036a0a56e826f809006a006aff6aff6aff6a006a0a56e874f80900668b574083c4406a00526a016a066a006a0b6a0a6a0b56e8f8f709006a006aff6aff6aff6a006a0b56e846f80900668b474083c4406a00506a016a066a006a0b6a116a0c56e8caf709006a006aff6aff6aff6a006a0c56e818f80900668b4f4083c4406a00516a016a066a016a006a1c6a0d56e89cf709006a006aff6aff6aff6a006a0d56e8eaf70900668b574083c4406a00526a016a066a016a016a046a0e", dates: { "10": "0f0800061d0800060d0900061b0900060a0a0006180a0006080b00060f0b00061a000106090101061701010609020106100201061e02010606030106140301061b03010604040106", "11": "0f0800061d0800060d0900061b0900060a0a0006180a0006010b0006080b00060f0b00061a000106020101060901010610010106170101060202010609020106100201061e02010606030106140301061b03010604040106", "12": "0f0800061d0800060d0900061b0900060a0a0006180a0006010b0006080b00060f0b00061a000106020101060901010610010106170101060202010609020106100201061e02010606030106140301061b03010604040106", "13": "0f080006160800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b00061a000106020101060901010610010106170101060202010609020106100201061e02010606030106140301061b03010604040106", "15": "0f08000612080002160800061d0800060d090006140900061b090006030a00060a0a0006110a0006140a0002180a0006010b0006080b00060f0b00061a0001061d000102020101060901010610010106170101060202010609020106100201061e02010606030106140301061b0301061e03010204040106", "16": "0f08000612080002160800061d0800060d090006140900061b090006030a00060a0a0006110a0006140a0002180a0006010b0006080b00060f0b00061a0001061d000102020101060901010610010106170101060202010609020106100201061e02010606030106140301061b0301061e03010204040106", "17": "0f08000612080002160800061d0800060d09000610090002140900061b090006030a00060a0a0006110a0006140a0002180a0006010b0006080b00060b0b00020f0b00061a0001061d000102020101060901010610010106130101021701010602020106090201060c020102100201061e02010606030106140301061b0301061e03010204040106", "18": "0f08000612080002160800061d0800060d09000610090002140900061b090006030a00060a0a0006110a0006140a0002180a0006010b0006080b00060b0b00020f0b00061a0001061d000102020101060901010610010106130101021701010602020106090201060c020102100201061e02010606030106140301061b0301061e03010204040106", "19": "0f0800061208000216080006190800021d080006020900020d09000610090002140900061b0900061e090002030a00060a0a0006110a0006140a0002180a0006010b0006080b00060b0b00020f0b00061a0001061d000102020101060901010610010106130101021701010602020106090201060c020102100201061e0201060203010206030106140301061b0301061e03010204040106", "20": "0f0800061208000216080006190800021d080006020900020d09000610090002140900061b0900061e090002030a00060a0a0006110a0006140a0002180a0006010b0006080b00060b0b00020f0b00061a0001061d000102020101060901010610010106130101021701010602020106090201060c020102100201061e0201060203010206030106140301061b0301061e03010204040106", "21": "190700061c07000201080006080800060f08000612080002160800061d080006020900020d09000610090002140900061b0900061e090002030a00060a0a00060d0a0002110a0006180a00061b0a0002010b0006080b00060b0b00020f0b00061a0001061d0001020201010609010106100101061301010217010106020201060502010209020106100201061a0201021e02010606030106140301061b0301061e03010204040106", "22": "190700061c07000201080006080800060f08000612080002160800061d080006020900020d09000610090002140900061b0900061e090002030a00060a0a00060d0a0002110a0006180a00061b0a0002010b0006080b00060b0b00020f0b00061a0001061d0001020201010609010106100101061301010217010106020201060502010209020106100201061a0201021e02010606030106140301061b0301061e03010204040106", "23": "190700061c0700020108000604080002080800060b0800020f0800061208000216080006190800021d080006020900020d09000610090002140900061b0900061e090002030a00060a0a00060d0a0002110a0006180a00061b0a0002010b0006080b00060b0b00020f0b00061a0001061d0001020201010609010106100101061301010217010106020201060502010209020106100201061a0201021e0201060603010609030102140301061b0301061e03010204040106", "24": "190700061c0700020108000604080002080800060b0800020f0800061208000216080006190800021d080006020900020d09000610090002140900061b0900061e090002030a00060a0a00060d0a0002110a0006180a00061b0a0002010b0006080b00060b0b00020f0b00061a0001061d0001020201010609010106100101061301010217010106020201060502010209020106100201061a0201021e0201060603010609030102140301061b0301061e03010204040106" } };
var Greek_National_B_Division = { clubs: 14, rounds: 30, roundsMem: 2012582, roundsAt: 2012589, tableMem: 2014396, clubsAt: 2014406, at: 2012660, code: "6862b65e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e82eeb090083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e869eb090083c41ceb9d59e9f6040000", min: 10, max: 24, old: "668b47406a00506a016a056a006a086a106a0056e853eb09006a006aff6aff6aff6a006a0056e8a1eb0900668b4f4083c4406a00516a016a056a006a086a176a0156e825eb09006a006aff6aff6aff6a006a0156e873eb0900668b574083c4406a00526a016a056a006a086a1e6a0256e8f7ea09006a006aff6aff6aff6a006a0256e845eb0900668b474083c4406a00506a016a056a006a096a076a0356e8c9ea09006a006aff6aff6aff6a006a0356e817eb090083c4406a00668b4f40516a016a056a006a096a0e6a0456e89bea09006a006aff6aff6aff6a006a0456e8e9ea0900668b574083c4406a00526a016a056a006a096a156a0556e86dea09006a006aff6aff6aff6a006a0556e8bbea0900668b474083c4406a00506a016a056a006a096a1c6a0656e83fea09006a006aff6aff6aff6a006a0656e88dea0900668b4f4083c4406a00516a016a056a006a0a6a046a0756e811ea09006a006aff6aff6aff6a006a0756e85fea0900668b574083c4406a00526a016a056a006a0a6a0b6a0856e8e3e909006a006aff6aff6aff6a006a0856e831ea0900668b474083c4406a00506a016a056a006a0a6a126a0956e8b5e909006a006aff6aff6aff6a006a0956e803ea0900668b4f4083c4406a00516a016a056a006a0a6a196a0a56e887e909006a006aff6aff6aff6a006a0a56e8d5e90900668b574083c4406a00526a016a056a006a0b6a026a0b56e859e909006a006aff6aff6aff6a006a0b56e8a7e90900668b474083c4406a00506a016a056a006a0b6a096a0c56e82be909006a006aff6aff6aff6a006a0c56e879e90900668b4f4083c4406a00516a016a056a006a0b6a106a0d56e8fde809006a006aff6aff6aff6a006a0d56e84be90900668b574083c4406a00526a016a056a016a006a066a0e", dates: { "10": "0e0800051c0800050c0900051a090005090a0005170a0005070b00050e0b00050400010512000105010101050f010105010201050f0201051d02010505030105130301051a030105", "11": "0e0800051c0800050c0900051a090005090a0005170a0005070b00050e0b0005040001051200010501010105080101050f0101051601010501020105080201050f020105160201051d02010505030105130301051a030105", "12": "0e0800051c0800050c0900051a090005090a0005170a0005070b00050e0b0005040001051200010501010105080101050f0101051601010501020105080201050f020105160201051d02010505030105130301051a030105", "13": "0e0800051c0800050c0900051a090005090a0005100a0005170a00051e0a0005070b00050e0b0005040001050b000105120001051900010501010105080101050f0101051601010501020105080201050f020105160201051d02010505030105130301051a030105", "15": "0e080005150800051c080005050900050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005040001050b000105120001051900010501010105080101050f0101051601010501020105080201050f020105160201051d02010505030105130301051a030105", "16": "0e080005150800051c080005050900050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005040001050b000105120001051900010501010105080101050f0101051601010501020105080201050f020105160201051d02010505030105130301051a030105", "17": "0e08000512080002150800051c080005050900050c090005130900051a090005020a0005090a00050d0a0002100a0005170a00051e0a0005070b00050e0b000504000105080001020b000105120001051900010501010105080101050f0101051601010501020105080201050f020105160201051d0201050503010513030105170301021a030105", "18": "0e08000512080002150800051c080005050900050c090005130900051a090005020a0005090a00050d0a0002100a0005170a00051e0a0005070b00050e0b000504000105080001020b000105120001051900010501010105080101050f0101051601010501020105080201050f020105160201051d0201050503010513030105170301021a030105", "19": "0e08000512080002150800051c080005050900050c09000510090002130900051a090005020a0005090a00050d0a0002100a0005170a00051e0a0005070b00050b0b00020e0b000504000105080001020b000105120001051900010501010105080101050f010105160101051a01010201020105080201050f020105160201051a0201021d0201050503010513030105170301021a030105", "20": "0e08000512080002150800051c080005050900050c09000510090002130900051a090005020a0005090a00050d0a0002100a0005170a00051e0a0005070b00050b0b00020e0b000504000105080001020b000105120001051900010501010105080101050f010105160101051a01010201020105080201050f020105160201051a0201021d0201050503010513030105170301021a030105", "21": "180700051c0700021f070005070800050e08000512080002150800051c080005050900050c09000510090002130900051a090005020a0005090a00050d0a0002100a0005170a00051e0a0005070b00050b0b00020e0b000504000105080001020b000105120001051900010501010105080101050c0101020f0101051601010501020105080201050f02010513020102160201051d0201050503010513030105170301021a030105", "22": "180700051c0700021f070005070800050e08000512080002150800051c080005050900050c09000510090002130900051a090005020a0005090a00050d0a0002100a0005170a00051e0a0005070b00050b0b00020e0b000504000105080001020b000105120001051900010501010105080101050c0101020f0101051601010501020105080201050f02010513020102160201051d0201050503010513030105170301021a030105", "23": "180700051c0700021f070005070800050e08000512080002150800051c08000502090002050900050c09000510090002130900051a0900051e090002020a0005090a00050d0a0002100a0005170a00051b0a00021e0a0005070b00050b0b00020e0b000504000105080001020b00010512000105160001021900010501010105080101050c0101020f0101051601010501020105080201050f02010513020102160201051d0201050503010513030105170301021a030105", "24": "180700051c0700021f070005070800050e08000512080002150800051c08000502090002050900050c09000510090002130900051a0900051e090002020a0005090a00050d0a0002100a0005170a00051b0a00021e0a0005070b00050b0b00020e0b000504000105080001020b00010512000105160001021900010501010105080101050c0101020f0101051601010501020105080201050f02010513020102160201051d0201050503010513030105170301021a030105" } };
var English_Premier_Division = { clubs: 20, rounds: 38, roundsMem: 1521302, roundsAt: 1521309, tableMem: 1526316, clubsAt: 1526326, at: 1521435, code: "68893757008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8076a110083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8426a110083c41ceb9d59e965120000", min: 20, max: 24, old: "668b47406a00506a016a056a006a076a136a0056e82c6a11006a006aff6aff6aff6a006a0056e87a6a1100668b4f4083c4406a00516a026a026a006a076a176a0156e8fe6911006a006a026a026a016a006a0156e84c6a110083c4406a006aff6aff6aff6a016a0156e8376a1100668b57406a00526a016a056a006a076a1a6a0256e8be69110083c4406a006a026a016a066a006a0256e8096a11006a006a026a016a066a016a0256e8f76911006a006a026a026a006a026a0256e8e569110083c4546a006aff6aff6aff6a036a0256e8d0691100668b47406a00506a026a026a006a086a066a0356e85769110083c4406a006a026a026a016a006a0356e8a26911006a006aff6aff6aff6a016a0356e890691100668b4f406a00516a016a056a006a086a096a0456e81769110083c45c6a006a026a016a066a006a0456e8626911006a006a026a016a066a016a0456e8506911006a006a026a026a006a026a0456e83e69110083c4546a006aff6aff6aff6a036a0456e829691100668b57406a00526a016a056a006a086a106a0556e8b068110083c4406a006a026a016a066a006a0556e8fb6811006a006a026a016a066a016a0556e8e96811006a006a026a026a006a026a0556e8d768110083c4546a006aff6aff6aff6a036a0556e8c2681100668b47406a00506a016a056a006a086a176a0656e84968110083c4406a006a026a016a066a006a0656e8946811006a006a026a016a066a016a0656e8826811006a006a026a026a006a026a0656e87068110083c4546a006aff6aff6aff6a036a0656e85b681100668b4f406a00516a016a056a006a086a1e6a0756e8e267110083c4406a006a026a016a066a006a0756e82d6811006a006aff6aff6aff6a016a0756e81b681100668b57406a00526a016a056a00", dates: { "21": "11070005150700021807000504080002070800050e080005150800051c080005020900020c090005130900051a0900051e090002020a0005090a0005100a0005170a00051b0a00021e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b00010512000105160001020101010508010105160101051a010102010201050f0201051d020105050301050c03010510030102130301051a0301050304010512040106", "22": "11070005150700021807000504080002070800050e080005150800051c080005020900020c090005130900051a0900051e090002020a0005090a0005100a0005170a00051b0a00021e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b00010512000105160001020101010508010105160101051a010102010201050f0201051d020105050301050c03010510030102130301051a0301050304010512040106", "23": "11070005150700021807000504080002070800050e08000512080002150800051c080005020900020c09000510090002130900051a0900051e090002020a0005090a0005100a0005170a00051b0a00021e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b00010512000105160001020101010508010105160101051a010102010201050f020105130201021d020105050301050c03010510030102130301051a030105030401050704010212040106", "24": "11070005150700021807000504080002070800050e08000512080002150800051c080005020900020c09000510090002130900051a0900051e090002020a0005090a0005100a0005170a00051b0a00021e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b00010512000105160001020101010508010105160101051a010102010201050f020105130201021d020105050301050c03010510030102130301051a030105030401050704010212040106" } };
var English_First_Division = { clubs: 24, rounds: 46, roundsMem: 1513913, roundsAt: 1513920, tableMem: 1518589, clubsAt: 1518597, at: 1513989, code: "68731a57008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e81d87110083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e85887110083c41ceb9d59e98e0f0000", min: 20, max: 24, old: "668b474053506a016a05536a076a0c5356e845871100536a026a016a06535356e89687110083c440536aff6aff6aff6a015356e883871100668b4f4053516a016a05536a076a136a0156e80c87110083c440536a026a016a06536a0156e859871100536aff6aff6aff6a016a0156e848871100668b574053526a016a05536a076a1a6a0256e8d186110083c45c536a026a026a04536a0256e81e871100536a026a016a066a016a0256e80d871100536aff6aff6aff6a026a0256e8fc861100668b474083c45453506a0253536a076a1c6a0356e883861100536aff6aff6aff536a0356e8d3861100668b4f4083c44053516a016a05536a086a026a0456e859861100536a026a026a04536a0456e8a986110083c440536aff6aff6aff6a016a0456e895861100668b574053526a016a05536a086a096a0556e81e86110083c440536a026a026a04536a0556e86b861100536a026a016a066a016a0556e85a861100536aff6aff6aff6a026a0556e849861100668b474083c45453506a026a02536a086a0d6a0656e8cf851100536aff6aff6aff536a0656e81f861100668b4f4083c44053516a016a05536a086a106a0756e8a5851100536a026a026a04536a0756e8f585110083c440536a026a016a066a016a0756e8e1851100536aff6aff6aff6a026a0756e8d0851100668b574053526a016a05536a086a176a0856e85985110083c45c536a026a026a04536a0856e8a6851100536a026a016a066a016a0856e895851100536aff6aff6aff6a026a0856e884851100668b474083c45453506a016a05536a086a1e6a0956e80a851100536a026a026a04536a0956e85a85110083c440536a026a016a066a016a0956e846851100536aff6aff6aff6a026a0956e835851100668b4f4053516a016a05536a096a076a0a", dates: { "20": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f01010516010105010201050802010512020101160201051d020105050301050c030105130301051a03010504040106", "21": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c09000513090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106", "22": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c09000513090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106", "23": "0a07000511070005180700051a0700001f070005070800050b0800020e080005150800051c080005050900050c0900050f09000113090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106" } };
var English_Second_Division = { clubs: 24, rounds: 46, roundsMem: 1529817, roundsAt: 1529824, tableMem: 1533500, clubsAt: 1533510, at: 1529893, code: "68935857008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8fd48110083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e83849110083c41ceb9d59e9aa0b0000", min: 20, max: 24, old: "668b474053506a016a05536a076a0c5356e825491100536aff6aff6aff535356e876491100668b4f4083c44053516a016a05536a076a136a0156e8fc481100536aff6aff6aff536a0156e84c491100668b574083c44053526a016a05536a076a1a6a0256e8d2481100536aff6aff6aff536a0256e822491100668b474083c44053506a0253536a076a1c6a0356e8a9481100536aff6aff6aff536a0356e8f948110083c44053668b4f40516a016a05536a086a026a0456e87f481100536aff6aff6aff536a0456e8cf481100668b574083c44053526a016a05536a086a096a0556e855481100536aff6aff6aff536a0556e8a5481100668b474083c44053506a026a02536a086a0d6a0656e82b481100536aff6aff6aff536a0656e87b481100668b4f4083c44053516a016a05536a086a106a0756e801481100536aff6aff6aff536a0756e851481100668b574083c44053526a016a05536a086a176a0856e8d7471100536aff6aff6aff536a0856e827481100668b474083c44053506a016a05536a086a1e6a0956e8ad471100536aff6aff6aff536a0956e8fd471100668b4f4083c44053516a016a05536a096a076a0a56e883471100536aff6aff6aff536a0a56e8d3471100668b574083c44053526a016a05536a096a0e6a0b56e859471100536aff6aff6aff536a0b56e8a9471100668b474083c44053506a026a01536a096a116a0c56e82f471100536aff6aff6aff536a0c56e87f471100668b4f4083c44053516a016a05536a096a156a0d56e805471100536aff6aff6aff536a0d56e855471100668b574083c44053526a026a01536a096a186a0e56e8db461100536aff6aff6aff536a0e56e82b471100668b474083c44053506a016a05536a096a1c6a0f56e8b1461100536aff6aff6aff536a0f56e801", dates: { "20": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f01010516010105010201050802010512020101160201051d020105050301050c030105130301051a03010504040106", "21": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c09000513090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106", "22": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c09000513090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106", "23": "0a07000511070005180700051a0700001f070005070800050b0800020e080005150800051c080005050900050c0900050f09000113090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106" } };
var English_Third_Division = { clubs: 24, rounds: 46, roundsMem: 1536281, roundsAt: 1536288, tableMem: 1539964, clubsAt: 1539974, at: 1536357, code: "68d37157008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bd2f110083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f82f110083c41ceb9d59e9aa0b0000", min: 20, max: 24, old: "668b474053506a016a05536a076a0c5356e8e52f1100536aff6aff6aff535356e836301100668b4f4083c44053516a016a05536a076a136a0156e8bc2f1100536aff6aff6aff536a0156e80c301100668b574083c44053526a016a05536a076a1a6a0256e8922f1100536aff6aff6aff536a0256e8e22f1100668b474083c44053506a0253536a076a1c6a0356e8692f1100536aff6aff6aff536a0356e8b92f110083c44053668b4f40516a016a05536a086a026a0456e83f2f1100536aff6aff6aff536a0456e88f2f1100668b574083c44053526a016a05536a086a096a0556e8152f1100536aff6aff6aff536a0556e8652f1100668b474083c44053506a026a02536a086a0d6a0656e8eb2e1100536aff6aff6aff536a0656e83b2f1100668b4f4083c44053516a016a05536a086a106a0756e8c12e1100536aff6aff6aff536a0756e8112f1100668b574083c44053526a016a05536a086a176a0856e8972e1100536aff6aff6aff536a0856e8e72e1100668b474083c44053506a016a05536a086a1e6a0956e86d2e1100536aff6aff6aff536a0956e8bd2e1100668b4f4083c44053516a016a05536a096a076a0a56e8432e1100536aff6aff6aff536a0a56e8932e1100668b574083c44053526a016a05536a096a0e6a0b56e8192e1100536aff6aff6aff536a0b56e8692e1100668b474083c44053506a026a01536a096a116a0c56e8ef2d1100536aff6aff6aff536a0c56e83f2e1100668b4f4083c44053516a016a05536a096a156a0d56e8c52d1100536aff6aff6aff536a0d56e8152e1100668b574083c44053526a026a01536a096a186a0e56e89b2d1100536aff6aff6aff536a0e56e8eb2d1100668b474083c44053506a016a05536a096a1c6a0f56e8712d1100536aff6aff6aff536a0f56e8c1", dates: { "20": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f01010516010105010201050802010512020101160201051d020105050301050c030105130301051a03010504040106", "21": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c09000513090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106", "22": "0a07000511070005180700051f070005070800050e080005150800051c080005050900050c09000513090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b0003010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106", "23": "0a07000511070005180700051a0700001f070005070800050b0800020e080005150800051c080005050900050c0900050f09000113090005160900011a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005010001020b0001051200010501010105080101050f010105120101011601010501020105050201020802010512020101160201051d020105050301050c0301050e030100130301051a03010504040106" } };
var English_Conference = { clubs: 22, rounds: 42, roundsMem: 1498777, roundsAt: 1498784, tableMem: 1502396, clubsAt: 1502406, at: 1498854, code: "6854df56008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e83cc2110083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e877c2110083c41ceb9d59e9c50a0000", min: 20, max: 24, old: "668b474053506a016a05536a076a0f5356e864c21100536a02536a05535356e8b6c2110083c440536aff6aff6aff6a015356e8a3c21100668b4f4053516a026a01536a076a126a0156e82cc2110083c440536aff6aff6aff536a0156e879c21100668b574053526a016a05536a076a166a0256e802c2110083c440536a02536a05536a0256e850c21100536aff6aff6aff6a016a0256e83fc21100668b474053506a016a02536a076a1a6a0356e8c8c1110083c45c536aff6aff6aff536a0356e815c21100668b4f4053516a016a05536a076a1d6a0456e89ec1110083c440536a02536a05536a0456e8ecc11100536aff6aff6aff6a016a0456e8dbc11100668b574053526a0253536a076a1f6a0556e865c1110083c45c536aff6aff6aff536a0556e8b2c11100668b474053506a016a05536a086a056a0656e83bc1110083c440536a02536a05536a0656e889c11100536aff6aff6aff6a016a0656e878c11100668b4f4053516a026a01536a086a086a0756e801c1110083c45c536aff6aff6aff536a0756e84ec11100668b574053526a016a05536a086a0c6a0856e8d7c0110083c440536a02536a05536a0856e825c11100536aff6aff6aff6a016a0856e814c11100668b474053506a016a05536a086a136a0956e89dc0110083c45c536a02536a05536a0956e8ebc01100536aff6aff6aff6a016a0956e8dac01100668b4f4053516a026a01536a086a166a0a56e863c0110083c45c536aff6aff6aff536a0a56e8b0c01100668b574053526a016a05536a086a1a6a0b56e839c0110083c440536a02536a05536a0b56e887c01100536aff6aff6aff6a016a0b56e876c01100668b474053506a016a05536a096a036a0c56e8ffbf110083c45c536a02536a05536a0c56e84dc01100536aff6aff6aff6a016a", dates: { "20": "11070005180700051c07000202080000070800050e080005150800051c080005050900050c0900051a090005090a0005100a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005040001050b000105120001051900010501010105080101050f0101051601010501020105080201050b0201010f020105160201051d02010505030105070301000c0301051a03010503040105", "21": "1107000514070001180700051c0700021f07000502080000070800050a0800010e08000515080005180800011c080005050900050c0900051a090005090a0005100a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005040001050b000105120001051900010501010105080101050f0101051601010501020105080201050b0201010f020105160201051d02010505030105070301000c0301051a03010503040105", "23": "1107000514070001180700051c0700021f07000502080000070800050a0800010e08000515080005180800011c080005050900050c090005100900021a090005090a00050d0a0002100a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005040001050b00010512000105190001051d00010201010105080101050f0101051601010501020105080201050b0201010f020105160201051d02010505030105070301000c0301051a0301051e03010203040105", "24": "1107000514070001180700051c0700021f07000502080000070800050a0800010e08000515080005180800011c080005050900050c090005100900021a090005090a00050d0a0002100a00051e0a0005070b00050e0b0005150b00051a0b00031c0b0005040001050b00010512000105190001051d00010201010105080101050f0101051601010501020105080201050b0201010f020105160201051d02010505030105070301000c0301051a0301051e03010203040105" } };
var Spanish_First_Division = { clubs: 20, rounds: 38, roundsMem: 4514950, roundsAt: 4514957, tableMem: 4521084, clubsAt: 4521094, at: 4515083, code: "6879e584008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e817bce3ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e852bce3ff83c41ceb9d59e9a5160000", min: 10, max: 22, old: "668b47400fbfc881e10100008079054983c9fe416a00506a016a066a006a070f859b0b00006a1e6a0056e826bce3ff6a006a016a016a056a006a0056e874bce3ff83c4406a006aff6aff6aff6a016a0056e85fbce3ff668b57406a00526a016a066a006a086a0d6a0156e8e6bbe3ff83c4406a006a016a016a056a006a0156e831bce3ff6a006aff6aff6aff6a016a0156e81fbce3ff668b47406a00506a016a066a006a086a146a0256e8a6bbe3ff83c45c6a006a016a016a056a006a0256e8f1bbe3ff6a006aff6aff6aff6a016a0256e8dfbbe3ff668b4f406a00516a016a066a006a086a1b6a0356e866bbe3ff83c45c6a006a016a016a056a006a0356e8b1bbe3ff6a006aff6aff6aff6a016a0356e89fbbe3ff668b57406a00526a016a066a006a096a046a0456e826bbe3ff83c45c6a006a016a016a056a006a0456e871bbe3ff6a006aff6aff6aff6a016a0456e85fbbe3ff668b47406a00506a016a066a006a096a126a0556e8e6bae3ff83c45c6a006a016a016a056a006a0556e831bbe3ff6a006aff6aff6aff6a016a0556e81fbbe3ff6a00668b4f40516a016a066a006a096a196a0656e8a6bae3ff83c45c6a006a016a016a056a006a0656e8f1bae3ff6a006aff6aff6aff6a016a0656e8dfbae3ff668b57406a00526a016a066a006a0a6a016a0756e866bae3ff83c45c6a006a016a016a056a006a0756e8b1bae3ff6a006aff6aff6aff6a016a0756e89fbae3ff668b47406a00506a016a066a006a0a6a086a0856e826bae3ff83c45c6a006a016a016a056a006a0856e871bae3ff6a006aff6aff6aff6a016a0856e85fbae3ff668b4f406a00516a016a066a006a0a6a0f", dates: { "10": "010800060f08000606090006030a0006010b00060f0b00061d0b00060c0001061a000106090101061701010609020106170201060603010614030106040401061204010608050106", "11": "010800060f0800061d0800060609000614090006030a0006110a0006010b00060f0b00061d0b00060c0001061a00010609010106170101060902010617020106060301061403010604040106120401060105010608050106", "12": "010800060f0800061d0800060609000614090006030a0006110a0006010b00060f0b00061d0b00060c0001061a00010609010106170101060902010617020106060301061403010604040106120401060105010608050106", "13": "010800060f0800061d0800060609000614090006030a0006110a0006010b00060f0b00061d0b00060c0001061a00010609010106170101060902010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "14": "010800060f0800061d0800060609000614090006030a0006110a0006010b00060f0b00061d0b00060c0001061a00010609010106170101060902010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "15": "010800060f0800061d0800060609000614090006030a0006110a0006010b00060f0b00061d0b00060c0001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "16": "010800060f0800061d0800060609000614090006030a0006110a0006010b00060f0b00061d0b00060c0001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "17": "010800060f0800061d0800060609000614090006030a0006110a0006010b0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "18": "010800060f0800061d0800060609000614090006030a0006110a0006010b0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "19": "010800060f080006160800061d08000606090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "21": "01080006040800020f080006160800061d08000606090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006160b00061d0b0006050001060c0001060f000102130001061a00010602010106090101061001010617010106020201060902010610020106170201061a020102060301060d030106140301061b030106040401060b0401061204010619040106010501060405010208050106", "22": "01080006040800020f080006160800061d08000606090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006160b00061d0b0006050001060c0001060f000102130001061a00010602010106090101061001010617010106020201060902010610020106170201061a020102060301060d030106140301061b030106040401060b0401061204010619040106010501060405010208050106" } };
var Spanish_Second_Division = { clubs: 22, rounds: 42, roundsMem: 4537542, roundsAt: 4537549, tableMem: 4545358, clubsAt: 4545366, at: 4537675, code: "68b93d85008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8d763e3ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e81264e3ff83c41ceb9d59e95d1d0000", min: 18, max: 22, old: "668b47400fbfc881e10100008079054983c9fe416a00506a016a066a006a070f858c1300006a1e6a0056e8e663e3ff6a006a016a016a056a006a0056e83464e3ff83c4406a006a036a016a056a016a0056e81f64e3ff6a006a036a016a056a026a0056e80d64e3ff6a006aff6aff6aff6a036a0056e8fb63e3ff668b574083c4546a00526a016a066a006a086a066a0156e87f63e3ff6a006a016a016a056a006a0156e8cd63e3ff83c4406a006a036a016a056a016a0156e8b863e3ff6a006a036a016a056a026a0156e8a663e3ff6a006aff6aff6aff6a036a0156e89463e3ff668b474083c4546a00506a016a066a006a086a0d6a0256e81863e3ff6a006a016a016a056a006a0256e86663e3ff83c4406a006a036a016a056a016a0256e85163e3ff6a006a036a016a056a026a0256e83f63e3ff6a006aff6aff6aff6a036a0256e82d63e3ff668b4f4083c4546a00516a016a066a006a086a146a0356e8b162e3ff6a006a016a016a056a006a0356e8ff62e3ff83c4406a006a036a016a056a016a0356e8ea62e3ff6a006a036a016a056a026a0356e8d862e3ff6a006aff6aff6aff6a036a0356e8c662e3ff668b574083c4546a00526a016a066a006a086a1b6a0456e84a62e3ff6a006a016a016a056a006a0456e89862e3ff83c4406a006a036a016a056a016a0456e88362e3ff6a006a036a016a056a026a0456e87162e3ff6a006aff6aff6aff6a036a0456e85f62e3ff668b474083c4546a00506a016a066a006a096a046a0556e8e361e3ff6a006a016a016a056a006a0556e83162e3ff83c4406a006a036a016a056a016a0556e81c62e3ff6a006a036a016a056a026a0556e8", dates: { "18": "010800060f0800061d0800060d0900061b0900060a0a0006180a0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "19": "010800060f0800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "20": "010800060f0800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "21": "0108000604080002080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006160b00061d0b0006050001060c000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106" } };
var Portuguese_Premier_League = { clubs: 18, rounds: 34, roundsMem: 3992086, roundsAt: 3992093, tableMem: 3995660, clubsAt: 3995670, at: 3992219, code: "6809eb7c008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e887b6ebff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8c2b6ebff83c41ceb9d59e9e00c0000", min: 10, max: 24, old: "668b47406a00506a016a066a006a076a166a0056e8acb6ebff6a006a016a026a046a006a0056e8fab6ebff83c4406a006a016a026a056a016a0056e8e5b6ebff6a006a016a026a006a026a0056e8d3b6ebff6a006aff6aff6aff6a036a0056e8c1b6ebff668b4f4083c4546a00516a016a066a006a076a1d6a0156e845b6ebff6a006a016a026a046a006a0156e893b6ebff83c4406a006a016a026a056a016a0156e87eb6ebff6a006a016a026a006a026a0156e86cb6ebff6a006aff6aff6aff6a036a0156e85ab6ebff668b574083c4546a00526a016a066a006a086a0c6a0256e8deb5ebff6a006a016a026a046a006a0256e82cb6ebff83c4406a006a016a026a056a016a0256e817b6ebff6a006a016a026a006a026a0256e805b6ebff6a006aff6aff6aff6a036a0256e8f3b5ebff668b474083c4546a00506a016a066a006a086a136a0356e877b5ebff6a006a016a026a046a006a0356e8c5b5ebff83c4406a006a016a026a056a016a0356e8b0b5ebff6a006a016a026a006a026a0356e89eb5ebff6a006aff6aff6aff6a036a0356e88cb5ebff668b4f4083c4546a00516a016a066a006a086a1a6a0456e810b5ebff6a006a016a026a046a006a0456e85eb5ebff83c4406a006a016a026a056a016a0456e849b5ebff6a006a016a026a006a026a0456e837b5ebff6a006aff6aff6aff6a036a0456e825b5ebff668b574083c4546a00526a016a066a006a096a036a0556e8a9b4ebff6a006a016a026a046a006a0556e8f7b4ebff83c4406a006a016a026a056a016a0556e8e2b4ebff6a006a016a026a006a026a0556e8d0b4ebff6a006aff6aff6aff6a036a0556e8beb4ebff668b474083c4546a00506a016a066a006a096a116a0656e842b4ebff6a006a016a026a046a006a0656e890b4ebff83c4", dates: { "10": "190700060f08000606090006140900060a0a0006180a0006080b0006160b00060500010613000106020101061001010602020106100201061e020106130301051b0301060b040106", "11": "19070006010800060f0800061d0800060609000614090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010602020106100201061e02010606030106130301051b0301060b040106", "12": "19070006010800060f0800061d0800060609000614090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010602020106100201061e02010606030106130301051b0301060b040106", "13": "19070006010800060f0800061d0800060609000614090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "14": "19070006010800060f0800061d0800060609000614090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "15": "19070006010800060f0800061d0800060609000614090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b000605000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "16": "19070006010800060f0800061d0800060609000614090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b000605000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "17": "190700061c070002010800060f080006160800061d08000606090006140900061b090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b000605000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106130301051b030106040401060b040106", "19": "190700061c070002010800060f080006160800061d0800060609000614090006170900021b090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b0006190b000205000106130001061a000106020101060901010610010106170101061a010102020201060902010610020106170201061e020106060301060d030106130301051b03010604040106070401020b040106", "20": "190700061c070002010800060f080006160800061d0800060609000614090006170900021b090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b0006190b000205000106130001061a000106020101060901010610010106170101061a010102020201060902010610020106170201061e020106060301060d030106130301051b03010604040106070401020b040106", "21": "190700061c070002010800060f08000616080006190800021d0800060609000614090006170900021b090006030a00060a0a0006180a00061b0a0002010b0006080b00060f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106", "22": "190700061c070002010800060f08000616080006190800021d0800060609000614090006170900021b090006030a00060a0a0006180a00061b0a0002010b0006080b00060f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106", "23": "190700061c070002010800060b0800020f08000616080006190800021d080006060900060909000214090006170900021b090006030a0006060a00020a0a0006180a00061b0a0002010b0006080b00060b0b00020f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106", "24": "190700061c070002010800060b0800020f08000616080006190800021d080006060900060909000214090006170900021b090006030a0006060a00020a0a0006180a00061b0a0002010b0006080b00060b0b00020f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106" } };
var Portuguese_Second_League = { clubs: 18, rounds: 34, roundsMem: 4000886, roundsAt: 4000893, tableMem: 4003118, clubsAt: 4003126, at: 4001019, code: "68690d7d008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e82794ebff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e86294ebff83c41ceb9d59e9a9070000", min: 10, max: 24, old: "668b47406a00506a016a066a006a076a166a0056e84c94ebff6a006a016a026a066a006a0056e89a94ebff83c4406a006aff6aff6aff6a016a0056e88594ebff668b4f406a00516a016a066a006a076a1d6a0156e80c94ebff83c4406a006a016a026a066a006a0156e85794ebff6a006aff6aff6aff6a016a0156e84594ebff668b57406a00526a016a066a006a086a0c6a0256e8cc93ebff83c45c6a006a016a026a066a006a0256e81794ebff6a006aff6aff6aff6a016a0256e80594ebff668b47406a00506a016a066a006a086a136a0356e88c93ebff83c45c6a006a016a026a066a006a0356e8d793ebff6a006aff6aff6aff6a016a0356e8c593ebff668b4f406a00516a016a066a006a086a1a6a0456e84c93ebff83c45c6a006a016a026a066a006a0456e89793ebff6a006aff6aff6aff6a016a0456e88593ebff668b57406a00526a016a056a006a096a026a0556e80c93ebff83c45c6a006aff6aff6aff6a006a0556e85793ebff668b47406a00506a016a066a006a096a116a0656e8de92ebff83c4406a006a016a026a066a006a0656e82993ebff6a006aff6aff6aff6a016a0656e81793ebff668b4f406a00516a016a066a006a096a186a0756e89e92ebff83c45c6a006a016a026a066a006a0756e8e992ebff6a006aff6aff6aff6a016a0756e8d792ebff668b57406a00526a016a066a006a096a1f6a0856e85e92ebff83c45c6a006a016a026a066a006a0856e8a992ebff6a006aff6aff6aff6a016a0856e89792ebff668b47406a00506a016a066a006a0a6a076a0956e81e92ebff83c45c6a006a016a026a066a006a0956e86992ebff6a006aff6aff6aff6a016a0956e85792ebff668b4f406a00516a016a066a006a0a6a156a0a56e8de91ebff83c45c6a006a016a026a066a006a0a56", dates: { "10": "190700060f08000605090005140900060a0a0006180a0006080b0006160b00060500010613000106020101061001010602020106100201061e020106130301051b0301060b040106", "11": "19070006010800060f080006160800060509000514090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010602020106100201061e02010606030106130301051b0301060b040106", "12": "19070006010800060f080006160800060509000514090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010602020106100201061e02010606030106130301051b0301060b040106", "13": "19070006010800060f080006160800060509000514090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "14": "19070006010800060f080006160800060509000514090006030a00060a0a0006180a0006080b0006160b00060500010613000106020101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "15": "19070006010800060f080006160800060509000514090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b000605000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "16": "19070006010800060f080006160800060509000514090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b000605000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e02010606030106130301051b030106040401060b040106", "17": "190700061c070002010800060f080006160800061d08000605090005140900061b090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b000605000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106130301051b030106040401060b040106", "19": "190700061c070002010800060f080006160800061d0800060509000514090006170900021b090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b0006190b000205000106130001061a000106020101060901010610010106170101061a010102020201060902010610020106170201061e020106060301060d030106130301051b03010604040106070401020b040106", "20": "190700061c070002010800060f080006160800061d0800060509000514090006170900021b090006030a00060a0a0006180a0006010b0006080b00060f0b0006160b0006190b000205000106130001061a000106020101060901010610010106170101061a010102020201060902010610020106170201061e020106060301060d030106130301051b03010604040106070401020b040106", "21": "190700061c070002010800060f08000616080006190800021d0800060509000514090006170900021b090006030a00060a0a0006180a00061b0a0002010b0006080b00060f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106", "22": "190700061c070002010800060f08000616080006190800021d0800060509000514090006170900021b090006030a00060a0a0006180a00061b0a0002010b0006080b00060f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106", "23": "190700061c070002010800060b0800020f08000616080006190800021d080006050900050909000214090006170900021b090006030a0006060a00020a0a0006180a00061b0a0002010b0006080b00060b0b00020f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106", "24": "190700061c070002010800060b0800020f08000616080006190800021d080006050900050909000214090006170900021b090006030a0006060a00020a0a0006180a00061b0a0002010b0006080b00060b0b00020f0b0006160b0006190b00020500010613000106160001021a000106020101060901010610010106170101061a010102020201060902010610020106170201061e02010602030102060301060d030106130301051b03010604040106070401020b040106" } };
var Italian_Serie_A = { clubs: 18, rounds: 34, roundsMem: 2361833, roundsAt: 2361840, tableMem: 2364700, clubsAt: 2364710, at: 2361910, code: "68a40a64008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8ec96040083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e82797040083c41ceb9d59e913090000", min: 14, max: 20, old: "668b474053506a016a06536a076a1c5356e814970400536a026a026a06535356e86597040083c440536a026a026a056a015356e852970400536aff6aff6aff6a025356e842970400668b4f4053516a016a06536a086a096a0156e8cb96040083c45c536a026a026a06536a0156e818970400536a026a026a056a016a0156e807970400536aff6aff6aff6a026a0156e8f6960400668b574083c45453526a016a06536a086a106a0256e87c960400536a026a026a06536a0256e8cc96040083c440536a026a026a056a016a0256e8b8960400536aff6aff6aff6a026a0256e8a7960400668b474053506a016a06536a086a176a0356e83096040083c45c536a026a026a06536a0356e87d960400536a026a026a056a016a0356e86c960400536aff6aff6aff6a026a0356e85b960400668b4f4083c45453516a016a06536a086a1e6a0456e8e1950400536a026a026a06536a0456e83196040083c440536a026a026a056a016a0456e81d960400536aff6aff6aff6a026a0456e80c960400668b574053526a016a06536a096a0a6a0556e89595040083c45c536a026a026a06536a0556e8e2950400536a026a026a056a016a0556e8d1950400536aff6aff6aff6a026a0556e8c0950400668b474083c45453506a016a06536a096a0e6a0656e846950400536a026a026a06536a0656e89695040083c440536a026a026a056a016a0656e882950400536aff6aff6aff6a026a0656e871950400668b4f4053516a016a06536a096a156a0756e8fa94040083c45c536a026a", dates: { "14": "1907000608080006160800061d0800060d0900061b090006030a0006110a0006010b00060f0b00060800010213000106020101060901010610010106170101060202010609020106100201061d020105060301060d030106140301061b030106040401060b040106", "15": "1907000608080006160800061d0800060d090006140900061b090006030a0006110a0006180a0006010b0006080b00060f0b000608000102130001061a000106020101060901010610010106170101060202010609020106100201061d020105060301060d030106140301061b030106040401060b040106", "16": "1907000608080006160800061d0800060d090006140900061b090006030a0006110a0006180a0006010b0006080b00060f0b000608000102130001061a000106020101060901010610010106170101060202010609020106100201061d020105060301060d030106140301061b030106040401060b040106", "17": "190700061c070002080800060f080006160800061d0800060d090006140900061b090006030a0006110a0006180a0006010b0006080b00060f0b0006080001020c000106130001061a00010602010106090101061001010617010106020201060902010610020106170201061d020105060301060d030106140301061b030106040401060b040106", "19": "190700061c070002080800060f080006160800061d0800060d090006140900061b0900061e090002030a0006110a0006180a0006010b0006040b0002080b00060f0b0006080001020c000106130001061a0001060201010609010106100101061701010602020106050201020902010610020106170201061d020105060301060d030106140301061b03010604040106070401020b040106", "20": "190700061c070002080800060f080006160800061d0800060d090006140900061b0900061e090002030a0006110a0006180a0006010b0006040b0002080b00060f0b0006080001020c000106130001061a0001060201010609010106100101061701010602020106050201020902010610020106170201061d020105060301060d030106140301061b03010604040106070401020b040106" } };
var Swedish_Premier_Division = { clubs: 14, rounds: 26, roundsMem: 4783846, roundsAt: 4783853, tableMem: 4785212, clubsAt: 4785222, at: 4783979, code: "68d9ff88008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8b7a1dfff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f2a1dfff83c41ceb9d59e93e040000", min: 10, max: 18, old: "668b47406a00506a016a066a006a036a066a0056e8dca1dfff6a006aff6aff6aff6a006a0056e82aa2dfff668b4f4083c4406a00516a016a066a006a036a0d6a0156e8aea1dfff6a006aff6aff6aff6a006a0156e8fca1dfff668b574083c4406a00526a016a066a006a036a146a0256e880a1dfff6a006aff6aff6aff6a006a0256e8cea1dfff668b474083c4406a00506a016a066a006a036a1b6a0356e852a1dfff6a006aff6aff6aff6a006a0356e8a0a1dfff83c4406a00668b4f40516a016a066a006a046a046a0456e824a1dfff6a006aff6aff6aff6a006a0456e872a1dfff668b574083c4406a00526a016a066a006a046a0b6a0556e8f6a0dfff6a006aff6aff6aff6a006a0556e844a1dfff668b474083c4406a00506a016a066a006a046a126a0656e8c8a0dfff6a006aff6aff6aff6a006a0656e816a1dfff668b4f4083c4406a00516a026a016a006a056a026a0756e89aa0dfff6a006aff6aff6aff6a006a0756e8e8a0dfff668b574083c4406a00526a016a066a006a056a076a0856e86ca0dfff6a006aff6aff6aff6a006a0856e8baa0dfff668b474083c4406a00506a016a066a006a056a0f6a0956e83ea0dfff6a006aff6aff6aff6a006a0956e88ca0dfff668b4f4083c4406a00516a016a066a006a056a166a0a56e810a0dfff6a006aff6aff6aff6a006a0a56e85ea0dfff668b574083c4406a00526a016a066a00", dates: { "10": "0703000615030006050400061304000604050001100500061e050006150600060407000612070006010800060f080006160800061d0800060609000614090006020a00050a0a0006", "11": "0703000615030006050400060c040006130400060405000110050006170500061e05000615060006040700060b0700061207000619070006010800060f080006160800061d0800060609000614090006020a00050a0a0006", "12": "0703000615030006050400060c040006130400060405000110050006170500061e05000615060006040700060b0700061207000619070006010800060f080006160800061d0800060609000614090006020a00050a0a0006", "13": "070300060e030006150300061c030006050400060c04000613040006040500010905000610050006170500061e05000615060006040700060b0700061207000619070006010800060f080006160800061d08000606090006140900061b090006020a00050a0a0006", "15": "070300060a0300020e030006150300061c030006050400060c04000613040006040500010905000610050006170500061e05000615060006040700060b070006120700061507000219070006010800060f08000616080006190800021d08000606090006140900061b090006020a0005060a00020a0a0006", "16": "070300060a0300020e030006150300061c030006050400060c04000613040006040500010905000610050006170500061e05000615060006040700060b070006120700061507000219070006010800060f08000616080006190800021d08000606090006140900061b090006020a0005060a00020a0a0006", "17": "070300060a0300020e03000615030006180300021c03000605040006080400020c04000613040006040500010905000610050006170500061a0500021e0500061506000618060002040700060b070006120700061507000219070006010800060f08000616080006190800021d08000606090006140900061b090006020a0005060a00020a0a0006", "18": "070300060a0300020e03000615030006180300021c03000605040006080400020c04000613040006040500010905000610050006170500061a0500021e0500061506000618060002040700060b070006120700061507000219070006010800060f08000616080006190800021d08000606090006140900061b090006020a0005060a00020a0a0006" } };
var German_First_Division = { clubs: 18, rounds: 34, roundsMem: 1940646, roundsAt: 1940653, tableMem: 0, clubsAt: 1946184, at: 1940779, code: "68999d5d008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8f7030b0083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e832040b0083c41ceb9d59e984140000", min: 16, max: 20, old: "668b47406a00663dd1070f85670a000068d10700006a016a056a006a066a1d6a0056e80e040b006a006a016a016a066a006a0056e85c040b0083c4406a006a016a016a066a016a0056e847040b006a006aff6aff6aff6a026a0056e835040b00668b47406a00506a016a056a006a076a056a0156e8bc030b0083c45c6a006a016a016a066a006a0156e807040b006a006a016a016a066a016a0156e8f5030b006a006aff6aff6aff6a026a0156e8e3030b00668b4f4083c4546a00516a016a056a006a076a0c6a0256e867030b006a006a016a016a066a006a0256e8b5030b0083c4406a006a016a016a066a016a0256e8a0030b006a006aff6aff6aff6a026a0256e88e030b00668b57406a00526a016a056a006a076a136a0356e815030b0083c45c6a006a016a016a066a006a0356e860030b006a006a016a016a066a016a0356e84e030b006a006aff6aff6aff6a026a0356e83c030b00668b474083c4546a00506a026a026a006a086a066a0456e8c0020b006a006aff6aff6aff6a006a0456e80e030b00668b4f4083c4406a00516a016a056a006a086a096a0556e892020b006a006a016a016a066a006a0556e8e0020b0083c4406a006a016a016a066a016a0556e8cb020b006a006aff6aff6aff6a026a0556e8b9020b00668b57406a00526a016a056a006a086a106a0656e840020b0083c45c6a006a016a016a066a006a0656e88b020b006a006a016a016a066a016a0656e879020b006a006aff6aff6aff6a026a0656e867020b00668b474083c4546a00", dates: { "16": "0a07000511070005040800020e0800051c0800050c0900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b00051900010501010105080101050f0101051601010501020105080201050f0201051d020105050301050c030105130301051a030105030401050a04010511040105", "17": "0a0700051107000504080002070800050e080005150800051c0800050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050b0b00020e0b00051900010501010105080101050f0101051601010501020105080201050f0201051d020105050301050c030105130301051a030105030401050a04010511040105", "19": "0a0700051107000504080002070800050e080005150800051c0800050c09000513090005170900021a090005020a0005090a0005100a0005170a00051e0a0005070b00050b0b00020e0b00051900010501010105080101050f010105160101051a01010201020105080201050f0201051d02010502030102050301050c030105130301051a030105030401050a0401050e04010211040105", "20": "0a0700051107000504080002070800050e080005150800051c0800050c09000513090005170900021a090005020a0005090a0005100a0005170a00051e0a0005070b00050b0b00020e0b00051900010501010105080101050f010105160101051a01010201020105080201050f0201051d02010502030102050301050c030105130301051a030105030401050a0401050e04010211040105" } };
var German_Second_Division = { clubs: 18, rounds: 34, roundsMem: 1959430, roundsAt: 1959437, tableMem: 1962684, clubsAt: 1962694, at: 1959563, code: "68f9e65d008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e897ba0a0083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8d2ba0a0083c41ceb9d59e99c0b0000", min: 14, max: 24, old: "668b47406a00506a016a066a006a066a1e6a0056e8bcba0a006a006a016a026a006a006a0056e80abb0a0083c4406a006a016a026a046a016a0056e8f5ba0a006a006a016a026a046a026a0056e8e3ba0a006a006aff6aff6aff6a036a0056e8d1ba0a00668b4f4083c4546a00516a016a066a006a076a066a0156e855ba0a006a006a016a026a006a006a0156e8a3ba0a0083c4406a006a016a026a046a016a0156e88eba0a006a006a016a026a046a026a0156e87cba0a006a006aff6aff6aff6a036a0156e86aba0a00668b574083c4546a00526a016a066a006a076a0d6a0256e8eeb90a006a006a016a026a006a006a0256e83cba0a0083c4406a006a016a026a046a016a0256e827ba0a006a006a016a026a046a026a0256e815ba0a006a006aff6aff6aff6a036a0256e803ba0a00668b474083c4546a00506a016a066a006a076a146a0356e887b90a006a006a016a026a046a006a0356e8d5b90a0083c4406a006a016a026a046a016a0356e8c0b90a006a006aff6aff6aff6a026a0356e8aeb90a00668b4f406a00516a026a026a006a086a066a0456e835b90a0083c45c6a006aff6aff6aff6a006a0456e880b90a00668b57406a00526a016a066a006a086a0a6a0556e807b90a0083c4406a006a016a026a006a006a0556e852b90a006a006aff6aff6aff6a016a0556e840b90a00668b47406a00506a016a066a006a086a116a0656e8c7b80a0083c45c6a006a016a026a006a006a0656e812b90a006a006a016a026a046a016a0656e800b90a006a006a016a026a046a026a0656e8eeb80a0083c4546a006aff6aff6aff6a036a0656e8d9b80a00668b4f406a00516a016a066a006a086a186a0756e860b80a0083c4406a006a016a026a006a006a0756e8abb80a006a006a016a026a046a016a0756", dates: { "14": "1c0600060b07000612070006040800020f0800061d0800060d0900061b0900060a0a0006180a0006080b00060f0b00061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b03010604040106", "15": "1c0600060b07000612070006040800020f0800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b00061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b03010604040106", "16": "1c0600060b07000612070006040800020f0800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b00061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b03010604040106", "17": "1c060006040700060b0700061207000604080002080800060f080006160800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060b0b00020f0b00061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b03010604040106", "19": "1c0600061f060002040700060b0700061207000604080002080800060f080006160800061d0800060d09000614090006170900021b090006030a00060a0a0006110a0006180a0006010b0006080b00060b0b00020f0b00061a00010602010106090101061001010613010102170101060202010609020106100201061e020106060301060d030106140301061b0301061e03010204040106", "20": "1c0600061f060002040700060b0700061207000604080002080800060f080006160800061d0800060d09000614090006170900021b090006030a00060a0a0006110a0006180a0006010b0006080b00060b0b00020f0b00061a00010602010106090101061001010613010102170101060202010609020106100201061e020106060301060d030106140301061b0301061e03010204040106", "21": "1c0600061f060002040700060b0700061207000604080002080800060f08000616080006190800021d0800060d09000614090006170900021b090006030a00060a0a00060d0a0002110a0006180a0006010b0006080b00060b0b00020f0b00061a0001061d0001020201010609010106100101061301010217010106020201060902010610020106130201021e020106060301060d030106140301061b0301061e03010204040106", "22": "1c0600061f060002040700060b0700061207000604080002080800060f08000616080006190800021d0800060d09000614090006170900021b090006030a00060a0a00060d0a0002110a0006180a0006010b0006080b00060b0b00020f0b00061a0001061d0001020201010609010106100101061301010217010106020201060902010610020106130201021e020106060301060d030106140301061b0301061e03010204040106", "23": "1c0600061f060002040700060b0700060e0700021207000604080002080800060f08000616080006190800021d0800060d09000614090006170900021b090006030a00060a0a00060d0a0002110a0006180a00061b0a0002010b0006080b00060b0b00020f0b00061a0001061d000102020101060901010610010106130101021701010602020106050201020902010610020106130201021e02010606030106090301020d030106140301061b0301061e03010204040106", "24": "1c0600061f060002040700060b0700060e0700021207000604080002080800060f08000616080006190800021d0800060d09000614090006170900021b090006030a00060a0a00060d0a0002110a0006180a00061b0a0002010b0006080b00060b0b00020f0b00061a0001061d000102020101060901010610010106130101021701010602020106050201020902010610020106130201021e02010606030106090301020d030106140301061b0301061e03010204040106" } };
var Turkish_Premier_Division = { clubs: 18, rounds: 34, roundsMem: 5231190, roundsAt: 5231197, tableMem: 0, clubsAt: 5234136, at: 5231323, code: "6849d38f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e847ced8ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e882ced8ff83c41ceb9d59e95e0a0000", min: 14, max: 20, old: "668b47406a00506a016a066a006a076a0d6a0056e86cced8ff6a006a016a016a056a006a0056e8baced8ff83c4406a006a016a026a046a016a0056e8a5ced8ff6a006aff6aff6aff6a026a0056e893ced8ff668b4f406a00516a016a066a006a076a146a0156e81aced8ff83c45c6a006a016a016a056a006a0156e865ced8ff6a006a016a026a046a016a0156e853ced8ff6a006aff6aff6aff6a026a0156e841ced8ff668b574083c4546a00526a016a066a006a076a1b6a0256e8c5cdd8ff6a006a016a016a056a006a0256e813ced8ff83c4406a006a016a026a046a016a0256e8fecdd8ff6a006aff6aff6aff6a026a0256e8eccdd8ff668b47406a00506a016a066a006a086a0a6a0356e873cdd8ff83c45c6a006a016a016a056a006a0356e8becdd8ff6a006a016a026a046a016a0356e8accdd8ff6a006aff6aff6aff6a026a0356e89acdd8ff668b4f4083c4546a00516a016a066a006a086a116a0456e81ecdd8ff6a006a016a016a056a006a0456e86ccdd8ff83c4406a006a016a026a046a016a0456e857cdd8ff6a006aff6aff6aff6a026a0456e845cdd8ff668b57406a00526a016a066a006a086a186a0556e8ccccd8ff83c45c6a006a016a016a056a006a0556e817cdd8ff6a006a016a026a046a016a0556e805cdd8ff6a006aff6aff6aff6a026a0556e8f3ccd8ff668b474083c4546a00506a016a066a006a096a016a0656e877ccd8ff6a006a016a016a066a006a0656e8c5ccd8ff83c4406a006a016a026a046a016a0656e8b0ccd8ff6a00", dates: { "14": "0b0700061907000608080006160800061d0800060d0900061b0900060a0a0006180a0006080b00060f0b0006130001060201010610010106170101060202010609020106100201061e020106060301060d030106140301061b030106040401060b04010612040106", "15": "0b0700061907000608080006160800061d0800060d0900061b0900060a0a0006110a0006180a0006010b0006080b00060f0b0006130001061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b030106040401060b04010612040106", "16": "0b0700061907000608080006160800061d0800060d0900061b0900060a0a0006110a0006180a0006010b0006080b00060f0b0006130001061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b030106040401060b04010612040106", "17": "0b0700061207000619070006080800060f080006160800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006130001061a000106020101060901010610010106170101060202010609020106100201061e020106060301060d030106140301061b030106040401060b04010612040106", "19": "0b0700060e0700021207000619070006080800060f080006160800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060b0b00020f0b0006130001061a000106020101060901010610010106170101061a0101020202010609020106100201061e020106060301060d030106140301061b030106040401060b0401060e04010212040106", "20": "0b0700060e0700021207000619070006080800060f080006160800061d0800060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060b0b00020f0b0006130001061a000106020101060901010610010106170101061a0101020202010609020106100201061e020106060301060d030106140301061b030106040401060b0401060e04010212040106" } };
var Turkish_2__Division_Category_A = { clubs: 20, rounds: 38, roundsMem: 5237222, roundsAt: 5237229, tableMem: 5239132, clubsAt: 5239142, at: 5237355, code: "68d9ea8f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8b7b6d8ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f2b6d8ff83c41ceb9d59e966060000", min: 16, max: 20, old: "668b47406a00506a016a066a006a076a0d6a0056e8dcb6d8ff6a006aff6aff6aff6a006a0056e82ab7d8ff668b4f4083c4406a00516a016a066a006a076a146a0156e8aeb6d8ff6a006aff6aff6aff6a006a0156e8fcb6d8ff668b574083c4406a00526a016a066a006a076a1b6a0256e880b6d8ff6a006aff6aff6aff6a006a0256e8ceb6d8ff668b474083c4406a00506a016a066a006a086a036a0356e852b6d8ff6a006aff6aff6aff6a006a0356e8a0b6d8ff83c4406a00668b4f40516a016a066a006a086a0a6a0456e824b6d8ff6a006aff6aff6aff6a006a0456e872b6d8ff668b574083c4406a00526a016a066a006a086a116a0556e8f6b5d8ff6a006aff6aff6aff6a006a0556e844b6d8ff668b474083c4406a00506a016a066a006a086a186a0656e8c8b5d8ff6a006aff6aff6aff6a006a0656e816b6d8ff668b4f4083c4406a00516a016a066a006a096a016a0756e89ab5d8ff6a006aff6aff6aff6a006a0756e8e8b5d8ff668b574083c4406a00526a016a066a006a096a086a0856e86cb5d8ff6a006aff6aff6aff6a006a0856e8bab5d8ff668b474083c4406a00506a016a066a006a096a0f6a0956e83eb5d8ff6a006aff6aff6aff6a006a0956e88cb5d8ff668b4f4083c4406a00516a016a066a006a096a166a0a56e810b5d8ff6a006aff6aff6aff6a006a0a56e85eb5d8ff668b574083c4406a00526a016a066a006a096a1d6a0b56e8e2b4d8ff6a006aff6aff6aff6a006a0b56e830b5d8ff668b474083c4406a00506a016a066a006a0a", dates: { "16": "0b0700061907000608080006160800060609000614090006030a0006110a0006010b0006080b00060f0b0006130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b0401061204010619040106", "17": "0b070006190700060808000616080006060900060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b0401061204010619040106", "18": "0b070006190700060808000616080006060900060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b0401061204010619040106", "19": "0b070006120700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a0006110a0006180a0006010b0006080b00060f0b0006130001061a00010602010106090101061001010617010106020201060902010610020106170201061e020106060301060d030106140301061b030106040401060b0401061204010619040106" } };
var Dutch_Premier_Division = { clubs: 18, rounds: 34, roundsMem: 2062598, roundsAt: 2062605, tableMem: 2065468, clubsAt: 2065478, at: 2062731, code: "68f9795f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e89727090083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8d227090083c41ceb9d59e9280a0000", min: 14, max: 20, old: "668b47406a00506a026a056a006a076a0e6a0056e8bc2709006a006a016a026a046a006a0056e80a28090083c4406a006a016a026a066a016a0056e8f52709006a006aff6aff6aff6a026a0056e8e3270900668b4f406a00516a026a056a006a076a156a0156e86a27090083c45c6a006a016a026a046a006a0156e8b52709006a006a016a026a066a016a0156e8a32709006a006aff6aff6aff6a026a0156e891270900668b574083c4546a00526a026a056a006a076a1c6a0256e8152709006a006a016a026a046a006a0256e86327090083c4406a006a016a026a066a016a0256e84e2709006a006aff6aff6aff6a026a0256e83c270900668b47406a00506a026a056a006a086a0b6a0356e8c326090083c45c6a006a016a026a046a006a0356e80e2709006a006a016a026a066a016a0356e8fc2609006a006aff6aff6aff6a026a0356e8ea260900668b4f4083c4546a00516a026a026a006a086a0f6a0456e86e2609006a006a016a026a016a006a0456e8bc26090083c4406a006aff6aff6aff6a016a0456e8a7260900668b57406a00526a026a056a006a086a126a0556e82e26090083c4406a006a016a026a046a006a0556e8792609006a006a016a026a066a016a0556e8672609006a006aff6aff6aff6a026a0556e855260900668b474083c4546a00506a026a056a006a086a196a0656e8d92509006a006a016a026a046a006a0656e82726090083c4406a006a016a026a066a016a0656e8122609006a006aff6aff6aff6a026a0656e800260900668b", dates: { "14": "110700051f0700050e0800051c08000505090005100900021a090005090a0005170a0005070b00050e0b0005150b0005080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a030105040401060b040106", "15": "11070005180700051f0700050e080005150800051c0800050509000510090002130900051a090005090a0005170a00051e0a0005070b00050e0b0005150b0005080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a030105040401060b040106", "16": "11070005180700051f0700050e080005150800051c0800050509000510090002130900051a090005090a0005170a00051e0a0005070b00050e0b0005150b0005080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a030105040401060b040106", "17": "11070005180700051f0700050e08000512080002150800051c080005020900020509000510090002130900051a090005090a0005170a00051e0a0005070b00050e0b0005150b0005080101050c0101020f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010504040106070401020b040106", "19": "1107000515070002180700051f0700050e08000512080002150800051c080005020900020509000510090002130900051a090005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005150b0005080101050c0101020f0101051601010501020105080201050f020105160201051a0201021d020105050301050c030105130301051a03010504040106070401020b040106", "20": "1107000515070002180700051f0700050e08000512080002150800051c080005020900020509000510090002130900051a090005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005150b0005080101050c0101020f0101051601010501020105080201050f020105160201051a0201021d020105050301050c030105130301051a03010504040106070401020b040106" } };
var Dutch_First_Division = { clubs: 18, rounds: 34, roundsMem: 2054086, roundsAt: 2054093, tableMem: 2056780, clubsAt: 2056790, at: 2054165, code: "6883585f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e80d49090083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e84849090083c41ceb9d59e9bb070000", min: 14, max: 22, old: "668b47406a00506a026a056a006a076a0e6a0056e8324909006a006a016a026a006a006a0056e88049090083c4406a006aff6aff6aff6a016a0056e86b490900668b4f406a00516a026a056a006a076a156a0156e8f248090083c4406a006a016a026a006a006a0156e83d4909006a006aff6aff6aff6a016a0156e82b490900668b57406a00526a026a056a006a076a1c6a0256e8b248090083c45c6a006a016a026a006a006a0256e8fd4809006a006aff6aff6aff6a016a0256e8eb480900668b47406a00506a026a056a006a086a0b6a0356e87248090083c45c6a006a016a026a006a006a0356e8bd4809006a006aff6aff6aff6a016a0356e8ab480900668b4f406a00516a026a026a006a086a0f6a0456e83248090083c45c6a006aff6aff6aff6a006a0456e87d480900668b57406a00526a026a056a006a086a126a0556e80448090083c4406a006a016a026a006a006a0556e84f4809006a006aff6aff6aff6a016a0556e83d480900668b47406a00506a026a056a006a086a196a0656e8c447090083c45c6a006a016a026a006a006a0656e80f4809006a006aff6aff6aff6a016a0656e8fd470900668b4f406a00516a026a026a006a086a1d6a0756e88447090083c45c6a006aff6aff6aff6a006a0756e8cf470900668b57406a00526a026a056a006a096a026a0856e85647090083c4406a006a016a026a006a006a0856e8a14709006a006aff6aff6aff6a016a0856e88f470900668b47406a00506a026a026a006a096a0d6a0956e81647090083c45c6a006aff6aff6aff6a006a0956e861470900668b4f406a00516a026a056a006a096a106a0a56e8e846090083c4406a", dates: { "14": "110700051f0700050e0800051c08000505090005100900021a090005090a0005170a0005070b00050e0b0005150b0005080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a030105040401060b040106", "15": "11070005180700051f0700050e080005150800051c0800050509000510090002130900051a090005090a0005170a00051e0a0005070b00050e0b0005150b0005080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a030105040401060b040106", "16": "11070005180700051f0700050e080005150800051c0800050509000510090002130900051a090005090a0005170a00051e0a0005070b00050e0b0005150b0005080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a030105040401060b040106", "17": "11070005180700051f0700050e08000512080002150800051c080005020900020509000510090002130900051a090005090a0005170a00051e0a0005070b00050e0b0005150b0005080101050c0101020f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010504040106070401020b040106", "19": "1107000515070002180700051f0700050e08000512080002150800051c080005020900020509000510090002130900051a090005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005150b0005080101050c0101020f0101051601010501020105080201050f020105160201051a0201021d020105050301050c030105130301051a03010504040106070401020b040106", "20": "1107000515070002180700051f0700050e08000512080002150800051c080005020900020509000510090002130900051a090005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005150b0005080101050c0101020f0101051601010501020105080201050f020105160201051a0201021d020105050301050c030105130301051a03010504040106070401020b040106", "21": "1107000515070002180700051f070005040800020e08000512080002150800051c080005020900020509000510090002130900051a0900051e090002090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005150b0005080101050c0101020f010105160101050102010505020102080201050f020105160201051a0201021d020105050301050c03010510030102130301051a03010504040106070401020b040106", "22": "1107000515070002180700051f070005040800020e08000512080002150800051c080005020900020509000510090002130900051a0900051e090002090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005150b0005080101050c0101020f010105160101050102010505020102080201050f020105160201051a0201021d020105050301050c03010510030102130301051a03010504040106070401020b040106" } };
var Belgian_First_Division = { clubs: 18, rounds: 34, roundsMem: 122950, roundsAt: 122957, tableMem: 125116, clubsAt: 125126, at: 123083, code: "6839e141008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e857c0260083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e892c0260083c41ceb9d59e961070000", min: 14, max: 20, old: "668b47406a00506a026a056a006a076a0c6a0056e87cc026006a006a016a026a046a006a0056e8cac0260083c4406a006aff6aff6aff6a016a0056e8b5c02600668b4f406a00516a026a056a006a076a136a0156e83cc0260083c4406a006a016a026a046a006a0156e887c026006a006aff6aff6aff6a016a0156e875c02600668b57406a00526a026a056a006a076a1a6a0256e8fcbf260083c45c6a006aff6aff6aff6a006a0256e847c02600668b47406a00506a026a026a006a086a066a0356e8cebf260083c4406a006aff6aff6aff6a006a0356e819c02600668b4f406a00516a026a056a006a086a096a0456e8a0bf260083c4406a006aff6aff6aff6a006a0456e8ebbf2600668b57406a00526a026a056a006a086a106a0556e872bf260083c4406a006a016a026a046a006a0556e8bdbf26006a006aff6aff6aff6a016a0556e8abbf2600668b47406a00506a026a056a006a086a176a0656e832bf260083c45c6a006a016a026a046a006a0656e87dbf26006a006aff6aff6aff6a016a0656e86bbf2600668b4f406a00516a026a056a006a086a1e6a0756e8f2be260083c45c6a006a016a026a046a006a0756e83dbf26006a006aff6aff6aff6a016a0756e82bbf2600668b57406a00526a026a056a006a096a0e6a0856e8b2be260083c45c6a006aff6aff6aff6a006a0856e8fdbe2600668b47406a00506a026a056a006a096a156a0956e884be260083c4406a006aff6aff6aff6a006a0956e8cfbe2600668b4f406a00516a026a056a006a096a1c", dates: { "14": "0a07000518070005040800020e0800051c0800050c0900051a090005090a0005170a0005070b0005120b00021200010501010105080101050f01010501020105080201050f0201051d020105050301050c030105130301051a030105030401050b04010612040106", "15": "0a07000518070005040800020e0800051c0800050c090005130900051a090005090a0005100a0005170a00051e0a0005070b0005120b0002120001051900010501010105080101050f01010501020105080201050f0201051d020105050301050c030105130301051a030105030401050b04010612040106", "16": "0a07000518070005040800020e0800051c0800050c090005130900051a090005090a0005100a0005170a00051e0a0005070b0005120b0002120001051900010501010105080101050f01010501020105080201050f0201051d020105050301050c030105130301051a030105030401050b04010612040106", "17": "0a070005110700051807000504080002070800050e080005150800051c0800050c090005130900051a090005090a0005100a0005170a00051e0a0005070b00050e0b0005120b0002120001051900010501010105080101050f01010501020105080201050f0201051d020105050301050c030105130301051a030105030401050b04010612040106", "19": "0a070005110700051807000504080002070800050e080005150800051c0800050c09000513090005170900021a090005090a0005100a0005170a00051e0a0005070b00050e0b0005120b000212000105160001021900010501010105080101050f0101050102010505020102080201050f0201051d020105050301050c030105130301051a030105030401050b0401060e04010212040106", "20": "0a070005110700051807000504080002070800050e080005150800051c0800050c09000513090005170900021a090005090a0005100a0005170a00051e0a0005070b00050e0b0005120b000212000105160001021900010501010105080101050f0101050102010505020102080201050f0201051d020105050301050c030105130301051a030105030401050b0401060e04010212040106" } };
var Belgian_Second_Division = { clubs: 18, rounds: 34, roundsMem: 127866, roundsAt: 127873, tableMem: 130428, clubsAt: 130438, at: 127943, code: "6835f441008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e85bad260083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e896ad260083c41ceb9d59e931050000", min: 14, max: 20, old: "668b474053506a026a02536a076a175356e883ad2600536aff6aff6aff535356e8d4ad2600668b4f4083c44053516a026a02536a076a1e6a0156e85aad2600536aff6aff6aff536a0156e8aaad2600668b574083c44053526a016a06536a086a036a0256e830ad2600536aff6aff6aff536a0256e880ad2600668b474083c44053506a016a06536a086a0a6a0356e806ad2600536aff6aff6aff536a0356e856ad260083c44053668b4f40516a016a06536a086a116a0456e8dcac2600536aff6aff6aff536a0456e82cad2600668b574083c44053526a016a06536a086a186a0556e8b2ac2600536aff6aff6aff536a0556e802ad2600668b474083c44053506a016a06536a096a016a0656e888ac2600536aff6aff6aff536a0656e8d8ac2600668b4f4083c44053516a016a06536a096a086a0756e85eac2600536aff6aff6aff536a0756e8aeac2600668b574083c44053526a016a06536a096a0f6a0856e834ac2600536aff6aff6aff536a0856e884ac2600668b474083c44053506a016a06536a096a166a0956e80aac2600536aff6aff6aff536a0956e85aac2600668b4f4083c44053516a016a06536a096a1d6a0a56e8e0ab2600536aff6aff6aff536a0a56e830ac2600668b574083c44053526a016a06536a0a6a0c6a0b56e8b6ab2600536aff6aff6aff536a0b56e806ac2600668b474083c44053506a016a06536a0a6a136a0c56e88cab2600536aff6aff6aff536a0c56e8dcab2600668b4f4083c44053516a016a06536a0a6a1a6a0d56e862ab2600", dates: { "14": "15070002010800060f0800061d0800060d0900061b0900060a0a0006180a0006080b00060f0b000605000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b03010604040106", "15": "15070002010800060f0800061d0800060d090006140900061b0900060a0a0006110a0006180a0006010b0006080b00060f0b0006050001060c000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b03010604040106", "16": "15070002010800060f0800061d0800060d090006140900061b0900060a0a0006110a0006180a0006010b0006080b00060f0b0006050001060c000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b03010604040106", "17": "150700021c07000201080006080800060f080006160800061d080006060900060d090006140900061b0900060a0a0006110a0006180a0006010b0006080b00060f0b0006050001060c000106130001061a0001060201010609010106100101061701010602020106090201061002010617020106060301060d030106140301061b03010604040106", "19": "150700021c07000201080006080800060f080006160800061d080006060900060d090006140900061b0900061e0900020a0a0006110a0006180a0006010b0006080b00060f0b000605000106080001020c000106130001061a000106020101060901010610010106170101060202010605020102090201061002010617020106060301060d030106140301061b0301061e03010204040106", "20": "150700021c07000201080006080800060f080006160800061d080006060900060d090006140900061b0900061e0900020a0a0006110a0006180a0006010b0006080b00060f0b000605000106080001020c000106130001061a000106020101060901010610010106170101060202010605020102090201061002010617020106060301060d030106140301061b0301061e03010204040106" } };
var French_First_Division = { clubs: 18, rounds: 34, roundsMem: 0, roundsAt: 0, tableMem: 0, clubsAt: 0, always: 1, more: [[1816238, "r", 34], [1816245, "r", 38], [1819337, "n", 18], [1819345, "n", 20]], at: 1816419, code: "68d1b75b008b0c240fbe0185c0785983042406a840752c6a000fbf5340520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bfe90c0083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8fae90c0083c41ceb9d59e9c30a0000", min: 18, max: 20, old: "668b4b40576a00516a026a056a006a066a1f6a0056e8e3e90c006a006a016a016a066a006a0056e831ea0c0083c4406a006a016a026a066a016a0056e81cea0c006a006aff6aff6aff6a026a0056e80aea0c00668b53406a00526a026a046a006a076a066a0156e891e90c0083c45c6a006aff6aff6aff6a006a0156e8dce90c00668b43406a00506a026a056a006a076a0e6a0256e863e90c0083c4406a006a016a016a046a006a0256e8aee90c006a006a016a026a046a016a0256e89ce90c006a006aff6aff6aff6a026a0256e88ae90c00668b4b4083c4546a00516a026a046a006a076a146a0356e80ee90c006a006aff6aff6aff6a006a0356e85ce90c00668b534083c4406a00526a026a056a006a076a1c6a0456e8e0e80c006a006a016a016a066a006a0456e82ee90c0083c4406a006a016a026a066a016a0456e819e90c006a006aff6aff6aff6a026a0456e807e90c00668b43406a00506a026a046a006a086a0a6a0556e88ee80c0083c45c6a006aff6aff6aff6a006a0556e8d9e80c00668b4b406a00516a026a056a006a086a126a0656e860e80c0083c4406a006a016a016a066a006a0656e8abe80c006a006a016a026a066a016a0656e899e80c006a006aff6aff6aff6a026a0656e887e80c00668b534083c4546a00526a026a046a006a086a196a0756e80be80c006a006aff6aff6aff6a006a0756e859e80c00668b434083c4406a00506a026a056a006a096a026a0856e8dde70c006a006a016a016a046a006a0856e82be80c0083c4406a00", dates: { "18": "030700050907000411070005170700041f0700050d080004150800051b080004050900050f0900011a090005020a0005090a00050d0a0002160a00041e0a0005060b00040e0b0005150b00050b00010512000105190001051d00010208010105130101021c010104080201050f02010516020105050301050c0301051a0301050a04010511040105", "19": "030700050907000411070005170700041f0700050d080004150800051b080004050900050f090001120900041a090005020a0005090a00050d0a0002160a00041e0a0005060b00040e0b0005120b0002150b00050b00010512000105190001051d00010205010102080101051301010201020105080201050f02010516020105050301050c0301051a0301050a0401050e04010211040105", "20": "030700050907000411070005170700041f0700050d080004150800051b080004050900050f090001120900041a090005020a0005090a00050d0a0002160a00041e0a0005060b00040e0b0005120b0002150b00050b00010512000105190001051d00010205010102080101051301010201020105080201050f02010516020105050301050c0301051a0301050a0401050e04010211040105" } };
var French_Second_Division = { clubs: 20, rounds: 38, roundsMem: 1828438, roundsAt: 1828445, tableMem: 1830685, clubsAt: 1830693, at: 1828571, code: "6849e75b008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e847ba0c0083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e882ba0c0083c41ceb9d59e9ad070000", min: 18, max: 22, old: "668b47406a00506a026a056a006a066a1f6a0056e86cba0c006a006a016a016a056a006a0056e8baba0c0083c4406a006aff6aff6aff6a016a0056e8a5ba0c00668b4f406a00516a026a056a006a076a076a0156e82cba0c0083c4406a006aff6aff6aff6a006a0156e877ba0c00668b57406a00526a026a046a006a076a0d6a0256e8feb90c0083c4406a006aff6aff6aff6a006a0256e849ba0c00668b47406a00506a026a016a006a076a126a0356e8d0b90c0083c4406a006aff6aff6aff6a006a0356e81bba0c00668b4f406a00516a026a056a006a076a156a0456e8a2b90c0083c4406a006a016a016a056a006a0456e8edb90c006a006aff6aff6aff6a016a0456e8dbb90c00668b57406a00526a026a046a006a076a1b6a0556e862b90c0083c45c6a006aff6aff6aff6a006a0556e8adb90c00668b47406a00506a026a046a006a086a036a0656e834b90c0083c4406a006aff6aff6aff6a006a0656e87fb90c00668b4f406a00516a026a016a006a086a076a0756e806b90c0083c4406a006aff6aff6aff6a006a0756e851b90c00668b57406a00526a026a056a006a086a0b6a0856e8d8b80c0083c4406a006a016a016a056a006a0856e823b90c006a006aff6aff6aff6a016a0856e811b90c00668b47406a00506a026a056a006a086a126a0956e898b80c0083c45c6a006a016a016a056a006a0956e8e3b80c006a006aff6aff6aff6a016a0956e8d1b80c00668b4f406a00516a026a056a006a086a196a0a56e858b80c0083c45c6a006a016a016a056a006a0a56e8a3b80c006a006aff6aff6aff6a016a0a56e891b80c00668b57406a00526a026a046a006a096a016a0b", dates: { "18": "030700050a07000510070004180700051e070004060800040e080005150800051c080005040900040b090004130900051a090005020a0005090a00050f0a0004170a0005070b00050e0b0005120001051d000102080101051301010201020105080201051502010419020101050301050c0301051203010419030104020401040a04010511040105", "19": "030700050a0700051007000414070001180700051e070004060800040a0800010e080005150800051c080005040900040b090004130900051a090005020a0005090a00050c0a00010f0a0004170a0005070b00050e0b0005120001051d00010205010102080101051301010201020105080201051502010419020101050301050c0301051203010419030104020401040a04010511040105", "21": "030700050a0700051007000414070001180700051e070004060800040a0800010e08000515080005190800021c080005040900040b09000410090002130900051a090005020a0005090a00050c0a00010f0a0004170a0005070b00050b0b00020e0b0005120001051d00010205010102080101051301010201020105080201051502010419020101050301050c0301051203010419030104020401040a0401050e04010211040105", "22": "030700050a0700051007000414070001180700051e070004060800040a0800010e08000515080005190800021c080005040900040b09000410090002130900051a090005020a0005090a00050c0a00010f0a0004170a0005070b00050b0b00020e0b0005120001051d00010205010102080101051301010201020105080201051502010419020101050301050c0301051203010419030104020401040a0401050e04010211040105" } };
var Danish_Premier_Division = { clubs: 12, rounds: 33, roundsMem: 1386806, roundsAt: 1386813, tableMem: 1390812, clubsAt: 1390822, at: 1386939, code: "68292a55008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e86777130083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8a277130083c41ceb9d59e9220a0000", meet: 3, meets: { "8": 4, "10": 3, "12": 3 }, meetAt: { at: 1391107, old: "ba03000000b10233c0576689563c", new: "6a035ab10233c05766c7463cNN00" }, min: 8, max: 16, old: "668b47406a00506a016a066a006a066a1b6a0056e88c7713006a006a016a026a066a006a0056e8da77130083c4406a006a016a026a006a016a0056e8c57713006a006aff6aff6aff6a026a0056e8b3771300668b4f406a00516a016a066a006a076a036a0156e83a77130083c45c6a006a016a026a066a006a0156e8857713006a006a016a026a006a016a0156e8737713006a006aff6aff6aff6a026a0156e861771300668b574083c4546a00526a016a066a006a076a0a6a0256e8e57613006a006a016a026a066a006a0256e83377130083c4406a006a016a026a006a016a0256e81e7713006a006aff6aff6aff6a026a0256e80c771300668b47406a00506a016a066a006a076a116a0356e89376130083c45c6a006a016a026a066a006a0356e8de7613006a006a016a026a006a016a0356e8cc7613006a006aff6aff6aff6a026a0356e8ba761300668b4f4083c4546a00516a016a066a006a076a186a0456e83e7613006a006a016a026a066a006a0456e88c76130083c4406a006a016a026a006a016a0456e8777613006a006aff6aff6aff6a026a0456e865761300668b57406a00526a016a066a006a076a1f6a0556e8ec75130083c45c6a006a016a026a066a006a0556e8377613006a006a016a026a006a", dates: { "8": "1c0600060b0700061907000608080006160800061d080006060900060d090006140900061b090006030a00060a0a0006110a0006180a000610020106170201061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "9": "1c0600060b0700061907000608080006160800060609000614090006030a0006110a0006180a0006100201061e0201060d0301061b0301060b04010619040106080501060f050106", "10": "1c0600060b070006190700060808000616080006060900060d090006140900061b090006030a00060a0a0006110a0006180a000610020106170201061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "11": "1c0600060b0700061907000608080006160800060609000614090006030a0006110a0006180a0006100201061e0201060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "13": "1c0600060b07000619070006080800061608000606090006140900061b090006030a00060a0a0006110a0006180a000610020106170201061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "14": "1c0600060b07000619070006080800061608000606090006140900061b090006030a00060a0a0006110a0006180a000610020106170201061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "15": "1c0600060b0700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a0006110a0006180a000610020106170201061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "16": "1c0600060b0700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a0006110a0006180a000610020106170201061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106" } };
var Danish_First_Division = { clubs: 16, rounds: 30, roundsMem: 1382886, roundsAt: 1382893, tableMem: 1385116, clubsAt: 1385126, at: 1383019, code: "68d91a55008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8b786130083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f286130083c41ceb9d59e99f070000", min: 12, max: 18, old: "668b47406a00506a016a066a006a076a036a0056e8dc8613006a006aff6aff6aff6a006a0056e82a871300668b4f4083c4406a00516a016a066a006a076a0a6a0156e8ae8613006a006aff6aff6aff6a006a0156e8fc861300668b574083c4406a00526a016a066a006a076a116a0256e8808613006a006aff6aff6aff6a006a0256e8ce861300668b474083c4406a00506a016a066a006a076a186a0356e8528613006a006aff6aff6aff6a006a0356e8a086130083c4406a00668b4f40516a016a066a006a076a1f6a0456e8248613006a006aff6aff6aff6a006a0456e872861300668b574083c4406a00526a016a066a006a086a076a0556e8f68513006a006aff6aff6aff6a006a0556e844861300668b474083c4406a00506a016a066a006a086a0e6a0656e8c88513006a006aff6aff6aff6a006a0656e816861300668b4f4083c4406a00516a016a066a006a086a156a0756e89a8513006a006aff6aff6aff6a006a0756e8e8851300668b574083c4406a00526a016a066a006a086a1c6a0856e86c8513006a006aff6aff6aff6a006a0856e8ba851300668b474083c4406a00506a016a066a006a096a056a0956e83e8513006a006aff6aff6aff6a006a0956e88c851300668b4f4083c4406a00516a016a066a006a096a0c6a0a56e8108513006a006aff6aff6aff6a006a0a56e85e851300668b574083c4406a00526a016a066a00", dates: { "12": "0407000612070006010800060f0800061d0800060d0900061b090006030a00060a0a000610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "13": "040700061207000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a000610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "14": "040700061207000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a000610020106170201061e020106060301060d030106140301061b030106040401060b04010612040106190401060105010608050106", "15": "040700060b070006120700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a000610020106170201061a0201021e02010606030106090301020d030106140301061b030106040401060b04010612040106190401060105010608050106", "17": "04070006070700020b070006120700061907000601080006080800060f08000612080002160800061d080006060900060d090006140900061b090006030a0006060a00020a0a000610020106170201061a0201021e02010606030106090301020d030106140301061b030106040401060b0401061204010619040106010501060405010208050106", "18": "04070006070700020b070006120700061907000601080006080800060f08000612080002160800061d080006060900060d090006140900061b090006030a0006060a00020a0a000610020106170201061a0201021e02010606030106090301020d030106140301061b030106040401060b0401061204010619040106010501060405010208050106" } };
var Danish_Second_Division = { clubs: 16, rounds: 30, roundsMem: 1393062, roundsAt: 1393069, tableMem: 1395276, clubsAt: 1395286, at: 1393195, code: "68994255008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8f75e130083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8325f130083c41ceb9d59e997070000", min: 12, max: 18, old: "668b47406a00506a016a066a006a076a026a0056e81c5f13006a006aff6aff6aff6a006a0056e86a5f1300668b4f4083c4406a00516a016a066a006a076a096a0156e8ee5e13006a006aff6aff6aff6a006a0156e83c5f1300668b574083c4406a00526a016a066a006a076a106a0256e8c05e13006a006aff6aff6aff6a006a0256e80e5f1300668b474083c4406a00506a016a066a006a076a176a0356e8925e13006a006aff6aff6aff6a006a0356e8e05e130083c4406a00668b4f40516a016a066a006a076a1e6a0456e8645e13006a006aff6aff6aff6a006a0456e8b25e1300668b574083c4406a00526a016a066a006a086a066a0556e8365e13006a006aff6aff6aff6a006a0556e8845e1300668b474083c4406a00506a016a066a006a086a0d6a0656e8085e13006a006aff6aff6aff6a006a0656e8565e1300668b4f4083c4406a00516a016a066a006a086a146a0756e8da5d13006a006aff6aff6aff6a006a0756e8285e1300668b574083c4406a00526a016a066a006a086a1b6a0856e8ac5d13006a006aff6aff6aff6a006a0856e8fa5d1300668b474083c4406a00506a016a066a006a096a046a0956e87e5d13006a006aff6aff6aff6a006a0956e8cc5d1300668b4f4083c4406a00516a016a066a006a096a0b6a0a56e8505d13006a006aff6aff6aff6a006a0a56e89e5d1300668b574083c4406a00526a016a066a00", dates: { "12": "0407000612070006010800060f0800061d0800060d090006140900061b090006030a00060a0a00061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "13": "04070006120700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a00061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "14": "04070006120700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a00061e020106060301060d030106140301061b030106040401060b040106120401061904010601050106080501060f050106", "15": "040700060b070006120700061907000601080006080800060f080006160800061d080006060900060d090006140900061b090006030a00060a0a00061e02010602030102060301060d03010610030102140301061b030106040401060b0401060e040102120401061904010601050106080501060f050106", "17": "04070006070700020b070006120700061907000601080006080800060f08000612080002160800061d080006060900060d090006140900061b090006030a0006060a00020a0a00061e02010602030102060301060d03010610030102140301061b030106040401060b0401060e040102120401061904010601050106080501060b0501020f050106", "18": "04070006070700020b070006120700061907000601080006080800060f08000612080002160800061d080006060900060d090006140900061b090006030a0006060a00020a0a00061e02010602030102060301060d03010610030102140301061b030106040401060b0401060e040102120401061904010601050106080501060b0501020f050106" } };
var Croatian_First_Division = { clubs: 16, rounds: 30, roundsMem: 1130777, roundsAt: 1130784, tableMem: 1132476, clubsAt: 1132486, at: 1130853, code: "68d34151008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bd5f170083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f85f170083c41ceb9d59e989040000", meet: 2, meets: { "12": 3 }, meetAt: { at: 1132774, old: "b902000000bb0100000033c05766894e3c", new: "6a02596a015b33c05766c7463cNN009090" }, min: 12, max: 18, old: "668b474053506a016a05536a066a185356e8e55f1700536aff6aff6aff535356e836601700668b4f4083c44053516a016a05536a066a1f6a0156e8bc5f1700536aff6aff6aff536a0156e80c601700668b574083c44053526a016a05536a076a1c6a0256e8925f1700536aff6aff6aff536a0256e8e25f1700668b474083c44053506a026a01536a086a076a0356e8685f1700536aff6aff6aff536a0356e8b85f170083c44053668b4f40516a016a05536a086a0b6a0456e83e5f1700536aff6aff6aff536a0456e88e5f1700668b574083c44053526a016a05536a086a126a0556e8145f1700536aff6aff6aff536a0556e8645f1700668b474083c44053506a016a05536a086a196a0656e8ea5e1700536aff6aff6aff536a0656e83a5f1700668b4f4083c44053516a016a05536a096a026a0756e8c05e1700536aff6aff6aff536a0756e8105f1700668b574083c44053526a026a01536a096a0c6a0856e8965e1700536aff6aff6aff536a0856e8e65e1700668b474083c44053506a016a05536a096a106a0956e86c5e1700536aff6aff6aff536a0956e8bc5e1700668b4f4083c44053516a016a05536a096a176a0a56e8425e1700536aff6aff6aff536a0a56e8925e1700668b574083c44053526a016a05536a096a1e6a0b56e8185e1700536aff6aff6aff536a0b56e8685e1700668b474083c44053506a016a05536a0a6a066a0c", dates: { "12": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d020105050301050c030105130301051a0301051e03010203040105", "13": "1b060005030700051f0700050a080001150800051c080005050900050f0900011a090005020a0005090a0005170a00051e0a0005070b00050e0b00051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "14": "1b060005030700051f0700050a080001150800051c080005050900050f0900011a090005020a0005090a0005170a00051e0a0005070b00050e0b00051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "15": "1b060005030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a0005170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d020105050301050c030105130301051a03010503040105", "17": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d02010502030102050301050c030105130301051a0301051e03010203040105", "18": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d02010502030102050301050c030105130301051a0301051e03010203040105" } };
var Croatian_Second_Division_North = { clubs: 16, rounds: 30, roundsMem: 1136153, roundsAt: 1136160, tableMem: 1137852, clubsAt: 1137862, at: 1136229, code: "68d35651008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bd4a170083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f84a170083c41ceb9d59e989040000", min: 14, max: 18, old: "668b474053506a016a05536a066a185356e8e54a1700536aff6aff6aff535356e8364b1700668b4f4083c44053516a016a05536a066a1f6a0156e8bc4a1700536aff6aff6aff536a0156e80c4b1700668b574083c44053526a016a05536a076a1c6a0256e8924a1700536aff6aff6aff536a0256e8e24a1700668b474083c44053506a026a01536a086a076a0356e8684a1700536aff6aff6aff536a0356e8b84a170083c44053668b4f40516a016a05536a086a0b6a0456e83e4a1700536aff6aff6aff536a0456e88e4a1700668b574083c44053526a016a05536a086a126a0556e8144a1700536aff6aff6aff536a0556e8644a1700668b474083c44053506a016a05536a086a196a0656e8ea491700536aff6aff6aff536a0656e83a4a1700668b4f4083c44053516a016a05536a096a026a0756e8c0491700536aff6aff6aff536a0756e8104a1700668b574083c44053526a026a01536a096a0c6a0856e896491700536aff6aff6aff536a0856e8e6491700668b474083c44053506a016a05536a096a106a0956e86c491700536aff6aff6aff536a0956e8bc491700668b4f4083c44053516a016a05536a096a176a0a56e842491700536aff6aff6aff536a0a56e892491700668b574083c44053526a016a05536a096a1e6a0b56e818491700536aff6aff6aff536a0b56e868491700668b474083c44053506a016a05536a0a6a066a0c", dates: { "14": "1b060005030700051f0700050a080001150800051c080005050900050f0900011a090005020a0005090a0005170a00051e0a0005070b00050e0b00051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "15": "1b060005030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a0005170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d020105050301050c030105130301051a03010503040105", "17": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d02010502030102050301050c030105130301051a0301051e03010203040105", "18": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d02010502030102050301050c030105130301051a0301051e03010203040105" } };
var Croatian_Second_Division_South = { clubs: 16, rounds: 30, roundsMem: 1140537, roundsAt: 1140544, tableMem: 1142236, clubsAt: 1142246, at: 1140613, code: "68f36751008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e89d39170083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8d839170083c41ceb9d59e989040000", min: 14, max: 18, old: "668b474053506a016a05536a066a185356e8c5391700536aff6aff6aff535356e8163a1700668b4f4083c44053516a016a05536a066a1f6a0156e89c391700536aff6aff6aff536a0156e8ec391700668b574083c44053526a016a05536a076a1c6a0256e872391700536aff6aff6aff536a0256e8c2391700668b474083c44053506a026a01536a086a076a0356e848391700536aff6aff6aff536a0356e89839170083c44053668b4f40516a016a05536a086a0b6a0456e81e391700536aff6aff6aff536a0456e86e391700668b574083c44053526a016a05536a086a126a0556e8f4381700536aff6aff6aff536a0556e844391700668b474083c44053506a016a05536a086a196a0656e8ca381700536aff6aff6aff536a0656e81a391700668b4f4083c44053516a016a05536a096a026a0756e8a0381700536aff6aff6aff536a0756e8f0381700668b574083c44053526a026a01536a096a0c6a0856e876381700536aff6aff6aff536a0856e8c6381700668b474083c44053506a016a05536a096a106a0956e84c381700536aff6aff6aff536a0956e89c381700668b4f4083c44053516a016a05536a096a176a0a56e822381700536aff6aff6aff536a0a56e872381700668b574083c44053526a016a05536a096a1e6a0b56e8f8371700536aff6aff6aff536a0b56e848381700668b474083c44053506a016a05536a0a6a066a0c", dates: { "14": "1b060005030700051f0700050a080001150800051c080005050900050f0900011a090005020a0005090a0005170a00051e0a0005070b00050e0b00051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "15": "1b060005030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a0005170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d020105050301050c030105130301051a03010503040105", "17": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d02010502030102050301050c030105130301051a0301051e03010203040105", "18": "1b0600051f060002030700051f0700050a0800010e080005150800051c080005050900050f090001130900051a090005020a0005090a00050d0a0002170a00051e0a0005070b00050b0b00020e0b0005160101050102010504020101080201050f020105160201051d02010502030102050301050c030105130301051a0301051e03010203040105" } };
var Russian_Premier_Division = { clubs: 16, rounds: 30, roundsMem: 4107657, roundsAt: 4107664, tableMem: 4109852, clubsAt: 4109862, also: { at: 4108654, code: "68dcb17e008b0c240fbe0185c0785983042406a840752c6a000fbf5640520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525057e8b4efe9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525057e8efefe9ff83c41ceb9d59e9e8020000", old: "668b564053526a016a05536a026a195357e8dcefe9ff668b464053506a016a05536a036a016a0157e8c5efe9ff668b4e4083c44853516a016a05536a036a086a0257e8abefe9ff668b564053526a016a05536a036a0f6a0357e894efe9ff668b464083c44853506a016a05536a036a166a0457e87aefe9ff668b4e4053516a016a06536a036a1e6a0557e863efe9ff668b564083c44853526a016a06536a046a076a0657e849efe9ff53668b4640506a016a05536a046a0d6a0757e832efe9ff668b4e4083c44853516a026a02536a046a116a0857e818efe9ff668b564053526a016a06536a046a1a6a0957e801efe9ff668b464083c44853506a026a03536a056a086a0a57e8e7eee9ff668b4e4053516a0253536a056a0c6a0b57e8d1eee9ff668b564083c44853526a016a06536a056a126a0c57e8b7eee9ff668b464053506a016a06536a056a176a0d57e8a0eee9ff83c44853668b4e40516a026a01536a056a1b6a0e57e886eee9ff668b564053526a016a05536a066a086a0f57e86feee9ff668b464083c44853506a016a05536a066a0f6a1057e855eee9ff668b4e4053516a016a05536a066a166a1157e83eeee9ff668b564083c44853526a016a05536a066a1d6a1257e824eee9ff668b464053506a016a05536a076a056a1357e80deee9ff668b4e4083c44853516a016a06536a076a0d6a1457e8f3ede9ff668b564053526a016a05536a076a136a1557e8dcede9ff668b464083c44853506a016a06536a076a1b6a1657e8c2ede9ff668b4e4053516a" }, at: 4107889, code: "68dfae7e008b0c240fbe0185c0785983042406a840752c6a000fbf5640520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525057e8b1f2e9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525057e8ecf2e9ff83c41ceb9d59e9e5050000", min: 14, max: 20, old: "668b4e4053516a016a05536a026a195357e8d9f2e9ff668b564053526a016a05536a036a016a0157e8c2f2e9ff668b464083c44853506a016a05536a036a086a0257e8a8f2e9ff668b4e4053516a026a02536a036a0c6a0357e891f2e9ff668b564083c44853526a016a05536a036a0f6a0457e877f2e9ff668b464053506a016a05536a036a166a0557e860f2e9ff668b4e4083c44853516a026a02536a036a1a6a0657e846f2e9ff53668b5640526a016a06536a036a1e6a0757e82ff2e9ff668b464083c44853506a016a06536a046a076a0857e815f2e9ff668b4e4053516a016a05536a046a0d6a0957e8fef1e9ff668b564083c44853526a026a02536a046a116a0a57e8e4f1e9ff668b464053506a016a05536a046a146a0b57e8cdf1e9ff668b4e4083c44853516a016a06536a046a1c6a0c57e8b3f1e9ff668b564053526a026a02536a046a1f6a0d57e89cf1e9ff83c44853668b4640506a016a05536a066a166a0e57e882f1e9ff668b4e4053516a016a05536a066a1d6a0f57e86bf1e9ff668b564083c44853526a016a05536a076a056a1057e851f1e9ff668b464053506a026a02536a076a096a1157e83af1e9ff668b4e4083c44853516a016a06536a076a0d6a1257e820f1e9ff668b564053526a016a05536a076a136a1357e809f1e9ff668b464083c44853506a016a06536a076a1b6a1457e8eff0e9ff668b4e4053516a026a02536a076a1e6a1557e8d8f0e9ff668b564083c44853526a026a02536a086a066a1657e8bef0e9ff668b46405350", dates: { "14": "17020005060300050d030005140300051c030006050400060f0400021a040006060500031005000619050001060600050d060005140600051b060005030700050b070006110700051907000604080002150800051d0800060c09000513090005030a00060a0a0006", "15": "170200051e020005060300050d030005140300051c030006050400060b0400050f0400021a040006060500030a0500001005000617050006060600050d060005140600051b060005030700050b070006110700051907000604080002150800051d0800060c09000513090005030a0006060a00020a0a0006", "17": "170200051b0200021e020005060300050d030005140300051c030006050400060b0400050f0400021a040006060500030a050000100500061705000603060002060600050d060005140600051b0600051f060002030700050b070006110700051907000604080002150800051d080006020900020c09000513090005030a0006060a00020a0a0006", "18": "170200051b0200021e020005060300050d030005140300051c030006050400060b0400050f0400021a040006060500030a050000100500061705000603060002060600050d060005140600051b0600051f060002030700050b070006110700051907000604080002150800051d080006020900020c09000513090005030a0006060a00020a0a0006", "19": "170200051b0200021e020005060300050d03000511030002140300051c03000601040002050400060b0400050f0400021a040006060500030a05000010050006170500061a050002060600050a0600020d060005140600051b0600051f060002030700050b0700060e070002110700051907000604080002150800051d080006020900020c09000513090005030a0006060a00020a0a0006", "20": "170200051b0200021e020005060300050d03000511030002140300051c03000601040002050400060b0400050f0400021a040006060500030a05000010050006170500061a050002060600050a0600020d060005140600051b0600051f060002030700050b0700060e070002110700051907000604080002150800051d080006020900020c09000513090005030a0006060a00020a0a0006" } };
var Russian_First_Division = { clubs: 18, rounds: 36, roundsMem: 4104790, roundsAt: 4104797, tableMem: 4105933, clubsAt: 4105943, at: 4104923, code: "6849a37e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e847fee9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e882fee9ff83c41ceb9d59e969030000", min: 16, max: 24, old: "668b47406a00506a016a066a006a036a016a0056e86cfee9ff668b4f406a00516a016a056a006a036a076a0156e853fee9ff668b574083c4486a00526a016a056a006a036a0e6a0256e837fee9ff668b47406a00506a026a046a006a036a146a0356e81efee9ff668b4f4083c4486a00516a026a036a006a036a1a6a0456e802fee9ff668b57406a00526a026a026a006a046a026a0556e8e9fde9ff668b474083c4486a00506a026a016a006a046a086a0656e8cdfde9ff6a00668b4f40516a026a006a006a046a0e6a0756e8b4fde9ff668b574083c4486a00526a016a066a006a046a146a0856e898fde9ff668b47406a00506a016a056a006a046a1a6a0956e87ffde9ff668b4f4083c4486a00516a026a046a006a056a016a0a56e863fde9ff668b57406a00526a026a036a006a056a076a0b56e84afde9ff668b474083c4486a00506a026a026a006a056a0d6a0c56e82efde9ff668b4f406a00516a026a016a006a056a136a0d56e815fde9ff83c4486a00668b5740526a026a006a006a056a196a0e56e8f9fce9ff668b47406a00506a026a026a006a066a046a0f56e8e0fce9ff668b4f4083c4486a00516a026a016a006a066a0a6a1056e8c4fce9ff668b57406a00526a016a056a006a066a0e6a1156e8abfce9ff668b474083c4486a00506a026a026a006a066a196a1256e88ffce9ff668b4f406a00516a026a016a006a066a1f6a1356e876fce9ff668b574083c4486a00526a026a006a006a076a066a1456e85afce9ff668b47406a00506a016a066a006a076a0c6a1556e841fce9ff668b4f4083c4486a00516a016a056a006a076a126a1656e825fce9ff668b57406a00526a026a046a006a076a186a1756e80cfce9ff668b474083c4486a00506a026a036a006a076a1e6a1856e8f0fbe9ff668b", dates: { "16": "1f020006060300050d03000519030003070400011304000619040005060500030c0500021205000118050000030600020d060005180600021e060001050700000b07000611070005170700041d070003040800020c08000312080002180800011e080000060900060c09000513090005190900041f090003", "17": "1f020006060300050d030005130300041903000301040002070400010d04000013040006190400051f040004060500030c0500021205000118050000030600020d060005180600021e060001050700000b07000611070005170700041d070003040800020c08000312080002180800011e080000060900060c09000513090005190900041f090003", "19": "1f02000603030002060300050d030005130300041903000301040002070400010d0400001304000616040002190400051f040004060500030c050002120500011805000003060002090600010d060005180600021e060001050700000b07000611070005170700041d07000304080002080800060c08000312080002180800011e080000060900060c09000513090005190900041f090003", "20": "1f02000603030002060300050d030005130300041903000301040002070400010d0400001304000616040002190400051f040004060500030c050002120500011805000003060002090600010d060005180600021e060001050700000b07000611070005170700041d07000304080002080800060c08000312080002180800011e080000060900060c09000513090005190900041f090003", "21": "1f02000603030002060300050a0300020d030005130300041903000301040002070400010d0400001304000616040002190400051f040004060500030c050002120500011805000003060002090600010d06000511060002180600021e060001050700000b0700060e07000211070005170700041d07000304080002080800060c08000312080002180800011e08000006090006090900020c09000513090005190900041f090003", "22": "1f02000603030002060300050a0300020d030005130300041903000301040002070400010d0400001304000616040002190400051f040004060500030c050002120500011805000003060002090600010d06000511060002180600021e060001050700000b0700060e07000211070005170700041d07000304080002080800060c08000312080002180800011e08000006090006090900020c09000513090005190900041f090003", "23": "11020006180200061b0200021f02000603030002060300050a0300020d030005130300041903000301040002070400010d0400001304000616040002190400051f040004060500030c050002120500011805000003060002090600010d06000511060002180600021e060001050700000b0700060e07000211070005170700041d07000304080002080800060c08000312080002180800011e08000006090006090900020c0900051009000213090005190900041f090003", "24": "11020006180200061b0200021f02000603030002060300050a0300020d030005130300041903000301040002070400010d0400001304000616040002190400051f040004060500030c050002120500011805000003060002090600010d06000511060002180600021e060001050700000b0700060e07000211070005170700041d07000304080002080800060c08000312080002180800011e08000006090006090900020c0900051009000213090005190900041f090003" } };
var Scottish_First_Division = { clubs: 10, rounds: 36, roundsMem: 4121366, roundsAt: 4121373, tableMem: 4123964, clubsAt: 4123974, at: 4121445, code: "68d3e37e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bdbde9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f8bde9ff83c41ceb9d59e9e0070000", meet: 4, meets: { "8": 4, "9": 4, "10": 4, "12": 3, "14": 3 }, meetAt: { at: 4124259, old: "66c7463c0400", new: "66c7463cNN00" }, min: 8, max: 14, old: "668b47406a00506a016a056a006a076a076a0056e8e2bde9ff6a006aff6aff6aff6a006a0056e830bee9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e8b4bde9ff6a006aff6aff6aff6a006a0156e802bee9ff668b574083c4406a00526a016a056a006a076a156a0256e886bde9ff6a006aff6aff6aff6a006a0256e8d4bde9ff668b474083c4406a00506a016a056a006a076a1c6a0356e858bde9ff6a006aff6aff6aff6a006a0356e8a6bde9ff83c4406a00668b4f40516a016a056a006a086a046a0456e82abde9ff6a006aff6aff6aff6a006a0456e878bde9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8fcbce9ff6a006aff6aff6aff6a006a0556e84abde9ff668b474083c4406a00506a016a056a006a086a126a0656e8cebce9ff6a006aff6aff6aff6a006a0656e81cbde9ff668b4f4083c4406a00516a016a056a006a086a196a0756e8a0bce9ff6a006aff6aff6aff6a006a0756e8eebce9ff668b574083c4406a00526a016a056a006a096a026a0856e872bce9ff6a006aff6aff6aff6a006a0856e8c0bce9ff668b474083c4406a00506a016a056a006a096a106a0956e844bce9ff6a006aff6aff6aff6a006a0956e892bce9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e816bce9ff6a006aff6aff6aff6a006a0a56e864bce9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e8e8bbe9ff6a006aff6aff6aff6a006a0b56e836bce9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e8babbe9ff6a00", dates: { "8": "0a0700051807000507080005150800050509000513090005020a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005060001001200010519000105080101050f010105010201050f020105160201051d020105050301050c030105130301051a03010503040105", "9": "0a0700050e07000211070005180700051f070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005060001000b0001051200010519000105080101050f010105010201050f020105160201051d020105050301050c030105130301051a03010503040105", "11": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a00050e0b00051c0b0005060001001200010519000105080101050f010105010201050f0201051d0201050c0301051a03010503040105", "12": "0a070005180700051f070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005060001001200010519000105080101050f010105010201050f020105160201051d020105050301050c030105130301051a03010503040105", "13": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a00050e0b0005150b00051c0b0005060001001200010519000105080101050f010105010201050f020105160201051d020105050301050c030105130301051a03010503040105", "14": "0a0700050e07000211070005180700051f070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005120b0002150b00051c0b0005060001000b0001051200010519000105080101050f01010513010102010201050f020105160201051d020105050301050c030105130301051a0301051e03010203040105" } };
var Scottish_Second_Division = { clubs: 10, rounds: 36, roundsMem: 4142454, roundsAt: 4142461, tableMem: 4144780, clubsAt: 4144790, at: 4142587, code: "6869367f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8276be9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8626be9ff83c41ceb9d59e9e0070000", meet: 4, meets: { "8": 4, "9": 4, "10": 4, "12": 3, "14": 3 }, meetAt: { at: 4145037, old: "66c7463c0400", new: "66c7463cNN00" }, min: 8, max: 14, old: "668b47406a00506a016a056a006a076a076a0056e84c6be9ff6a006aff6aff6aff6a006a0056e89a6be9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e81e6be9ff6a006aff6aff6aff6a006a0156e86c6be9ff668b574083c4406a00526a016a056a006a076a156a0256e8f06ae9ff6a006aff6aff6aff6a006a0256e83e6be9ff668b474083c4406a00506a016a056a006a076a1c6a0356e8c26ae9ff6a006aff6aff6aff6a006a0356e8106be9ff83c4406a00668b4f40516a016a056a006a086a046a0456e8946ae9ff6a006aff6aff6aff6a006a0456e8e26ae9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8666ae9ff6a006aff6aff6aff6a006a0556e8b46ae9ff668b474083c4406a00506a016a056a006a086a126a0656e8386ae9ff6a006aff6aff6aff6a006a0656e8866ae9ff668b4f4083c4406a00516a016a056a006a086a196a0756e80a6ae9ff6a006aff6aff6aff6a006a0756e8586ae9ff668b574083c4406a00526a016a056a006a096a026a0856e8dc69e9ff6a006aff6aff6aff6a006a0856e82a6ae9ff668b474083c4406a00506a016a056a006a096a106a0956e8ae69e9ff6a006aff6aff6aff6a006a0956e8fc69e9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e88069e9ff6a006aff6aff6aff6a006a0a56e8ce69e9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e85269e9ff6a006aff6aff6aff6a006a0b56e8a069e9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e82469e9ff6a00", dates: { "8": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a0005070b0005150b00051c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "9": "0a0700050e07000211070005180700051f070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b0005150b00051c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "11": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a0005070b0005150b00051c0b000506000100120001051900010508010105160101050802010516020105050301051303010503040105", "12": "0a07000518070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b0005150b00051c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "13": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a0005070b0005150b00051c0b00050600010012000105190001050801010516010105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "14": "0a0700050e07000211070005180700051f070005070800050e080005150800051c0800050509000513090005170900021a090005020a0005090a0005100a0005170a00051e0a0005070b0005150b0005190b00021c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a0301051e03010203040105" } };
var Scottish_Third_Division = { clubs: 10, rounds: 36, roundsMem: 4146454, roundsAt: 4146461, tableMem: 4148780, clubsAt: 4148790, at: 4146587, code: "6809467f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8875be9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8c25be9ff83c41ceb9d59e9e0070000", meet: 4, meets: { "8": 4, "9": 4, "10": 4, "12": 3, "14": 3 }, meetAt: { at: 4149057, old: "66c7463c0400", new: "66c7463cNN00" }, min: 8, max: 14, old: "668b47406a00506a016a056a006a076a076a0056e8ac5be9ff6a006aff6aff6aff6a006a0056e8fa5be9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e87e5be9ff6a006aff6aff6aff6a006a0156e8cc5be9ff668b574083c4406a00526a016a056a006a076a156a0256e8505be9ff6a006aff6aff6aff6a006a0256e89e5be9ff668b474083c4406a00506a016a056a006a076a1c6a0356e8225be9ff6a006aff6aff6aff6a006a0356e8705be9ff83c4406a00668b4f40516a016a056a006a086a046a0456e8f45ae9ff6a006aff6aff6aff6a006a0456e8425be9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8c65ae9ff6a006aff6aff6aff6a006a0556e8145be9ff668b474083c4406a00506a016a056a006a086a126a0656e8985ae9ff6a006aff6aff6aff6a006a0656e8e65ae9ff668b4f4083c4406a00516a016a056a006a086a196a0756e86a5ae9ff6a006aff6aff6aff6a006a0756e8b85ae9ff668b574083c4406a00526a016a056a006a096a026a0856e83c5ae9ff6a006aff6aff6aff6a006a0856e88a5ae9ff668b474083c4406a00506a016a056a006a096a106a0956e80e5ae9ff6a006aff6aff6aff6a006a0956e85c5ae9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e8e059e9ff6a006aff6aff6aff6a006a0a56e82e5ae9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e8b259e9ff6a006aff6aff6aff6a006a0b56e8005ae9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e88459e9ff6a00", dates: { "8": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a0005070b0005150b00051c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "9": "0a0700050e07000211070005180700051f070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b0005150b00051c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "11": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a0005070b0005150b00051c0b000506000100120001051900010508010105160101050802010516020105050301051303010503040105", "12": "0a07000518070005070800050e080005150800051c08000505090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b0005150b00051c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "13": "0a0700051807000507080005150800050509000513090005020a0005100a00051e0a0005070b0005150b00051c0b00050600010012000105190001050801010516010105080201050f020105160201051d020105050301050c030105130301051a03010503040105", "14": "0a0700050e07000211070005180700051f070005070800050e080005150800051c0800050509000513090005170900021a090005020a0005090a0005100a0005170a00051e0a0005070b0005150b0005190b00021c0b0005060001001200010519000105080101050f0101051601010501020105080201050f020105160201051d020105050301050c030105130301051a0301051e03010203040105" } };
var Northern_Irish_League_Premier_Division = { clubs: 10, rounds: 36, roundsMem: 3728230, roundsAt: 3728237, tableMem: 3730540, clubsAt: 3730550, at: 3728363, code: "6859e478008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e837bdefff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e872bdefff83c41ceb9d59e9d4070000", meet: 4, meets: { "8": 4, "9": 4, "10": 4, "12": 3 }, meetAt: { at: 3730834, old: "66c7463c0400", new: "66c7463cNN00" }, min: 8, max: 16, old: "668b47406a00506a016a056a006a076a0c6a0056e85cbdefff6a006aff6aff6aff6a006a0056e8aabdefff668b4f4083c4406a00516a016a056a006a076a136a0156e82ebdefff6a006aff6aff6aff6a006a0156e87cbdefff668b574083c4406a00526a016a056a006a076a1a6a0256e800bdefff6a006aff6aff6aff6a006a0256e84ebdefff668b474083c4406a00506a026a026a006a076a1e6a0356e8d2bcefff6a006aff6aff6aff6a006a0356e820bdefff83c4406a00668b4f40516a016a056a006a086a096a0456e8a4bcefff6a006aff6aff6aff6a006a0456e8f2bcefff668b574083c4406a00526a026a026a006a086a0d6a0556e876bcefff6a006aff6aff6aff6a006a0556e8c4bcefff668b474083c4406a00506a016a056a006a086a106a0656e848bcefff6a006aff6aff6aff6a006a0656e896bcefff668b4f4083c4406a00516a016a056a006a086a176a0756e81abcefff6a006aff6aff6aff6a006a0756e868bcefff668b574083c4406a00526a026a026a006a086a1b6a0856e8ecbbefff6a006aff6aff6aff6a006a0856e83abcefff668b474083c4406a00506a016a056a006a086a1e6a0956e8bebbefff6a006aff6aff6aff6a006a0956e80cbcefff668b4f4083c4406a00516a016a056a006a096a0e6a0a56e890bbefff6a006aff6aff6aff6a006a0a56e8debbefff668b574083c4406a00526a016a056a006a096a156a0b56e862bbefff6a006aff6aff6aff6a006a0b", dates: { "8": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d02010509030102130301051a030105", "9": "0a07000511070005180700051c070002070800050b0800020e08000515080005190800021c0800050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d020105090301020c030105130301051a030105", "11": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a0005070b0005150b00050400010512000105010101050801010516010105010201050f0201051d020105090301021a030105", "12": "0a07000511070005180700051c070002070800050e080005150800051c0800050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d02010509030102130301051a030105", "13": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a0005070b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d02010509030102130301051a030105", "14": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a0005070b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d02010509030102130301051a030105", "15": "0a070005110700051c07000207080005150800051c0800050c0900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d02010509030102130301051a030105", "16": "0a070005110700051c07000207080005150800051c0800050c0900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005040001050b0001051200010519000105010101050801010516010105010201050f0201051d02010509030102130301051a030105" } };
var Northern_Irish_League_First_Division = { clubs: 10, rounds: 36, roundsMem: 3715913, roundsAt: 3715920, tableMem: 3718236, clubsAt: 3718246, at: 3715989, code: "6803b478008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e88dedefff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8c8edefff83c41ceb9d59e9fb060000", meet: 4, meets: { "8": 4, "9": 4, "10": 4, "12": 3 }, meetAt: { at: 3718516, old: "ba04000000b103bb010000006689563c8896c7000000b00233d2", new: "6a045ab1036a015b8896c700000066c7463cNN00b00233d29090" }, min: 8, max: 16, old: "668b474053506a016a05536a076a0c5356e8b5edefff536aff6aff6aff535356e806eeefff668b4f4083c44053516a016a05536a076a136a0156e88cedefff536aff6aff6aff536a0156e8dcedefff668b574083c44053526a016a05536a076a1a6a0256e862edefff536aff6aff6aff536a0256e8b2edefff668b474083c44053506a026a02536a076a1e6a0356e838edefff536aff6aff6aff536a0356e888edefff83c44053668b4f40516a016a05536a086a096a0456e80eedefff536aff6aff6aff536a0456e85eedefff668b574083c44053526a026a02536a086a0d6a0556e8e4ecefff536aff6aff6aff536a0556e834edefff668b474083c44053506a016a05536a086a106a0656e8baecefff536aff6aff6aff536a0656e80aedefff668b4f4083c44053516a016a05536a086a176a0756e890ecefff536aff6aff6aff536a0756e8e0ecefff668b574083c44053526a026a02536a086a1b6a0856e866ecefff536aff6aff6aff536a0856e8b6ecefff668b474083c44053506a016a05536a086a1e6a0956e83cecefff536aff6aff6aff536a0956e88cecefff668b4f4083c44053516a016a05536a096a0e6a0a56e812ecefff536aff6aff6aff536a0a56e862ecefff668b574083c44053526a016a05536a096a156a0b56e8e8ebefff536aff6aff6aff536a0b56e838ecefff668b474083c44053506a016a05536a096a1c6a0c56e8beebefff536aff6aff6aff536a0c56e80eecefff668b", dates: { "8": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e02010609030102140301061b030106", "9": "0a07000511070005180700051c070002070800050b0800020e08000515080005190800021c0800050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e020106090301020d030106140301061b030106", "11": "0a0700051c07000207080005150800051c0800050c0900051a090005090a0005170a0005070b0005150b0005050001061300010602010106090101061701010602020106100201061e02010609030102140301061b030106", "12": "0a070005110700051c070002070800050e080005150800051c0800050c090005130900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e020106090301020d030106140301061b030106", "13": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a0005070b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e02010609030102140301061b030106", "14": "0a070005110700051c07000207080005150800051c0800050c0900051a090005090a0005170a0005070b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e02010609030102140301061b030106", "15": "0a070005110700051c07000207080005150800051c0800050c0900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e02010609030102140301061b030106", "16": "0a070005110700051c07000207080005150800051c0800050c0900051a090005020a0005090a0005100a0005170a00051e0a0005070b00050e0b0005150b00051c0b0005050001060c000106130001061a00010602010106090101061701010602020106100201061e02010609030102140301061b030106" } };
var Japanese_J_League_2 = { clubs: 12, rounds: 44, roundsMem: 2508726, roundsAt: 2508733, tableMem: 2510908, clubsAt: 2510918, at: 2508859, code: "68a94866008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8e758020083c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e82259020083c41ceb9d59e97a070000", meet: 4, meets: { "12": 4, "14": 3 }, meetAt: { at: 2511177, old: "66c7463c0400", new: "66c7463cNN00" }, min: 12, max: 22, old: "668b47406a00506a016a066a006a026a0c6a0056e80c5902006a006aff6aff6aff6a006a0056e85a590200668b4f4083c4406a00516a016a066a006a026a136a0156e8de5802006a006aff6aff6aff6a006a0156e82c590200668b574083c4406a00526a016a066a006a026a1a6a0256e8b05802006a006aff6aff6aff6a006a0256e8fe580200668b474083c4406a00506a016a066a006a036a026a0356e8825802006a006aff6aff6aff6a006a0356e8d058020083c4406a00668b4f40516a016a066a006a036a096a0456e8545802006a006aff6aff6aff6a006a0456e8a2580200668b574083c4406a00526a016a066a006a036a106a0556e8265802006a006aff6aff6aff6a006a0556e874580200668b474083c4406a00506a016a066a006a036a176a0656e8f85702006a006aff6aff6aff6a006a0656e846580200668b4f4083c4406a00516a026a036a006a036a1b6a0756e8ca5702006a006aff6aff6aff6a006a0756e818580200668b574083c4406a00526a016a066a006a036a1f6a0856e89c5702006a006aff6aff6aff6a006a0856e8ea570200668b474083c4406a00506a026a026a006a046a036a0956e86e5702006a006aff6aff6aff6a006a0956e8bc570200668b4f4083c4406a00516a016a066a006a046a076a0a56e8405702006a006aff6aff6aff6a006a0a56e88e570200668b574083c4406a00526a016a066a006a046a0e6a0b56e8125702006a006aff6aff6aff6a006a0b56e860570200668b474083c4406a00506a016a066a006a046a156a0c56e8e45602006a006aff6aff6aff6a006a0c56e832570200668b4f4083c4406a00516a016a056a006a046a1b", dates: { "13": "0a020006180200060703000615030006010400020c04000619040005170500061e0500060d0600051c0600060b070006120700061907000601080006080800060f08000616080006050900050d090006140900061b090006030a00060a0a0006110a0006180a0006", "14": "0a02000611020006180200061f020006070300060e030006150300061903000301040002050400060c0400061304000619040005170500061e050006070600060d0600051c060006040700060b070006120700061907000601080006080800060b0800020f080006160800061d08000605090005090900020d090006140900061b0900061e090002030a0006060a00020a0a0006110a0006180a0006", "15": "0a02000611020006180200061f020006070300060e03000615030006010400020c04000619040005170500061e0500060d0600051c060006040700060b070006120700061907000601080006080800060f08000616080006050900050d090006140900061b090006030a00060a0a0006110a0006180a0006", "16": "0a02000611020006180200061f020006070300060e03000615030006010400020c04000619040005170500061e0500060d0600051c060006040700060b070006120700061907000601080006080800060f08000616080006050900050d090006140900061b090006030a00060a0a0006110a0006180a0006", "17": "0a02000611020006180200061f020006070300060e0300061503000601040002050400060c0400061304000619040005170500061e050006070600060d0600051c060006040700060b070006120700061907000601080006080800060f080006160800061d080006050900050d090006140900061b090006030a00060a0a0006110a0006180a0006", "18": "0a02000611020006180200061f020006070300060e0300061503000601040002050400060c0400061304000619040005170500061e050006070600060d0600051c060006040700060b070006120700061907000601080006080800060f080006160800061d080006050900050d090006140900061b090006030a00060a0a0006110a0006180a0006", "19": "0a02000611020006180200061f020006070300060e030006150300061903000301040002050400060c0400061304000619040005170500061e050006070600060d0600051c060006040700060b070006120700061907000601080006080800060f080006160800061d08000605090005090900020d090006140900061b0900061e090002030a0006060a00020a0a0006110a0006180a0006", "20": "0a02000611020006180200061f020006070300060e030006150300061903000301040002050400060c0400061304000619040005170500061e050006070600060d0600051c060006040700060b070006120700061907000601080006080800060f080006160800061d08000605090005090900020d090006140900061b0900061e090002030a0006060a00020a0a0006110a0006180a0006", "21": "0a02000611020006180200061f020006070300060e030006150300061903000301040002050400060c0400061304000619040005170500061e050006070600060d0600051c0600061f060002040700060b0700061207000615070002190700060108000604080002080800060b0800020f080006160800061d08000605090005090900020d090006140900061b0900061e090002030a0006060a00020a0a0006110a0006180a0006", "22": "0a02000611020006180200061f020006070300060e030006150300061903000301040002050400060c0400061304000619040005170500061e050006070600060d0600051c0600061f060002040700060b0700061207000615070002190700060108000604080002080800060b0800020f080006160800061d08000605090005090900020d090006140900061b0900061e090002030a0006060a00020a0a0006110a0006180a0006" } };
var freesizes_default = { "Greek National A Division": Greek_National_A_Division, "Greek National B Division": Greek_National_B_Division, "English Premier Division": English_Premier_Division, "English First Division": English_First_Division, "English Second Division": English_Second_Division, "English Third Division": English_Third_Division, "English Conference": English_Conference, "Spanish First Division": Spanish_First_Division, "Spanish Second Division": Spanish_Second_Division, "Portuguese Premier League": Portuguese_Premier_League, "Portuguese Second League": Portuguese_Second_League, "Italian Serie A": Italian_Serie_A, "Swedish Premier Division": Swedish_Premier_Division, "German First Division": German_First_Division, "German Second Division": German_Second_Division, "Turkish Premier Division": Turkish_Premier_Division, "Turkish 2. Division Category A": Turkish_2__Division_Category_A, "Dutch Premier Division": Dutch_Premier_Division, "Dutch First Division": Dutch_First_Division, "Belgian First Division": Belgian_First_Division, "Belgian Second Division": Belgian_Second_Division, "French First Division": French_First_Division, "French Second Division": French_Second_Division, "Danish Premier Division": Danish_Premier_Division, "Danish First Division": Danish_First_Division, "Danish Second Division": Danish_Second_Division, "Croatian First Division": Croatian_First_Division, "Croatian Second Division North": Croatian_Second_Division_North, "Croatian Second Division South": Croatian_Second_Division_South, "Russian Premier Division": Russian_Premier_Division, "Russian First Division": Russian_First_Division, "Scottish First Division": Scottish_First_Division, "Scottish Second Division": Scottish_Second_Division, "Scottish Third Division": Scottish_Third_Division, "Northern Irish League Premier Division": Northern_Irish_League_Premier_Division, "Northern Irish League First Division": Northern_Irish_League_First_Division, "Japanese J-League 2": Japanese_J_League_2 };

// ../CM0102-Tools-Core/src/db/seasonsizes.json
var seasonsizes_exports = {};
__export(seasonsizes_exports, {
  default: () => seasonsizes_default,
  places: () => places,
  sets: () => sets
});
var places = { England: { divisions: ["English Premier Division", "English First Division", "English Second Division", "English Third Division", "English Conference"], seasons: [[22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 20], [22, 22, 24, 24, 22], [22, 22, 24, 24, 22], [22, 22, 24, 24, 22], [22, 22, 24, 24, 22], [22, 22, 24, 24, 22], [22, 22, 24, 24, 22], [21, 23, 24, 24, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22], [22, 24, 24, 22, 22], [22, 24, 24, 22, 22], [22, 24, 24, 22, 22], [22, 24, 24, 22, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22], [20, 24, 24, 24, 22]] }, Italy: { divisions: ["Italian Serie A"], seasons: [[18], [18], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [16], [18], [18], [18], [18], [18], [18], [18], [18], [18], [18], [18], [18], [18]] }, Spain: { divisions: ["Spanish First Division", "Spanish Second Division"], seasons: [[16, 20], [16, 20], [16, 20], [16, 20], [16, 20], [16, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [22, 20], [22, 20], [20, 22], [20, 22], [20, 22], [20, 22]] }, France: { divisions: ["French First Division", "French Second Division"], seasons: [[20, 20], [20, 20], [20, 20], [18, 20], [18, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 20], [20, 22], [20, 22], [20, 22], [20, 22], [18, 22], [18, 20], [18, 20], [18, 20]] }, Germany: { divisions: ["German First Division", "German Second Division"], seasons: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [20, 24], [18, 24], [18, 20], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18]] }, Holland: { divisions: ["Dutch Premier Division", "Dutch First Division"], seasons: [[16, 16], [18, 20], [18, 20], [18, 18], [18, 18], [18, 16], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 19], [18, 19], [18, 18], [18, 18], [18, 17], [18, 17], [18, 18], [18, 19], [18, 19], [18, 19], [18, 19], [18, 19], [18, 20], [18, 20], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18]] }, Belgium: { divisions: ["Belgian First Division", "Belgian Second Division"], seasons: [[16, 16], [16, 16], [16, 16], [16, 16], [16, 16], [16, 16], [16, 16], [16, 16], [16, 16], [20, 16], [20, 16], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 16], [18, 18], [18, 18], [18, 18], [18, 16], [18, 16], [18, 18], [18, 18], [18, 18]] }, Portugal: { divisions: ["Portuguese Premier League", "Portuguese Second League"], seasons: [[14, 18], [14, 18], [14, 18], [14, 18], [14, 18], [14, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [16, 18], [20, 20], [20, 20], [18, 18], [20, 20], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18]] }, Greece: { divisions: ["Greek National A Division", "Greek National B Division"], seasons: [[16, 20], [16, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [16, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [16, 20], [16, 20], [16, 20], [16, 20], [16, 18], [16, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [18, 18], [16, 16]] }, Russia: { divisions: ["Russian Premier Division", "Russian First Division"], seasons: [[18, 22], [20, 18], [20, 18], [20, 18], [20, 18], [18, 22], [16, 22], [16, 20], [16, 20], [16, 20], [16, 20], [16, 20], [16, 20], [16, 20], [18, 24], [18, 24], [18, 24], [18, 22], [18, 22], [18, 22], [18, 22], [16, 24], [16, 22], [16, 22], [16, 22], [16, 20], [16, 22], [20, 18], [18, 18], [16, 22], [16, 22], [18, 22], [18, 22], [16, 22], [16, 22], [16, 20]] }, Croatia: { divisions: ["Croatian First Division", "Croatian Second Division North", "Croatian Second Division South"], seasons: [[16, 18, 18], [16, 18, 18], [16, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 16, 16], [18, 16, 16], [18, 16, 16], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [18, 18, 18], [16, 16, 16], [18, 16, 16], [16, 16, 16], [12, 18, 18], [16, 16, 16], [12, 18, 18], [12, 18, 18], [12, 18, 18], [12, 18, 18]] }, Sweden: { divisions: ["Swedish Premier Division"], seasons: [[12], [12], [12], [12], [12], [12], [12], [12], [14], [14], [14], [14], [14], [14], [14], [14], [14], [12], [12], [12], [12], [12], [12], [12], [12], [12], [10], [10], [14], [14], [14], [14], [14], [14], [14], [14]] }, Denmark: { divisions: ["Danish Premier Division", "Danish First Division", "Danish Second Division"], seasons: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, [10, 16, 16], [10, 16, 16], [10, 16, 16], [10, 16, 16], [12, 16, 16], [12, 16, 16], [12, 16, 16], [12, 16, 16], [12, 16, 16], [12, 16, 16]] }, Turkey: { divisions: ["Turkish Premier Division", "Turkish 2. Division Category A"], seasons: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, [16, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20], [18, 20]] }, Scotland: { divisions: ["Scottish Premier Division", "Scottish First Division", "Scottish Second Division", "Scottish Third Division"], seasons: [null, null, null, null, null, null, null, null, null, null, [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [12, 12, 14, 10], [12, 12, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [10, 14, 14, 10], [12, 12, 14, 10], [12, 12, 14, 10], [12, 12, 14, 10], [10, 10, 10, 10], [10, 10, 10, 10], [10, 10, 10, 10], [10, 10, 10, 10], [10, 10, 10, 10], [10, 10, 10, 10], [12, 10, 10, 10]] } };
var sets = { Scotland: [{ sizes: { "Scottish Premier Division": 10, "Scottish First Division": 14, "Scottish Second Division": 14, "Scottish Third Division": 10 }, bytes: [{ at: 4119546, old: "08", new: "02" }, { at: 4119578, old: "08", new: "02" }, { at: 4120616, old: "75", new: "eb" }, { at: 4121366, old: "24", new: "e7" }, { at: 4121373, old: "24", new: "27" }, { at: 4121445, old: "668b47406a00506a016a056a006a076a076a0056e8e2bde9ff6a006aff6aff6aff6a006a0056e830bee9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e8b4bde9ff6a006aff6aff6aff6a006a0156e802bee9ff668b574083c4406a00526a016a056a006a076a156a0256e886bde9ff6a006aff6aff6aff6a006a0256e8d4bde9ff668b474083c4406a00506a016a056a006a076a1c6a0356e858bde9ff6a006aff6aff6aff6a006a0356e8a6bde9ff83c4406a00668b4f40516a016a056a006a086a046a0456e82abde9ff6a006aff6aff6aff6a006a0456e878bde9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8fcbce9ff6a006aff6aff6aff6a006a0556e84abde9ff668b474083c4406a00506a016a056a006a086a126a0656e8cebce9ff6a006aff6aff6aff6a006a0656e81cbde9ff668b4f4083c4406a00516a016a056a006a086a196a0756e8a0bce9ff6a006aff6aff6aff6a006a0756e8eebce9ff668b574083c4406a00526a016a056a006a096a026a0856e872bce9ff6a006aff6aff6aff6a006a0856e8c0bce9ff668b474083c4406a00506a016a056a006a096a106a0956e844bce9ff6a006aff6aff6aff6a006a0956e892bce9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e816bce9ff6a006aff6aff6aff6a006a0a56e864bce9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e8e8bbe9ff6a006aff6aff6aff6a006a0b56e836bce9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e8babbe9ff6a00", new: "68d3e37e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bdbde9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f8bde9ff83c41ceb9d59e9e0070000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b18090002024b00ffffff000c1b090005014c00ffffff000d030a0005014d00ffffff000e070a0002024e00ffffff000f0a0a0005014f00ffffff0010110a0005015000ffffff0011180a0005015100ffffff0012010b0005015200ffffff00130f0b0005015300ffffff0014160b0005015400ffffff00151d0b0005015500ffffff001602000102025600ffffff00170c000105015700ffffff001813000105015800ffffff001902010105015900ffffff001a09010105015a00ffffff001b17010105015b00ffffff001c02020105015c00ffffff001d10020105015d00ffffff001e17020105015e00ffffff001f1e020105015f00ffffff00200d030105016000ffffff002111030102026100ffffff002214030105016200ffffff002318030102026300ffffff00241b030105016400ffffff002504040105016500ffffff00260b040105016600ffffff00ff" }, { at: 4123964, old: "4e02", new: "3a03" }, { at: 4123974, old: "0a", new: "0e" }, { at: 4124263, old: "04", new: "03" }, { at: 4124304, old: "889ebe000000751633c0888ebf0000008886c00000008886c1000000", new: "909090909090909033c0c786be000000020000029090909090909090" }, { at: 4124336, old: "888ec10000008886bf0000008886c0000000", new: "909090909090909090909090909090909090" }, { at: 4124540, old: "75", new: "eb" }, { at: 4124934, old: "7421", new: "9090" }, { at: 4128168, old: "cf07", new: "0000" }, { at: 4128245, old: "14", new: "0c" }, { at: 4128260, old: "0a", new: "06" }, { at: 4128276, old: "14", new: "0c" }, { at: 4128509, old: "16", new: "1a" }, { at: 4128551, old: "14", new: "0c" }, { at: 4128762, old: "2a", new: "26" }, { at: 4129819, old: "28", new: "26" }, { at: 4129827, old: "2a", new: "26" }, { at: 4129984, old: "7e", new: "eb" }, { at: 4131842, old: "0f84a0010000", new: "e9a101000090" }, { at: 4132503, old: "0f85e50a0000", new: "909090909090" }, { at: 4132628, old: "668b47406a00506a016a056a006a066a1d6a0056e83392e9ff6a006a026a026a056a006a0056e88192e9ff83c4406a006aff6aff6aff6a016a0056e86c92e9ff668b4f406a00516a016a056a006a076a056a0156e8f391e9ff83c4406a006a026a026a056a006a0156e83e92e9ff6a006aff6aff6aff6a016a0156e82c92e9ff668b57406a00526a016a056a006a076a0c6a0256e8b391e9ff83c45c6a006a026a026a056a006a0256e8fe91e9ff6a006aff6aff6aff6a016a0256e8ec91e9ff668b47406a00506a016a056a006a076a136a0356e87391e9ff83c45c6a006a026a026a056a006a0356e8be91e9ff6a006aff6aff6aff6a016a0356e8ac91e9ff668b4f406a00516a016a056a006a076a1a6a0456e83391e9ff83c45c6a006a026a026a056a006a0456e87e91e9ff6a006aff6aff6aff6a016a0456e86c91e9ff668b57406a00526a016a056a006a086a096a0556e8f390e9ff83c45c6a006a026a026a056a006a0556e83e91e9ff6a006aff6aff6aff6a016a0556e82c91e9ff668b47406a00506a016a056a006a086a106a0656e8b390e9ff83c45c6a006a026a026a056a006a0656e8fe90e9ff6a006aff6aff6aff6a016a0656e8ec90e9ff668b4f406a00516a016a056a006a086a176a0756e87390e9ff83c45c6a006a026a026a056a006a0756e8be90e9ff6a006aff6aff6aff6a016a0756e8ac90e9ff668b57406a00526a016a056a006a086a1e6a0856e83390e9ff83c45c6a006a", new: "68820f7f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e80e92e9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e84992e9ff83c41ceb9d59e9f3090000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b1b090005014b00ffffff000c030a0005014c00ffffff000d0a0a0005014d00ffffff000e110a0005014e00ffffff000f180a0005014f00ffffff0010010b0005015000ffffff00110f0b0005015100ffffff0012160b0005015200ffffff00131d0b0005015300ffffff001402000102025400ffffff00150c000105015500ffffff001613000105015600ffffff001702010105015700ffffff001809010105015800ffffff001917010105015900ffffff001a02020105015a00ffffff001b10020105015b00ffffff001c17020105015c00ffffff001d1e020105015d00ffffff001e0d030105015e00ffffff001f11030102025f00ffffff002014030105016000ffffff00211b030105016100ffffff002204040105016200ffffff00230b040105016300ffffff00ff" }, { at: 4139059, old: "7508", new: "9090" }, { at: 4139392, old: "7530", new: "9090" }, { at: 4139407, old: "88", new: "c7" }, { at: 4139413, old: "8886bf000000889ec00000008886c1000000", new: "000000029090909090909090909090909090" }, { at: 4139453, old: "8886be0000008886bf0000008886c0000000889ec1000000", new: "909090909090909090909090909090909090909090909090" }, { at: 4139606, old: "74", new: "eb" }, { at: 4139647, old: "57897e4cff90b000000066817e40cf077560", new: "6a01897e4cff90b0000000eb659090909090" }, { at: 4141527, old: "75", new: "eb" }, { at: 4142454, old: "24", new: "e7" }, { at: 4142461, old: "24", new: "27" }, { at: 4142587, old: "668b47406a00506a016a056a006a076a076a0056e84c6be9ff6a006aff6aff6aff6a006a0056e89a6be9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e81e6be9ff6a006aff6aff6aff6a006a0156e86c6be9ff668b574083c4406a00526a016a056a006a076a156a0256e8f06ae9ff6a006aff6aff6aff6a006a0256e83e6be9ff668b474083c4406a00506a016a056a006a076a1c6a0356e8c26ae9ff6a006aff6aff6aff6a006a0356e8106be9ff83c4406a00668b4f40516a016a056a006a086a046a0456e8946ae9ff6a006aff6aff6aff6a006a0456e8e26ae9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8666ae9ff6a006aff6aff6aff6a006a0556e8b46ae9ff668b474083c4406a00506a016a056a006a086a126a0656e8386ae9ff6a006aff6aff6aff6a006a0656e8866ae9ff668b4f4083c4406a00516a016a056a006a086a196a0756e80a6ae9ff6a006aff6aff6aff6a006a0756e8586ae9ff668b574083c4406a00526a016a056a006a096a026a0856e8dc69e9ff6a006aff6aff6aff6a006a0856e82a6ae9ff668b474083c4406a00506a016a056a006a096a106a0956e8ae69e9ff6a006aff6aff6aff6a006a0956e8fc69e9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e88069e9ff6a006aff6aff6aff6a006a0a56e8ce69e9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e85269e9ff6a006aff6aff6aff6a006a0b56e8a069e9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e82469e9ff6a00", new: "6869367f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8276be9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8626be9ff83c41ceb9d59e9e0070000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b18090002024b00ffffff000c1b090005014c00ffffff000d030a0005014d00ffffff000e070a0002024e00ffffff000f0a0a0005014f00ffffff0010110a0005015000ffffff0011180a0005015100ffffff0012010b0005015200ffffff00130f0b0005015300ffffff0014160b0005015400ffffff00151d0b0005015500ffffff001602000102025600ffffff00170c000105015700ffffff001813000105015800ffffff001902010105015900ffffff001a09010105015a00ffffff001b17010105015b00ffffff001c02020105015c00ffffff001d10020105015d00ffffff001e17020105015e00ffffff001f1e020105015f00ffffff00200d030105016000ffffff002111030102026100ffffff002214030105016200ffffff002318030102026300ffffff00241b030105016400ffffff002504040105016500ffffff00260b040105016600ffffff00ff" }, { at: 4144780, old: "4e02", new: "3a03" }, { at: 4144790, old: "0a", new: "0e" }, { at: 4145041, old: "04", new: "03" }, { at: 4145085, old: "8886be000000751633c9888ebf000000888ec0000000888ec1000000", new: "909090909090909033c9c786be000000020000009090909090909090" }, { at: 4145117, old: "8886c1000000888ebf000000888ec0000000", new: "909090909090909090909090909090909090" }, { at: 4146587, old: "668b47406a00506a016a056a006a076a076a0056e8ac5be9ff6a006aff6aff6aff6a006a0056e8fa5be9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e87e5be9ff6a006aff6aff6aff6a006a0156e8cc5be9ff668b574083c4406a00526a016a056a006a076a156a0256e8505be9ff6a006aff6aff6aff6a006a0256e89e5be9ff668b474083c4406a00506a016a056a006a076a1c6a0356e8225be9ff6a006aff6aff6aff6a006a0356e8705be9ff83c4406a00668b4f40516a016a056a006a086a046a0456e8f45ae9ff6a006aff6aff6aff6a006a0456e8425be9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8c65ae9ff6a006aff6aff6aff6a006a0556e8145be9ff668b474083c4406a00506a016a056a006a086a126a0656e8985ae9ff6a006aff6aff6aff6a006a0656e8e65ae9ff668b4f4083c4406a00516a016a056a006a086a196a0756e86a5ae9ff6a006aff6aff6aff6a006a0756e8b85ae9ff668b574083c4406a00526a016a056a006a096a026a0856e83c5ae9ff6a006aff6aff6aff6a006a0856e88a5ae9ff668b474083c4406a00506a016a056a006a096a106a0956e80e5ae9ff6a006aff6aff6aff6a006a0956e85c5ae9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e8e059e9ff6a006aff6aff6aff6a006a0a56e82e5ae9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e8b259e9ff6a006aff6aff6aff6a006a0b", new: "6809467f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8875be9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8c25be9ff83c41ceb9d59e9e0070000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b1b090005014b00ffffff000c030a0005014c00ffffff000d0a0a0005014d00ffffff000e110a0005014e00ffffff000f180a0005014f00ffffff0010010b0005015000ffffff00110f0b0005015100ffffff0012160b0005015200ffffff00131d0b0005015300ffffff001402000102025400ffffff00150c000105015500ffffff001613000105015600ffffff001702010105015700ffffff001809010105015800ffffff001917010105015900ffffff001a02020105015a00ffffff001b10020105015b00ffffff001c17020105015c00ffffff001d1e020105015d00ffffff001e0d030105015e00ffffff001f11030102025f00ffffff002014030105016000ffffff00211b030105016100ffffff002204040105016200ffffff00230b040105016300ffffff00ff" }, { at: 4149043, old: "8886be00000033c066817e40cf0766c7463c0400888ec20000", new: "909090909090888ec200000033c066817e40cf0766c7463c04" }, { at: 4149093, old: "8886bf0000008886c00000008886c1000000", new: "c786be000000000000009090909090909090" }, { at: 4419960, old: "74", new: "eb" }] }, { sizes: { "Scottish Premier Division": 12, "Scottish First Division": 12, "Scottish Second Division": 14, "Scottish Third Division": 10 }, bytes: [{ at: 4119546, old: "08", new: "02" }, { at: 4119578, old: "08", new: "02" }, { at: 4120616, old: "75", new: "eb" }, { at: 4121366, old: "2409", new: "2c0b" }, { at: 4121373, old: "24", new: "2c" }, { at: 4121445, old: "668b47406a00506a016a056a006a076a076a0056e8e2bde9ff6a006aff6aff6aff6a006a0056e830bee9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e8b4bde9ff6a006aff6aff6aff6a006a0156e802bee9ff668b574083c4406a00526a016a056a006a076a156a0256e886bde9ff6a006aff6aff6aff6a006a0256e8d4bde9ff668b474083c4406a00506a016a056a006a076a1c6a0356e858bde9ff6a006aff6aff6aff6a006a0356e8a6bde9ff83c4406a00668b4f40516a016a056a006a086a046a0456e82abde9ff6a006aff6aff6aff6a006a0456e878bde9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8fcbce9ff6a006aff6aff6aff6a006a0556e84abde9ff668b474083c4406a00506a016a056a006a086a126a0656e8cebce9ff6a006aff6aff6aff6a006a0656e81cbde9ff668b4f4083c4406a00516a016a056a006a086a196a0756e8a0bce9ff6a006aff6aff6aff6a006a0756e8eebce9ff668b574083c4406a00526a016a056a006a096a026a0856e872bce9ff6a006aff6aff6aff6a006a0856e8c0bce9ff668b474083c4406a00506a016a056a006a096a106a0956e844bce9ff6a006aff6aff6aff6a006a0956e892bce9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e816bce9ff6a006aff6aff6aff6a006a0a56e864bce9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e8e8bbe9ff6a006aff6aff6aff6a006a0b56e836bce9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e8babbe9ff6a006aff6aff6aff6a006a0c56e808bce9ff668b4f4083c4406a00516a016a056a006a0a6a0d6a0d56e88cbbe9ff6a006aff6aff6aff6a006a0d56e8dabb", new: "68d3e37e008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8bdbde9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8f8bde9ff83c41ceb9d59e9e0070000000a070005014000ffffff00010e070002024100ffffff000211070005014200ffffff000318070005014300ffffff00041f070005014400ffffff000507080005014500ffffff00060e080005014600ffffff000715080005014700ffffff00081c080005014800ffffff000905090005014900ffffff000a09090002024a00ffffff000b0c090005014b00ffffff000c13090005014c00ffffff000d1a090005014d00ffffff000e1e090002024e00ffffff000f020a0005014f00ffffff0010090a0005015000ffffff0011100a0005015100ffffff0012170a0005015200ffffff00131e0a0005015300ffffff0014040b0002025400ffffff0015070b0005015500ffffff00160e0b0005015600ffffff0017150b0005015700ffffff00181c0b0005015800ffffff001901000102025900ffffff001a04000105015a00ffffff001b0b000105015b00ffffff001c12000105015c00ffffff001d01010105015d00ffffff001e08010105015e00ffffff001f16010105015f00ffffff002001020105016000ffffff002108020105016100ffffff00220f020105016200ffffff002313020102026300ffffff002416020105016400ffffff00251d020105016500ffffff002605030105016600ffffff002709030102026700ffffff00280c030105016800ffffff002913030105016900ffffff002a1a030105016a00ffffff002b03040105016b00ffffff00ff" }, { at: 4123964, old: "4e", new: "c4" }, { at: 4123974, old: "0a", new: "0c" }, { at: 4124304, old: "889ebe000000751633c0888ebf0000008886c00000008886c1000000", new: "909090909090909033c0c786be000000020000029090909090909090" }, { at: 4124336, old: "888ec10000008886bf0000008886c0000000", new: "909090909090909090909090909090909090" }, { at: 4124540, old: "75", new: "eb" }, { at: 4124934, old: "7421", new: "9090" }, { at: 4128168, old: "cf07", new: "0000" }, { at: 4128245, old: "14", new: "0c" }, { at: 4128260, old: "0a", new: "06" }, { at: 4128276, old: "14", new: "0c" }, { at: 4128509, old: "16", new: "1a" }, { at: 4128551, old: "14", new: "0c" }, { at: 4128762, old: "2a", new: "26" }, { at: 4129819, old: "28", new: "26" }, { at: 4129827, old: "2a", new: "26" }, { at: 4129984, old: "7e", new: "eb" }, { at: 4131842, old: "0f84a0010000", new: "e9a101000090" }, { at: 4132503, old: "0f85e50a0000", new: "909090909090" }, { at: 4132549, old: "2409", new: "2c0b" }, { at: 4132556, old: "24", new: "2c" }, { at: 4132628, old: "668b47406a00506a016a056a006a066a1d6a0056e83392e9ff6a006a026a026a056a006a0056e88192e9ff83c4406a006aff6aff6aff6a016a0056e86c92e9ff668b4f406a00516a016a056a006a076a056a0156e8f391e9ff83c4406a006a026a026a056a006a0156e83e92e9ff6a006aff6aff6aff6a016a0156e82c92e9ff668b57406a00526a016a056a006a076a0c6a0256e8b391e9ff83c45c6a006a026a026a056a006a0256e8fe91e9ff6a006aff6aff6aff6a016a0256e8ec91e9ff668b47406a00506a016a056a006a076a136a0356e87391e9ff83c45c6a006a026a026a056a006a0356e8be91e9ff6a006aff6aff6aff6a016a0356e8ac91e9ff668b4f406a00516a016a056a006a076a1a6a0456e83391e9ff83c45c6a006a026a026a056a006a0456e87e91e9ff6a006aff6aff6aff6a016a0456e86c91e9ff668b57406a00526a016a056a006a086a096a0556e8f390e9ff83c45c6a006a026a026a056a006a0556e83e91e9ff6a006aff6aff6aff6a016a0556e82c91e9ff668b47406a00506a016a056a006a086a106a0656e8b390e9ff83c45c6a006a026a026a056a006a0656e8fe90e9ff6a006aff6aff6aff6a016a0656e8ec90e9ff668b4f406a00516a016a056a006a086a176a0756e87390e9ff83c45c6a006a026a026a056a006a0756e8be90e9ff6a006aff6aff6aff6a016a0756e8ac90e9ff668b57406a00526a016a056a006a086a1e6a0856e83390e9ff83c45c6a006a026a026a056a006a0856e87e90e9ff6a006aff6aff6aff6a016a0856e86c90e9ff668b47406a00506a016a056a006a096a0e6a0956e8f38fe9ff83c45c6a006a026a026a056a006a0956e83e90e9ff6a006aff6aff6aff6a016a0956e82c90e9", new: "68820f7f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e80e92e9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e84992e9ff83c41ceb9d59e9f3090000000a070005014000ffffff00010e070002024100ffffff000211070005014200ffffff000318070005014300ffffff00041f070005014400ffffff000507080005014500ffffff00060e080005014600ffffff000715080005014700ffffff00081c080005014800ffffff000905090005014900ffffff000a09090002024a00ffffff000b0c090005014b00ffffff000c13090005014c00ffffff000d1a090005014d00ffffff000e1e090002024e00ffffff000f020a0005014f00ffffff0010090a0005015000ffffff0011100a0005015100ffffff0012170a0005015200ffffff00131e0a0005015300ffffff0014040b0002025400ffffff0015070b0005015500ffffff00160e0b0005015600ffffff0017150b0005015700ffffff00181c0b0005015800ffffff001901000102025900ffffff001a04000105015a00ffffff001b0b000105015b00ffffff001c12000105015c00ffffff001d01010105015d00ffffff001e08010105015e00ffffff001f16010105015f00ffffff002001020105016000ffffff002108020105016100ffffff00220f020105016200ffffff002313020102026300ffffff002416020105016400ffffff00251d020105016500ffffff002605030105016600ffffff002709030102026700ffffff00280c030105016800ffffff002913030105016900ffffff002a1a030105016a00ffffff002b03040105016b00ffffff00ff" }, { at: 4139059, old: "7508", new: "9090" }, { at: 4139065, old: "0a", new: "0c" }, { at: 4139392, old: "7530", new: "9090" }, { at: 4139407, old: "88", new: "c7" }, { at: 4139413, old: "8886bf000000889ec00000008886c1000000", new: "000000029090909090909090909090909090" }, { at: 4139453, old: "8886be0000008886bf0000008886c0000000889ec1000000", new: "909090909090909090909090909090909090909090909090" }, { at: 4139606, old: "74", new: "eb" }, { at: 4139647, old: "57897e4cff90b000000066817e40cf077560", new: "6a01897e4cff90b0000000eb659090909090" }, { at: 4141527, old: "75", new: "eb" }, { at: 4142454, old: "24", new: "e7" }, { at: 4142461, old: "24", new: "27" }, { at: 4142587, old: "668b47406a00506a016a056a006a076a076a0056e84c6be9ff6a006aff6aff6aff6a006a0056e89a6be9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e81e6be9ff6a006aff6aff6aff6a006a0156e86c6be9ff668b574083c4406a00526a016a056a006a076a156a0256e8f06ae9ff6a006aff6aff6aff6a006a0256e83e6be9ff668b474083c4406a00506a016a056a006a076a1c6a0356e8c26ae9ff6a006aff6aff6aff6a006a0356e8106be9ff83c4406a00668b4f40516a016a056a006a086a046a0456e8946ae9ff6a006aff6aff6aff6a006a0456e8e26ae9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8666ae9ff6a006aff6aff6aff6a006a0556e8b46ae9ff668b474083c4406a00506a016a056a006a086a126a0656e8386ae9ff6a006aff6aff6aff6a006a0656e8866ae9ff668b4f4083c4406a00516a016a056a006a086a196a0756e80a6ae9ff6a006aff6aff6aff6a006a0756e8586ae9ff668b574083c4406a00526a016a056a006a096a026a0856e8dc69e9ff6a006aff6aff6aff6a006a0856e82a6ae9ff668b474083c4406a00506a016a056a006a096a106a0956e8ae69e9ff6a006aff6aff6aff6a006a0956e8fc69e9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e88069e9ff6a006aff6aff6aff6a006a0a56e8ce69e9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e85269e9ff6a006aff6aff6aff6a006a0b56e8a069e9ff668b474083c4406a00506a016a056a006a0a6a066a0c56e82469e9ff6a00", new: "6869367f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8276be9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8626be9ff83c41ceb9d59e9e0070000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b18090002024b00ffffff000c1b090005014c00ffffff000d030a0005014d00ffffff000e070a0002024e00ffffff000f0a0a0005014f00ffffff0010110a0005015000ffffff0011180a0005015100ffffff0012010b0005015200ffffff00130f0b0005015300ffffff0014160b0005015400ffffff00151d0b0005015500ffffff001602000102025600ffffff00170c000105015700ffffff001813000105015800ffffff001902010105015900ffffff001a09010105015a00ffffff001b17010105015b00ffffff001c02020105015c00ffffff001d10020105015d00ffffff001e17020105015e00ffffff001f1e020105015f00ffffff00200d030105016000ffffff002111030102026100ffffff002214030105016200ffffff002318030102026300ffffff00241b030105016400ffffff002504040105016500ffffff00260b040105016600ffffff00ff" }, { at: 4144780, old: "4e02", new: "3a03" }, { at: 4144790, old: "0a", new: "0e" }, { at: 4145041, old: "04", new: "03" }, { at: 4145085, old: "8886be000000751633c9888ebf000000888ec0000000888ec1000000", new: "909090909090909033c9c786be000000020000009090909090909090" }, { at: 4145117, old: "8886c1000000888ebf000000888ec0000000", new: "909090909090909090909090909090909090" }, { at: 4146587, old: "668b47406a00506a016a056a006a076a076a0056e8ac5be9ff6a006aff6aff6aff6a006a0056e8fa5be9ff668b4f4083c4406a00516a016a056a006a076a0e6a0156e87e5be9ff6a006aff6aff6aff6a006a0156e8cc5be9ff668b574083c4406a00526a016a056a006a076a156a0256e8505be9ff6a006aff6aff6aff6a006a0256e89e5be9ff668b474083c4406a00506a016a056a006a076a1c6a0356e8225be9ff6a006aff6aff6aff6a006a0356e8705be9ff83c4406a00668b4f40516a016a056a006a086a046a0456e8f45ae9ff6a006aff6aff6aff6a006a0456e8425be9ff668b574083c4406a00526a016a056a006a086a0b6a0556e8c65ae9ff6a006aff6aff6aff6a006a0556e8145be9ff668b474083c4406a00506a016a056a006a086a126a0656e8985ae9ff6a006aff6aff6aff6a006a0656e8e65ae9ff668b4f4083c4406a00516a016a056a006a086a196a0756e86a5ae9ff6a006aff6aff6aff6a006a0756e8b85ae9ff668b574083c4406a00526a016a056a006a096a026a0856e83c5ae9ff6a006aff6aff6aff6a006a0856e88a5ae9ff668b474083c4406a00506a016a056a006a096a106a0956e80e5ae9ff6a006aff6aff6aff6a006a0956e85c5ae9ff668b4f4083c4406a00516a016a056a006a096a176a0a56e8e059e9ff6a006aff6aff6aff6a006a0a56e82e5ae9ff668b574083c4406a00526a016a056a006a096a1e6a0b56e8b259e9ff6a006aff6aff6aff6a006a0b", new: "6809467f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e8875be9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e8c25be9ff83c41ceb9d59e9e0070000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b1b090005014b00ffffff000c030a0005014c00ffffff000d0a0a0005014d00ffffff000e110a0005014e00ffffff000f180a0005014f00ffffff0010010b0005015000ffffff00110f0b0005015100ffffff0012160b0005015200ffffff00131d0b0005015300ffffff001402000102025400ffffff00150c000105015500ffffff001613000105015600ffffff001702010105015700ffffff001809010105015800ffffff001917010105015900ffffff001a02020105015a00ffffff001b10020105015b00ffffff001c17020105015c00ffffff001d1e020105015d00ffffff001e0d030105015e00ffffff001f11030102025f00ffffff002014030105016000ffffff00211b030105016100ffffff002204040105016200ffffff00230b040105016300ffffff00ff" }, { at: 4149043, old: "8886be00000033c066817e40cf0766c7463c0400888ec20000", new: "909090909090888ec200000033c066817e40cf0766c7463c04" }, { at: 4149093, old: "8886bf0000008886c00000008886c1000000", new: "c786be000000000000009090909090909090" }, { at: 4419960, old: "74", new: "eb" }] }, { sizes: { "Scottish Premier Division": 10, "Scottish First Division": 10, "Scottish Second Division": 10, "Scottish Third Division": 10 }, bytes: [{ at: 4119546, old: "08", new: "0a" }, { at: 4119578, old: "08", new: "0a" }, { at: 4120616, old: "75", new: "eb" }, { at: 4124310, old: "75", new: "eb" }, { at: 4124540, old: "75", new: "eb" }, { at: 4124934, old: "7421", new: "9090" }, { at: 4128183, old: "7531", new: "9090" }, { at: 4128401, old: "754f", new: "9090" }, { at: 4128727, old: "7518", new: "9090" }, { at: 4129813, old: "7508", new: "9090" }, { at: 4131842, old: "0f84a0010000", new: "e9a101000090" }, { at: 4132503, old: "0f85e50a0000", new: "909090909090" }, { at: 4132628, old: "668b47406a00506a016a056a006a066a1d6a0056e83392e9ff6a006a026a026a056a006a0056e88192e9ff83c4406a006aff6aff6aff6a016a0056e86c92e9ff668b4f406a00516a016a056a006a076a056a0156e8f391e9ff83c4406a006a026a026a056a006a0156e83e92e9ff6a006aff6aff6aff6a016a0156e82c92e9ff668b57406a00526a016a056a006a076a0c6a0256e8b391e9ff83c45c6a006a026a026a056a006a0256e8fe91e9ff6a006aff6aff6aff6a016a0256e8ec91e9ff668b47406a00506a016a056a006a076a136a0356e87391e9ff83c45c6a006a026a026a056a006a0356e8be91e9ff6a006aff6aff6aff6a016a0356e8ac91e9ff668b4f406a00516a016a056a006a076a1a6a0456e83391e9ff83c45c6a006a026a026a056a006a0456e87e91e9ff6a006aff6aff6aff6a016a0456e86c91e9ff668b57406a00526a016a056a006a086a096a0556e8f390e9ff83c45c6a006a026a026a056a006a0556e83e91e9ff6a006aff6aff6aff6a016a0556e82c91e9ff668b47406a00506a016a056a006a086a106a0656e8b390e9ff83c45c6a006a026a026a056a006a0656e8fe90e9ff6a006aff6aff6aff6a016a0656e8ec90e9ff668b4f406a00516a016a056a006a086a176a0756e87390e9ff83c45c6a006a026a026a056a006a0756e8be90e9ff6a006aff6aff6aff6a016a0756e8ac90e9ff668b57406a00526a016a056a006a086a1e6a0856e83390e9ff83c45c6a006a", new: "68820f7f008b0c240fbe0185c0785983042406a840752c6a000fbf5740520fbe5105520fbe5104520fbe5103520fbe5102520fbe5101525056e80e92e9ff83c424ebc283e03f6a000fbe5104520fbe5103520fbe5102520fbe5101525056e84992e9ff83c41ceb9d59e9f3090000000b070005014000ffffff000112070005014100ffffff000219070005014200ffffff000301080005014300ffffff000408080005014400ffffff00050f080005014500ffffff000616080005014600ffffff00071d080005014700ffffff000806090005014800ffffff00090d090005014900ffffff000a14090005014a00ffffff000b1b090005014b00ffffff000c030a0005014c00ffffff000d0a0a0005014d00ffffff000e110a0005014e00ffffff000f180a0005014f00ffffff0010010b0005015000ffffff00110f0b0005015100ffffff0012160b0005015200ffffff00131d0b0005015300ffffff001402000102025400ffffff00150c000105015500ffffff001613000105015600ffffff001702010105015700ffffff001809010105015800ffffff001917010105015900ffffff001a02020105015a00ffffff001b10020105015b00ffffff001c17020105015c00ffffff001d1e020105015d00ffffff001e0d030105015e00ffffff001f11030102025f00ffffff002014030105016000ffffff00211b030105016100ffffff002204040105016200ffffff00230b040105016300ffffff00ff" }, { at: 4139059, old: "7508", new: "9090" }, { at: 4139392, old: "7530", new: "9090" }, { at: 4139407, old: "88", new: "c7" }, { at: 4139413, old: "8886bf000000889ec00000008886c1000000", new: "000000019090909090909090909090909090" }, { at: 4139453, old: "8886be0000008886bf0000008886c0000000889ec1000000", new: "909090909090909090909090909090909090909090909090" }, { at: 4139606, old: "74", new: "eb" }, { at: 4139647, old: "57897e4cff90b000000066817e40cf077560", new: "6a01897e4cff90b0000000eb659090909090" }, { at: 4141527, old: "75", new: "eb" }, { at: 4145091, old: "75", new: "eb" }] }] };
var seasonsizes_default = { places, sets };

// ../CM0102-Tools-Core/src/db/sizes.ts
var PLACES = sizesdata_default ?? sizesdata_exports;
var CO = 107;
var CLUB = CLUB_SIZE;
var ID = "league-size:";
var reserveSide = (s) => /(\s(b|ii|iii|2|3|c)|reserves?|\su-?\d\d|amateure?)$/i.test(s.trim());
var FREE = freesizes_default ?? freesizes_exports;
var FREE_ID = "free-size:";
var row = (d, n) => [d, n, n];
var groups = (d, l, n) => l.map((g) => row(`${d} ${g}`, n));
var FREE_PLACES = {
  England: { exactly: 92, outside: ["English Conference"] },
  Greece: { atMost: 44 },
  Italy: {},
  Germany: {},
  Croatia: { atLeast: 48 },
  Russia: { atLeast: 34 },
  Spain: { tiers: [[row("Spanish First Division", 20)], [row("Spanish Second Division", 22)], groups("Spanish Second Division", ["B1", "B2", "B3", "B4"], 20)], lower: ["Spanish Lower Division"] },
  Portugal: { tiers: [[row("Portuguese Premier League", 18)], [row("Portuguese Second League", 18)], groups("Portuguese Second Division B", ["North", "Central", "South"], 20)], lower: ["Portuguese Third Division"] },
  France: { tiers: [[row("French First Division", 18)], [row("French Second Division", 20)], [row("French National", 20)]], lower: ["French CFA"] },
  Holland: { tiers: [[row("Dutch Premier Division", 18)], [row("Dutch First Division", 18)]], lower: [] },
  Belgium: { tiers: [[row("Belgian First Division", 18)], [row("Belgian Second Division", 18)], groups("Belgian Third Division", ["A", "B"], 16)], lower: ["Belgian Fourth Division  A", "Belgian Fourth Division  B", "Belgian Fourth Division  C", "Belgian Fourth Division  D"] },
  Scotland: { atLeast: 30, atMost: 38, tiers: [[row("Scottish Premier Division", 12)], [row("Scottish First Division", 10)], [row("Scottish Second Division", 10)], [row("Scottish Third Division", 10)]], lower: [] },
  "Northern Ireland": { atLeast: 20, atMost: 32, tiers: [[row("Northern Irish League Premier Division", 10)], [row("Northern Irish League First Division", 10)]], lower: ["Northern Irish League Lower Division"] },
  Sweden: { tiers: [[row("Swedish Premier Division", 14)], [row("Swedish First Division", 16)], groups("Swedish Second Division", ["North", "West Svealand", "East Svealand", "West Gotaland", "East Gotaland", "South Gotaland"], 12)], lower: ["Swedish Lower Division"] },
  Denmark: { tiers: [[row("Danish Premier Division", 12)], [row("Danish First Division", 16)], [row("Danish Second Division", 16)]], lower: [] },
  Turkey: { atLeast: 34, tiers: [[row("Turkish Premier Division", 18)], [row("Turkish 2. Division Category A", 20)], groups("Turkish 2. Division Category B", ["G1", "G2", "G3", "G4", "G5"], 10)], lower: ["Turkish Lower Division"] },
  Japan: { tiers: [[row("Japanese J-League 1", 16)], [row("Japanese J-League 2", 12)]], lower: ["Japanese Football League"] }
};
var SEASONS = seasonsizes_default ?? seasonsizes_exports;
var SEASON_FIRST = 1965;
var SEASON_LAST = 2e3;
var setOf = (place, sizes) => (SEASONS.sets[place] ?? []).find((x) => Object.entries(x.sizes).every(([d, n]) => sizes[d] === n));
function seasonNote(place, year) {
  if (place === "Scotland" && year < 1975) return "18 and 20 clubs: the game has too few Scottish clubs for them";
  if (place === "Germany" && year < 1981) return "the Second Division had more than one group then";
  return "no numbers for this season here";
}
function seasonSizes(place, year) {
  const s = SEASONS.places[place], l = s == null ? void 0 : s.seasons[year - SEASON_FIRST];
  return l ? Object.fromEntries(s.divisions.map((d, i) => [d, l[i]])) : null;
}
var ALL = { ...PLACES };
for (const [n, f] of Object.entries(FREE_PLACES)) if (f.tiers) ALL[n] = { tiers: f.tiers, lower: f.lower, bytes: [] };
var own = (p) => p.tiers.flat().map(([d]) => d).filter((d) => FREE[d]);
var together = (place) => own(ALL[place]).filter((d) => {
  var _a;
  return !((_a = FREE_PLACES[place].outside) == null ? void 0 : _a.includes(d));
});
var hex = (v, n) => {
  const b = Buffer.alloc(4);
  b.writeInt32LE(v);
  return b.toString("hex", 0, n);
};
var meetings = (f, n) => f.meets ? f.meets[n] ?? 2 : 2;
var rounds = (f, n) => meetings(f, n) * (n + n % 2 - 1);
var isSizePatch = (id) => id.startsWith(ID);
var sizedPlaces = (ids) => ids.filter(isSizePatch).map((i) => i.slice(ID.length)).filter((p) => PLACES[p]);
function changedSizes(places2) {
  var _a;
  const m = /* @__PURE__ */ new Map();
  for (const p of places2) for (const t of ((_a = PLACES[p]) == null ? void 0 : _a.tiers) ?? []) for (const [d, n, s] of t) if (s !== null && s !== n) m.set(norm(d), s);
  return m;
}
function sizesNow(patches) {
  const m = changedSizes(sizedPlaces(patches.map((p) => p.id)));
  for (const p of patches) if (isFreeSizePatch(p.id)) for (const [d, n] of Object.entries(p.data ?? {})) m.set(norm(d), n);
  return m;
}
function names(dir) {
  try {
    const j = JSON.parse(fs2.readFileSync(path2.join(dir, "builder_names.json"), "utf8"));
    return (Array.isArray(j.patches) ? j.patches : []).map((p) => ({ id: String((p == null ? void 0 : p.id) ?? ""), data: p == null ? void 0 : p.data, season: p == null ? void 0 : p.season }));
  } catch {
    return [];
  }
}
var isFreeSizePatch = (id) => id.startsWith(FREE_ID);
function freeProblem(place, sizes) {
  var _a;
  const p = ALL[place], f = FREE_PLACES[place];
  if (!p || !f) return `${place} has no own numbers of clubs`;
  const l = own(p), t = together(place);
  let sum = 0;
  if (setOf(place, sizes) && Object.keys(sizes).length === p.tiers.flat().length) return "";
  for (const d of Object.keys(sizes)) if (!l.includes(d) && !(sizes[d] === ((_a = p.tiers.flat().find(([x]) => x === d)) == null ? void 0 : _a[1]))) return `the number of clubs of ${d} cannot change`;
  for (const d of l) {
    const n = sizes[d] ?? FREE[d].clubs, { min, max } = FREE[d];
    if (!Number.isInteger(n) || n < min || n > max) return `${d} can have ${min} to ${max} clubs`;
    if (t.includes(d)) sum += n;
  }
  if (f.exactly && sum !== f.exactly) return `the divisions of ${place} must have ${f.exactly} clubs together, and now have ${sum}`;
  if (f.atLeast && sum < f.atLeast) return `the divisions of ${place} must have ${f.atLeast} clubs together or more, and now have ${sum}`;
  if (f.atMost && sum > f.atMost) return `the divisions of ${place} can have ${f.atMost} clubs together, and now have ${sum}`;
  return "";
}
var rowHex = (i, t) => {
  const w = parseInt(t.slice(6, 8), 16);
  return hex(i, 1) + t + (w === 5 || w === 6 ? "01" : "02") + hex(64 | i, 1) + "00ffffff00";
};
function divisionBytes(d, n, any) {
  const f = FREE[d];
  if (n === f.clubs && !(f.always && any)) return [];
  const r = rounds(f, n), t = f.dates[n], out = [];
  let rows = "";
  const put = (at, was, now, len) => {
    if (at) out.push({ at, old: hex(was, len), new: hex(now, len) });
  };
  for (let i = 0; i < t.length; i += 8) rows += rowHex(i / 8, t.slice(i, i + 8));
  const loop = (l) => {
    const body = l.code + rows + "ff";
    if (body.length > l.old.length || t.length !== r * 8) throw new CMError(`the rounds of ${d} do not fit`);
    out.push({ at: l.at, old: l.old.slice(0, body.length), new: body });
  };
  put(f.roundsMem, f.rounds * 65, r * 65, 4);
  put(f.roundsAt, f.rounds, r, 2);
  put(f.tableMem, f.clubs * 59, n * 59, 4);
  put(f.clubsAt, f.clubs, n, 2);
  for (const [at, k, was] of f.more ?? []) put(at, was, k === "r" ? r : n, 2);
  loop(f);
  if (f.also) loop(f.also);
  if (f.meetAt && meetings(f, n) !== f.meet) out.push({ at: f.meetAt.at, old: f.meetAt.old, new: f.meetAt.new.replace("NN", hex(meetings(f, n), 1)) });
  return out;
}
var FITS = {
  // clubs that stay at the start; clubs of the lower divisions in the Greek Cup of 44; its loop always took one of them, so with none it is jumped over
  Greece: (n, sum, put, code) => {
    put(4359105, 14, n("Greek National A Division"), 1);
    put(4359119, 14, n("Greek National B Division"), 1);
    for (const at of [2005857, 2005896]) put(at, 16, 44 - sum, 1);
    if (sum === 44) code(2005877, "8b8f", "eb14");
  },
  Portugal: (_, sum, put) => {
    for (const at of [3990266, 3990440]) put(at, 768, (164 - sum) * 6, 4);
  },
  // the cup of 164
  // Italian Cup: with fewer clubs the next one of Serie C1; with more, those that stay in Serie A below the first 14 in the place of a club of C1. The real fixtures of 2001-02 are for 18 clubs. The
  // last two: where the table ends, for the play-offs of clubs that are level
  Italy: (n, _, put, code) => {
    const a = n("Italian Serie A");
    if (a === 18) return;
    put(2370160, 106, 195, 1);
    for (const at of [2366320, 2369954]) put(at, 41, 23 + a, 1);
    if (a < 18) put(2358042, 5, 6, 1);
    else {
      code(2358287, "8b1d74f59c00391a75188b5c24140fbfce466683fe2089448c1c0f8484000000eb748b5c2414", "8b123b1574f59c00743c3b1570f59c007434eb12909090909090909090909090909090909090");
      put(2358416, 5, 127, 1);
    }
  },
  // the FA Cup and the FA Trophy
  England: (n, _, put) => {
    const c = n("English Conference");
    put(1506018, 22, c, 1);
    put(1506023, 38, 60 - c, 1);
    put(1506829, 21, c - 1, 1);
    put(1506987, 37, 59 - c, 1);
    for (const at of [1512395, 1512411]) put(at, 10, 32 - c, 1);
    put(1512489, 60, 6 * (32 - c), 1);
  },
  Sweden: (n, _, put) => put(4774650, 30, 16 + n("Swedish Premier Division"), 1),
  // the cup of 244
  Denmark: (_, sum, put) => put(1381149, 288, 6 * (92 - sum), 4),
  // the cup of 92
  Turkey: (_, sum, put, code) => {
    const low = 64 - sum;
    if (low === 26) return;
    put(5229938, 156, 6 * low, 4);
    code(5229844, "0fbf4c241068400a4c006a048d5424205152e80886040083c41033c08d4c247cba1a000000", "8b4c241068400a4c006a048d5424205152e80986040083c41033c08d8c24" + hex(24 + 4 * (low - 1), 4) + "6a" + hex(low, 1) + "5a");
  },
  Holland: (n, sum, put) => {
    put(2050530, 50, 86 - sum, 4);
    put(2050659, 50, 86 - sum, 1);
    put(2050685, 50, 86 - sum, 4);
    const r = rounds(FREE["Dutch First Division"], n("Dutch First Division")), x = Math.floor(r / 4), y = r - 3 * x, o = n("Dutch First Division") % 2;
    put(2057680, 8, x, 1);
    put(2057692, 16, 2 * x, 1);
    put(2057704, 26, 2 * x + y, 1);
    put(2059226, 10, y - o, 1);
    put(2059238, 8, x - o, 1);
  },
  Belgium: (n, sum, put) => {
    put(121317, 44, 80 - sum, 1);
    put(121333, 44, 80 - sum, 4);
    put(121412, 264, 6 * (80 - sum), 4);
    const r = rounds(FREE["Belgian Second Division"], n("Belgian Second Division")), y = Math.ceil(r / 3), x = r - 2 * y, o = n("Belgian Second Division") % 2;
    put(131376, 10, x, 1);
    put(131388, 22, x + y, 1);
    put(132538, 10, x - o, 1);
    put(132556, 12, y - o, 1);
    put(146050, 15 * 59, (n("Belgian Second Division") - 3) * 59, 4);
  },
  France: (_, sum, put, code) => {
    const k = hex(222 - sum, 4);
    for (const at of [1813379, 1813551]) code(at, "6681ebd10766f7db1bdb83e3fe81c3b8000000", "bb" + k + "90".repeat(14));
    if (sum < 38) put(1807085, 34, 72 - sum, 1);
    code(1813733, "662dd10766f7d81bc024fe05b8000000", "b8" + k + "90".repeat(11));
    code(1823287, "6681ead10766f7da1bd283e2fe83c210", "ba" + hex(54 - sum, 4) + "90".repeat(11));
    put(1823406, 96, 6 * (54 - sum), 1);
  },
  Croatia: (n, sum, put, code) => {
    const g = n("Croatian Second Division North"), both = g + n("Croatian Second Division South");
    put(1135102, 32, both, 1);
    put(1135155, 16, g, 1);
    put(1135293, 32, both, 1);
    if (sum !== 48) for (const b of PLACES.Croatia.bytes.filter((x) => x.at >= 1145960 && x.at < 1146051)) code(b.at, b.old, b.new.replace("81feb4000000", "81fe" + hex(6 * (48 - n("Croatian First Division")), 4)));
  },
  Russia: (n, _, put) => {
    const a = n("Russian First Division"), p = n("Russian Premier Division"), s = 48 - p, k = 6 * s + 5;
    put(4106111, 18, a, 1);
    for (const [at, was, now] of [[4103107, 32, s], [4103135, 197, k], [4103150, 196, k - 1], [4103172, 196, k - 1], [4103218, 32, s], [4103239, 32, s], [4103269, 197, k], [4103285, 14, s - a], [4103288, 196, k - 1]]) put(at, was, now, 1);
  },
  Scotland: (_, sum, put, code) => {
    const x = sum - 30;
    for (const at of [4119546, 4119578]) put(at, 8, 8 - x, 1);
    put(4129827, 42, 42 + x, 2);
    for (const at of [4128245, 4128276, 4128551]) put(at, 20, 20 + 2 * x, 1);
    put(4128260, 10, 10 + x, 1);
    put(4128509, 22, 22 - x, 4);
    put(4128762, 42, 42 + x, 4);
    if (x > 4) code(4130641, "8a9eb20000008b8ea7000000fec347889eb20000008914088b8ea700000083c006c64408fe008b8ea7000000", "8b8ea7000000478a9eb200000080fb" + hex(Math.floor((22 - x) / 3), 1) + "80d300889eb200000089140883c006c64408fe009090909090909090");
  },
  "Northern Ireland": (_, sum, put, code) => {
    const l = 32 - sum;
    put(3714463, 66, 6 * l - 6, 1);
    put(3714473, 71, 6 * l - 1, 1);
    put(3714483, 70, 6 * l - 2, 1);
    put(3714517, 12, l, 1);
    put(3714579, 72, 6 * l, 1);
    if (!l) code(3714532, "33c0", "eb30");
  },
  Japan: (n, _, put, code) => {
    const j = n("Japanese J-League 2"), l = 59 - j;
    put(2500237, 47, l, 1);
    put(2500282, 47, l, 1);
    put(2500370, 47, l, 4);
    put(2500417, 282, 6 * l, 4);
    put(2500473, 294, 6 * (l + 2), 4);
    put(2500490, 52, l + 5, 4);
    put(2500557, 312, 6 * (l + 5), 4);
    if (j > 12) for (const at of [2513594, 2513637]) code(at, "0fbf563e", "6a0c5a90");
  }
};
function freeSizeBytes(place, sizes) {
  var _a;
  const why = freeProblem(place, sizes);
  if (why) throw new CMError(why);
  const set = setOf(place, sizes);
  if (set) return set.bytes;
  const l = own(ALL[place]), n = (d) => sizes[d] ?? FREE[d].clubs;
  if (l.every((d) => n(d) === FREE[d].clubs)) return [];
  const out = l.flatMap((d) => divisionBytes(d, n(d), true)), sum = together(place).reduce((a, d) => a + n(d), 0);
  (_a = FITS[place]) == null ? void 0 : _a.call(FITS, n, sum, (at, was, now, len) => {
    if (was !== now) out.push({ at, old: hex(was, len), new: hex(now, len) });
  }, (at, old, now) => {
    if (old.length !== now.length) throw new CMError(`the change at ${at.toString(16)} has another length`);
    out.push({ at, old, new: now });
  });
  return out;
}
function freeSizesIn(exe, loose = () => false) {
  var _a, _b;
  const out = [], u16 = (o) => exe[o] | exe[o + 1] << 8;
  const there = (l) => l.length > 0 && l.every((b) => {
    for (let i = 0; i < b.new.length / 2; i++) if (exe[b.at + i] !== parseInt(b.new.slice(2 * i, 2 * i + 2), 16) && !loose(b.at + i)) return false;
    return true;
  });
  for (const [place, f] of Object.entries(FREE_PLACES)) {
    const set = (SEASONS.sets[place] ?? []).find((x) => there(x.bytes));
    if (set) {
      out.push({ place, sizes: set.sizes, bytes: set.bytes });
      continue;
    }
    const sizes = {};
    for (const d of own(ALL[place])) {
      const x = FREE[d], at = x.clubsAt || ((_b = (_a = x.more) == null ? void 0 : _a.find((m) => m[1] === "n")) == null ? void 0 : _b[0]) || 0;
      sizes[d] = u16(at);
    }
    if (!f || freeProblem(place, sizes)) continue;
    const bytes = freeSizeBytes(place, sizes);
    if (there(bytes)) out.push({ place, sizes, bytes });
  }
  return out;
}
function freePatch(place, nation, sizes, name, season) {
  const set = setOf(place, sizes), l = set ? Object.keys(set.sizes) : own(ALL[place]), full = set ? set.sizes : Object.fromEntries(l.map((d) => [d, sizes[d] ?? FREE[d].clubs]));
  return { id: FREE_ID + place, note: `${nation}: ${l.map((d) => `${name(d)} ${full[d]}`).join(", ")} clubs`, bytes: freeSizeBytes(place, full), sizes: full, data: full, ...season ? { season } : {} };
}
var Work = class {
  constructor(dir) {
    /** the name the exe looks for -> row */
    this.comps = /* @__PURE__ */ new Map();
    this.count = /* @__PURE__ */ new Map();
    this.free = /* @__PURE__ */ new Map();
    this.season = /* @__PURE__ */ new Map();
    const j = readJournal(dir);
    if (j) throw new CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`);
    this.db = new Database(dir);
    if (this.db.problems.length) throw new CMError("the database is damaged: " + this.db.problems.join("; "));
    const f = path2.join(dir, "club_comp.dat");
    if (!fs2.existsSync(f)) throw new CMError("club_comp.dat is not in the database folder");
    this.cc = fs2.readFileSync(f);
    for (let i = 0; (i + 1) * CO <= this.cc.length; i++) {
      const n = norm(CONFIG.originalName("comp", decodeText2(this.cc, i * CO + 4, 51)));
      if (!this.comps.has(n)) this.comps.set(n, i);
    }
    for (let c = 0; c < this.db.nDom; c++) this.count.set(this.div(c), (this.count.get(this.div(c)) ?? 0) + 1);
    const l = names(dir);
    this.on = new Set(sizedPlaces(l.map((p) => p.id)));
    for (const p of l) if (isFreeSizePatch(p.id) && p.data && ALL[p.id.slice(FREE_ID.length)]) {
      this.free.set(p.id.slice(FREE_ID.length), p.data);
      if (typeof p.season === "number") this.season.set(p.id.slice(FREE_ID.length), p.season);
    }
  }
  div(c) {
    return this.db.cbuf.readInt32LE(c * CLUB + C_DIV);
  }
  nat(c) {
    return this.db.cbuf.readInt32LE(c * CLUB + C_NATION);
  }
  rep(c) {
    return this.db.cbuf.readInt16LE(c * CLUB + C_REP);
  }
  id(name) {
    return this.comps.get(norm(name)) ?? -1;
  }
  name(id) {
    return id < 0 ? "" : decodeText2(this.cc, id * CO + 4, 51);
  }
  /** the nation that plays in this place, -1 = the database lacks a division */
  holder(p) {
    const ids = p.tiers.flat().map(([d]) => this.id(d));
    if (ids.some((i) => i < 0)) return -1;
    const n = this.cc.readInt32LE(ids[0] * CO + 93);
    return ids.every((i) => this.cc.readInt32LE(i * CO + 93) === n) ? n : -1;
  }
};
function seasonsOf(place) {
  const s = SEASONS.places[place];
  return s ? s.seasons.map((sizes, i) => ({ year: SEASON_FIRST + i, sizes, why: sizes ? "" : seasonNote(place, SEASON_FIRST + i) })) : [];
}
function sizeChoices(dir) {
  const w = new Work(dir);
  return Object.entries(ALL).map(([place, p]) => {
    var _a;
    const n = w.holder(p), lost = p.tiers.flat().find(([d]) => w.id(d) < 0);
    const divisions = p.tiers.flat().filter(([, a]) => a !== null).map(([d, normal, size, game]) => ({ name: w.name(w.id(d)) || d, clubs: w.count.get(w.id(d)) ?? 0, normal, size, game: game ?? normal }));
    const f = FREE_PLACES[place], free = f ? { divisions: own(p).map((d) => ({ key: d, name: w.name(w.id(d)) || d, game: FREE[d].clubs, min: FREE[d].min, max: FREE[d].max, meets: { ...FREE[d].meets ?? {} }, counts: together(place).includes(d) })), exactly: f.exactly ?? 0, atLeast: f.atLeast ?? 0, atMost: f.atMost ?? 0, now: w.free.get(place) ?? null, season: w.season.get(place) ?? null, seasonDivisions: (((_a = SEASONS.places[place]) == null ? void 0 : _a.divisions) ?? []).map((d) => ({ key: d, name: w.name(w.id(d)) || d })), seasons: seasonsOf(place) } : null;
    return { place, nation: n < 0 ? place : w.db.nationName(n), season: PLACES[place] ? p.season ?? "1980-81" : "", divisions, free, on: w.on.has(place), why: n >= 0 ? "" : lost ? `the database does not have the competition "${lost[0]}"` : "its divisions belong to different nations" };
  });
}
var wanted = (place, on, free, d, normal, size) => !on ? normal : !free ? size : (FREE[d] || free[d]) && freeSizeBytes(place, free).length ? free[d] ?? FREE[d].clubs : normal;
function deal(w, { place, on, sizes: free, season }) {
  const p = ALL[place];
  if (!p) throw new CMError(`the league sizes of "${place}" cannot change`);
  const nat = w.holder(p);
  if (nat < 0) throw new CMError(`the database lacks a division of the league of ${place}: make the database fit the game first (Adapt To CM0102 in CM Database Tool)`);
  const nation = w.db.nationName(nat), all = Array.from({ length: w.db.nDom }, (_, c) => c), from = /* @__PURE__ */ new Map(), before = new Map(w.count), known = new Set(p.tiers.flat().map(([d]) => w.id(d)));
  const side = (c) => reserveSide(w.db.clubNames[c]), at = (d) => w.count.get(d) ?? 0;
  const best = (l) => l.filter((c) => !side(c)).sort((a, b) => w.rep(b) - w.rep(a) || a - b), inDiv = (d) => all.filter((c) => w.div(c) === d);
  const move = (c, to) => {
    const f = w.div(c);
    if (!from.has(c)) from.set(c, f);
    w.count.set(f, at(f) - 1);
    w.count.set(to, at(to) + 1);
    w.db.cbuf.writeInt32LE(to, c * CLUB + C_DIV);
  };
  const tiers = p.tiers.map((t) => t.map(([d, normal, size]) => ({ id: w.id(d), want: wanted(place, on, free, d, normal, size) })));
  let lower = p.lower.map((d) => w.id(d)).filter((d) => d >= 0);
  if (!lower.length) lower = [w.id("A Lower Division")].filter((d) => d >= 0);
  const below = (t) => tiers[t + 1] ?? lower.map((id) => ({ id, want: null }));
  tiers.forEach((tier, t) => {
    for (const d of tier) {
      if (d.want === null) continue;
      while (at(d.id) > d.want) {
        const l = best(inDiv(d.id)), all0 = inDiv(d.id).filter(side), c = all0[all0.length - 1] ?? l[l.length - 1], to = below(t).slice().sort((a, b) => at(a.id) - (a.want ?? 0) - (at(b.id) - (b.want ?? 0)))[0];
        if (!to) throw new CMError(`there is no division below ${w.name(d.id)} for the clubs that leave it`);
        move(c, to.id);
      }
      while (at(d.id) < d.want) {
        let l = [];
        for (const b of below(t).slice().sort((a, b2) => at(b2.id) - (b2.want ?? 0) - (at(a.id) - (a.want ?? 0)))) {
          l = best(inDiv(b.id));
          if (l.length) break;
        }
        if (!tiers[t + 1]) {
          l = best(all.filter((c) => w.nat(c) === nat && !known.has(w.div(c))));
        }
        for (let u = t + 2; !l.length && u <= tiers.length; u++) l = tiers[u] ? best(tiers[u].flatMap((x) => inDiv(x.id))) : best(all.filter((c) => w.nat(c) === nat && !known.has(w.div(c))));
        if (!l.length) throw new CMError(`${nation} has too few clubs: ${w.name(d.id)} needs ${d.want} and has ${at(d.id)}`);
        move(l[0], d.id);
      }
    }
  });
  const divisions = tiers.flat().map((d) => ({ name: w.name(d.id), before: before.get(d.id) ?? 0, after: at(d.id) })), fixed = p.tiers.flat().filter(([, a, b]) => a !== b);
  const moves = [...from].filter(([c, f]) => w.div(c) !== f).map(([c, f]) => ({ club: w.db.clubNames[c], from: w.name(f), to: w.name(w.div(c)) }));
  if (on && free) {
    const patch = freePatch(place, nation, free, (d) => w.name(w.id(d)), season);
    return { place, nation, on: patch.bytes.length > 0, divisions, moves, id: patch.id, patch, drop: ID + place };
  }
  return { place, nation, on, divisions, moves, id: ID + place, drop: FREE_ID + place, patch: { id: ID + place, note: `${nation}: ${fixed.map(([d, , s]) => `${w.name(w.id(d))} ${s}`).join(", ")} clubs`, bytes: p.bytes } };
}
function check(w, list) {
  if (!list.length) throw new CMError("choose at least one nation");
  const seen = /* @__PURE__ */ new Set();
  for (const a of list) {
    if (seen.has(a.place)) throw new CMError(`${a.place} is there twice`);
    seen.add(a.place);
    if (a.on && a.sizes) {
      const why = freeProblem(a.place, a.sizes), now = w.free.get(a.place);
      if (why) throw new CMError(why);
      if (now && Object.keys({ ...now, ...a.sizes }).every((d) => {
        var _a;
        return (a.sizes[d] ?? ((_a = FREE[d]) == null ? void 0 : _a.clubs)) === now[d];
      })) throw new CMError(`${a.place} has these league sizes already`);
      continue;
    }
    if (a.on && ALL[a.place] && !PLACES[a.place]) throw new CMError(`${a.place} has no sizes of a season`);
    if (w.on.has(a.place) === a.on && a.on) throw new CMError(`${a.place} has these league sizes already`);
  }
}
function previewSizes(dir, list) {
  const w = new Work(dir);
  check(w, list);
  return list.map((a) => deal(w, a));
}
function writeSizes(dir, list) {
  const w = new Work(dir);
  check(w, list);
  const reports = list.map((a) => deal(w, a));
  let backup = "";
  if (reports.some((r) => r.moves.length)) {
    w.db.dirty.add("club.dat");
    backup = w.db.save() ?? "";
  }
  const c = new Work(dir);
  for (const a of list) for (const [d, normal, size] of ALL[a.place].tiers.flat()) {
    const want = wanted(a.place, a.on, a.sizes, d, normal, size), n = c.count.get(c.id(d)) ?? 0;
    if (want !== null && n !== want) throw new CMError(`verification failed (${c.name(c.id(d))} has ${n} clubs instead of ${want}) - restore the backup ${backup}!`);
  }
  return { reports, backup };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SEASON_FIRST,
  SEASON_LAST,
  changedSizes,
  freeProblem,
  freeSizeBytes,
  freeSizesIn,
  isFreeSizePatch,
  isSizePatch,
  previewSizes,
  seasonSizes,
  sizeChoices,
  sizedPlaces,
  sizesNow,
  writeSizes
});
