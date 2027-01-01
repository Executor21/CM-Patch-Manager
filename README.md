# CM Patch Manager

Shows, puts in and takes out patches of the **original** Championship Manager 01/02 `cm0102.exe` (3.9.68), and finds changes in an exe that no known patch explains. Windows (Electron, plain JavaScript).

## What it does
- **Patches**: 93 known patches (CM0102Patcher options, the community `.patch` files, patches read from the champman0102 forum, the patches of Agevak, No CD of CM Start Year, More Staff Rows after a fault found by maxevans60), in groups that open and close: Screens and menus, Game Speed, Match Engine Fixes, Colours and kits, Texts, Economy and board, Game rules, Bug fixes, Database and competitions, Start and system, For Testing, Base code. Each is shown as *In the exe / Not in / Partly in / Blocked*, with what it needs and what it clashes with (found by comparing the bytes of all patches).
- **Put in / Take out**: every old byte is checked first. A patch is not written when other code is where it writes. Needed patches (e.g. Assistant Pick IX needs Space to Continue, bug fixes need Tapani's space maker) are put in too after asking; clashing patches (e.g. the two School patches) are replaced after asking. A patch whose jump would land in empty added code is refused (patch check).
- **Check And Fix**: lists what is wrong or missing in the exe, with ways out and one marked Recommended for each; Do All Recommended does them together, as one change that one Undo takes back (`src/core/solve.js`).
- **Backup and undo**: the first change keeps `cm0102.exe.before-patch-manager.bak`; every change is in `cm0102.exe.patch-manager.json` with its bytes before and after, so the last one can be undone (Edit > Undo).
- **Unknown changes**: compares the exe with the original 3.9.68 (found next to the exe, in a backup, or chosen with File > Choose the original exe) and explains every changed byte by a known patch, a setting of CM0102Patcher / CM Start Year (also the seasons and qualifiers of a start before 2001), the names written by CM Start Year, a change that CM Database Builder or CM Database Tool makes for a database (league sizes of a season or of the user, promotion and relegation, cups, the European and South American cups of the time, points for a win, the 36 seasons of the Time Machine, places in the European cups, nation swaps, competitions switched off or hidden), or the code of a database maker (CM 65-66 ... 84-85). What is left is listed as *unknown changes* by place, with the function it sits in (cm0102 function map), the original and the new code (disassembly), the texts it touches and where it jumps. This is an estimate from the code, not proof. Save it as a `.patch` file.
- **Changes of a database are safe**: a patch is not written, and not taken out, where CM Database Builder or CM Database Tool wrote something.
- **English and Greek**, dark and light theme, a guide under Help > How To Use (F1).
- **Report**: File > Save the report.
- **Add a .patch file**: File > Add a .patch file (lines `0xOFFSET 0xOLD 0xNEW` or `OFFSET: OLD NEW`, file offsets).

## Notes
- Original exe only: the Bosman Edition launcher only starts an untouched `cm0102.exe`.
- The original exe is not shipped with the tool. Without it the Patches tab works (old bytes are stored per patch) but the unknown-changes scan needs it.
- A .patch file that lists one offset several times (the goalkeeper kit file has a table of colours) uses the first line of each offset.

## Build
`npm install`, `npm run catalog -- <original cm0102.exe> <Patch Files folder>` (rebuilds data/catalog.json; forum patches are in tools/forum/, the patches of Agevak in tools/agevak/; pass a folder that does not exist as the Patch Files folder to keep the .patch entries of the catalog as they are), `npm run funcmap` data from tools/build-funcmap.js, `npm run builder -- <cm0102-core folder, built> <CM Database Builder folder>` (rebuilds data/builder-changes.json from the shared library, the seasons of the Time Machine, the cups of the time and the points for a win, and src/core/sizes.js, which reads the numbers of clubs out of an exe; tools/older-seasons.json holds what older versions of the Builder wrote), `npm test` (set `CM0102_EXE`; `CMDB_EXES` = exes made by CM Database Builder, with ; between them), `npm run dist` (x64) / `npm run dist32`.


## Credits
- Function and variable names in the Unknown tab: [CM 01/02 function map](https://github.com/maxevans60/cm0102-function-map) by maxevans60, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `data/funcmap.json.gz` is converted from its `functions.tsv` and `data.tsv` (`npm run funcmap -- <map folder>`).
- Patches and everything else: see NOTICE.md.
