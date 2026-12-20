# Changelog — CM Patch Manager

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
