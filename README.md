# CM Patch Manager

Shows, puts in and takes out patches of the **original** Championship Manager 01/02 `cm0102.exe` (3.9.68), and finds changes in an exe that no known patch explains. Windows (Electron, plain JavaScript).

## What it does
- **Patches**: 92 known patches (CM0102Patcher options, the community `.patch` files, patches read from the champman0102 forum, the patches of Agevak, No CD of CM Start Year), in groups that open and close: Screens and menus, Game Speed, Match Engine Fixes, Colours and kits, Texts, Economy and board, Game rules, Bug fixes, Database and competitions, Start and system, For Testing, Base code. Each is shown as *In the exe / Not in / Partly in / Blocked*, with what it needs and what it clashes with (found by comparing the bytes of all patches).
- **Put in / Take out**: every old byte is checked first. A patch is not written when other code is where it writes. Needed patches (e.g. Assistant Pick IX needs Space to Continue, bug fixes need Tapani's space maker) are put in too after asking; clashing patches (e.g. the two School patches) are replaced after asking. A patch whose jump would land in empty added code is refused (patch check).
- **Backup and undo**: the first change keeps `cm0102.exe.before-patch-manager.bak`; every change is in `cm0102.exe.patch-manager.json` with its bytes before and after, so the last one can be undone (Edit > Undo).
- **Unknown changes**: compares the exe with the original 3.9.68 (found next to the exe, in a backup, or chosen with File > Choose the original exe) and explains every changed byte by a known patch, a setting of CM0102Patcher / CM Start Year, the names written by CM Start Year, or the code of a database maker (CM 65-66 ... 84-85). What is left is listed as *unknown changes* by place, with the function it sits in (cm0102 function map), the original and the new code (disassembly), the texts it touches and where it jumps. This is an estimate from the code, not proof. Save it as a `.patch` file.
- **Report**: File > Save the report.
- **Add a .patch file**: File > Add a .patch file (lines `0xOFFSET 0xOLD 0xNEW` or `OFFSET: OLD NEW`, file offsets).

## Notes
- Original exe only: the Bosman Edition launcher only starts an untouched `cm0102.exe`.
- The original exe is not shipped with the tool. Without it the Patches tab works (old bytes are stored per patch) but the unknown-changes scan needs it.
- A .patch file that lists one offset several times (the goalkeeper kit file has a table of colours) uses the first line of each offset.

## Build
`npm install`, `npm run catalog -- <original cm0102.exe> <Patch Files folder>` (rebuilds data/catalog.json; forum patches are in tools/forum/, the patches of Agevak in tools/agevak/; pass a folder that does not exist as the Patch Files folder to keep the .patch entries of the catalog as they are), `npm run funcmap` data from tools/build-funcmap.js, `npm test` (set `CM0102_EXE`), `npm run dist` (x64) / `npm run dist32`.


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

## Credits
- Function and variable names in the Unknown tab: [CM 01/02 function map](https://github.com/maxevans60/cm0102-function-map) by maxevans60, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `data/funcmap.json.gz` is converted from its `functions.tsv` and `data.tsv` (`npm run funcmap -- <map folder>`).
- Patches and everything else: see NOTICE.md.
