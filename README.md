# CM Patch Manager

Shows, puts in and takes out patches of the **original** Championship Manager 01/02 `cm0102.exe` (3.9.68), and finds changes in an exe that no known patch explains. Windows (Electron, plain JavaScript).

## What it does
- **Patches**: 54 known patches (CM0102Patcher options, the community `.patch` files, patches read from the champman0102 forum). Each is shown as *In the exe / Not in / Partly in / Blocked*, with what it needs and what it clashes with (found by comparing the bytes of all patches).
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
`npm install`, `npm run catalog -- <original cm0102.exe> <Patch Files folder>` (rebuilds data/catalog.json; forum patches are in tools/forum/), `npm run funcmap` data from tools/build-funcmap.js, `npm test` (set `CM0102_EXE`), `npm run dist` (x64) / `npm run dist32`.
