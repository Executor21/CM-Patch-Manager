# Changelog — CM Patch Manager

## 2.7
**The scan knows everything that CM Database Builder 4.7 writes in an exe.**
- **League Sizes:** own numbers of clubs in 17 nations and the sizes of any season from 1965-66 to 2000-01 have their name, with the nation and the numbers: "League sizes of the user: Greece 20, 18".
- **The cups of the time:** the Cup Winners' Cup with the old Champions Cup and UEFA Cup, the South American cups, the names of the competitions by year, and the history of these cups without empty years.
- **Time Machine:** 30 of the 36 seasons have new league sizes in Builder 4.7. Exes of Builder 4.5 and 4.6, and of 4.1 to 4.4, keep their names too.
- **German Cup:** its clubs of the lower divisions have a name with every number of clubs in the two German divisions.
- A patch is not written over these changes, and not taken out where they are.
- No patch was added, changed or taken out. Built on cm0102-core 3.9.

## 2.6
- **Time Machine, every season from 1965-66 to 2000-01** (CM Database Builder up to 4.6): all 36 seasons have their name in the scan, with their leagues, points for a win, World Cups and European Championships. 2.5 knew four of them and showed the changes of the others as unknown. Exes of older versions of the Builder keep their names. Checked with 72 exes made by the Builder: no unknown byte is left.
- **Points For A Win:** two or three points have a name for each of the 69 leagues, in a group of their own. This works also when the points of a league were changed after a season of the Time Machine.
- **CM Start Year 3.1:** the first World Cup of a game that starts in 2005, 2009, 2013, 2017, 2021 or 2025 is part of "Start year"; it was an unknown change.
- **Fix:** in the exe of a database maker (CM 65-66 to 84-85) the two points for a win and the swapped nations are counted as the maker's code, not as changes of CM Database Builder.
- No patch was added, changed or taken out. Built on cm0102-core 3.7.

## 2.5
- **New page, Check And Fix:** everything that is wrong or missing in the exe in one list, each with its ways out in plain words and one marked Recommended. "Do All Recommended" does them all, and one Undo takes all of it back. It finds: patches that are in only partly, patches that lack another patch they need, two patches that clash, jumps into code that is not there, an old start year with a missing fix, and patches that a normal exe has.
- **CM 65-66 v3 and CM 77-78 v3:** the scan knows the exes that come with the new versions of these two databases. Before, 98,717 and 34,028 bytes of them were unknown changes; now none is left. The older versions are still known.
- **Fix:** in the exes of database makers up to 9,169 bytes of the added part were reported as unknown, although they belong to the maker's changes.
- The recommendations leave the exe of a database maker as its maker made it.
- No patch was added, changed or taken out. Built on cm0102-core 3.2.

## 2.4
- **Time Machine 1970-71, 1977-78, 1980-81 and 1984-85** (CM Database Builder 3.7 to 4.1): all its changes have a name in the scan, also the league sizes of the season, the leagues of the time (Czechoslovakia, East Germany, Hungary, Spain, France, Holland, Belgium, Portugal, Scotland) and the French rules of 2001 that are left out. Each season shows under its own name. Before, 5,320 to 10,556 bytes of such an exe were unknown changes. Checked with four exes made by the Builder: no unknown byte is left.
- **CM Start Year 2.9:** the first season that the game reads and the first World Cup qualifiers, for a start before 2001, are part of "Start year"; they were an unknown change.
- **New note in Patch Check:** an exe with a start year before 2001 that still leaves out every season before 1980 (no league match is played) or still has the first qualifiers of 2004. It says how to put it right with CM Start Year.
- No patch was added, changed or taken out. Built on cm0102-core 2.8.

## 2.3
- **Greek.** The whole window, the menu, the questions and what every patch does. English stays the default: choose EN or ΕΛ at the top right, or View. The names of the patches, the report and the texts of the function map stay in English.
- **Easier to use:** a guide (How To Use, F1), a line on every page that says what it is for, what a patch does right under its name, dark and light theme at the top right. When a patch is blocked, a click on it says what is in its place.
- **CM Database Builder 3.1 to 3.3:** its new changes have a name in the scan: promotion and relegation (20 nations), cups (51 cups, with what was changed: number of clubs, rounds, prize money, draw), Germany in League Sizes, the German Cup, and the Time Machine (two points for a win, World Cups and European Championships). They were unknown changes. Checked with five exes made by the Builder: no unknown byte is left. The list shows one line for each kind, and a click opens it.
- **New protection:** a patch is not put in, and not taken out, where CM Database Builder or CM Database Tool wrote something for a database. The message names the change and the tool.
- **Fix:** a patch of which the exe has a few bytes only by chance shows as Blocked, not as Partly In, and it no longer takes the name of a change that another tool made.
- **Fix:** the bar of explained and unknown bytes shows the right part, and the spaces around the boxes are back.
- No patch was added, changed or taken out. Built on cm0102-core 2.7.

## 2.2
- **New patch, More Staff Rows** (group Database And Competitions): big databases can start with every league selected. The original adds 23,000 empty staff rows at the start of a new game and stops with "Database.cpp 1844" when they run out; the patch raises them to 46,000. Seven databases of 2007 to 2013 stopped without it and started with it. Tested by running the code of the original game outside Windows, not on Windows yet. Fault found by maxevans60 (CM 01/02 Bosman Edition).

## 2.1
- **Start years before 2001:** the two numbers that CM Start Year 2.8 writes for the transfer lists (the fixed date of 1997) are named in the scan; they were an unknown change. An exe with an old start year that still has 1997 there gets a note in Patch Check, because such a game can stop with "transfer_manager..cpp 10691". CM Start Year puts it right.
- **CM Database Builder and CM Database Tool:** the changes that these two make for a database have a name in the scan and in the report: league sizes of 1980-81, places in the European cups, nation swaps, competitions switched off, leagues hidden on the start screen. They were unknown changes. This tool does not write them.
- The table of Unknown Changes stays as wide as its frame.
- LICENSE file (MIT, as before). No patch was added, changed or taken out.
- Built on cm0102-core 2.3.

## 2.0
- **Fix, Names In The Exe:** a new name for the award "French Second Division Team of the Week" also changed 4 bytes of the game's code (file address 0xc61dd, the seeding of the South American cups). That address and 15 others that only looked like a name are out of the list.
- **Unknown Changes:** every changed place is in the list, with a scroll bar (it stopped at 400). Save The Selected Place As A .patch File now saves all of them too, not only the first 400.
- Built on cm0102-core 1.6.

## 1.9
- **Fix:** your own patch files, read before an exe was open, are compared with the original exe once it is known (before, some showed as Blocked).
- **Fix:** the text report lists the patches of every source, not only those of CM0102Patcher and your own files.
- Built on cm0102-core 1.4.

## 1.8
- No change for users: the patch check (`check.js`) now comes from the shared library cm0102-core 1.3 (it was a copy of the one in CM Start Year, guarded by `data/shared.json`, which is gone). Checked on the original 3.9.68 exe: all 668 results (every patch alone, all patches together, start years, options) have the same SHA-256 as 1.7.

## 1.0.0
- First version: patch catalog (CM0102Patcher options, community .patch files), put in / take out with old-byte check, backup and undo, scan for unknown changes (function map and disassembly), report. Original 3.9.68 exe only.

## 1.1.0
- 17 more forum patches (melanzalko: Game Settings colours, menu banner colour and font colour, dynamic goalkeeper kits v2, three text renames; Known bugs by Rudi Assauer: 6 code fixes; referee name fix). The goalkeeper kit v1 and the banner/Game Settings header patches exclude each other (found from the bytes).
- Patches in groups with a Group filter; the search also looks in the description.
- Same patch check as CM Start Year, with the same year information (Load All Competitions warns for an exe of a season before 2001); `data/shared.json` lists the files that are identical in both tools, and a test fails when they differ.
- The five wrong offsets in the forum post of the banner font colour are corrected (the post's offsets are a few bytes before the instruction); the patch says so in its note.

## 1.1.1
- TAPANISPACEPATCH (Nick+Co's annotated port of Tapani's changes, 1,176 bytes, from the forum General Patch Queries page 10): rewrites set_key_ids and its helpers in a shorter form, shortens the Russian Premier exchange function, 4 call changes and one table byte. All old bytes match the original 3.9.68. Nick says it is not fully tested; so is this entry. Its three small parts are also listed alone: Northern Ireland 1st Division 2 relegation places, Japan 2nd Division 2 relegation places, Scotland 3rd Division changes (1 relegation place). Group: Database and competitions.

## 1.2.0
- Four patches made from the Rust CM0102 v2.0 bug list (the list gives the place and the cause of each bug; the bytes were worked out from the original code, not tested in game): Penalty Shootout Taker Fix (signed kick counter, 0x6BE931), Injury Pace Loss Fix (acceleration instead of pace, 0x62BBF3 and 0x62BC0A), Ban Appeal Days Cut Fix (0x5570BC), Club History Competition Order Fix (comparison always returned 1, 0x444516). Group: Bug fixes. The other bugs of the list need more code or are not worth a patch; the list is in the project files (CM Patch Manager/rust-v2).
- Every patch name now starts each word with a capital letter, and every patch has a description of what it does for the player (`tools/catalog-texts.js`). Descriptions marked "Description from the patch name" were written from the name and the code area, not from a readme.

## 1.3
- **Windows 7 / 8 / 8.1 builds** (Electron 22, the last version that runs there): `... Win7 x64.exe` and `... Win7 x32.exe` next to the normal ones. Same program and version; build them with `npm run dist:win7`.
- **One look for all the tools.** The same About window everywhere (name, version, short description, free and open source note with a link to the repository, and `© 2026 Executor21` last). Every label, button and heading starts each word with a capital letter, menus included.
- Rounded version number (1.3).

## 1.4
- **Nine patches by Agevak** (github.com/agevak/CM0102; his benchmarks of the match engine), with credit in About and NOTICE and "Agevak" in the From filter:
  - Match Engine Fixes: Positioning Marking Remove Mega Boost (removes the extra boost that made Positioning and Marking overflow in matches), Marking Cap 75 Repatch (puts the old 75 cap back on Marking instead of Off The Ball; needs Tapani's Bug Fixes). His Attribute Overflow Clamp is left out on purpose: forum users reported crashes on Continue and it is not certain.
  - Screens And Menus: In Match Attributes (shows the real in-match values, also above 20; needs Coloured Attributes and Show Hidden Attributes, found from the bytes).
  - Game Speed: No Pause (no pause between matches).
  - Game Rules: No Manager Sacking.
  - For Testing (new group, for benchmarking with his Benchmarker): No Subs, No Attribute Changes, Benchmark Mode Minimal, Benchmark Mode Full.
  - Relations come from the bytes: Marking Cap 75 Repatch needs Tapani's Bug Fixes; the Benchmark Modes clash with Make Your Potential 200.
- New groups **Game Speed** (No Pause, Idle Sensitivity moved here), **Match Engine Fixes** and **For Testing**.
- Fix: a `.patch` file that starts with a byte order mark (Notepad's UTF-8) lost its first line; it is kept now (No Manager Sacking has one).
- **No CD** from CM Start Year is a patch here too (source "CM Start Year"). The 20 CM0102Patcher options and the 7 community patches that CM Start Year offers were already in the list. Game speed and screen resolution stay in CM Start Year only.
- 90 patches. Every label, filter, group and source name starts each word with a capital letter. Not tested in game by us.

## 1.5
- **Two exe-header patches** (group Start And System, source Exe Header Change), found while checking which game limits can be lifted without any game code:
  - Large Address Aware (4 GB Memory): switches on the "can use up to 4 GB" flag in the exe header (the original has it off), so the game is no longer held to 2 GB of memory on a 64-bit Windows. One byte (0x10E, 0F to 2F).
  - Stack Increase (20 MB): raises the stack the game may use from 1 MB to 20 MB (header field at 0x158). The same change as the community patch of that name.
  - Both only change a number in the header, not a single instruction; not tested in game (checked against the original 3.9.68 exe). Catalog 92.

## 1.6
- No change for users: the patcher, guard and start-year code now come from the shared library cm0102-core 1.0 (`src/cm0102-core`, copied by its vendor script) instead of an own copy that CM Start Year had too. Checked on the original 3.9.68 exe: every patch alone, all patches together, and every patcher option, speed, currency, resolution and start year give exactly the same bytes as 1.5.

## 1.7
- Test fix: the hash of check.js in data/shared.json was out of date since 1.6 (the file is identical to CM Start Year 2.4); now correct.
- Function map updated to the current CM 01/02 function map by maxevans60 (github.com/maxevans60/cm0102-function-map, CC BY 4.0), with the credit the licence asks for in About, README and NOTICE. The map names the same 6,863 functions and 4,428 variables as before (5,702 functions and 3,808 variables with high confidence), so the unknown-change scan explains the same places as in 1.6; the converted data file is byte-identical.
