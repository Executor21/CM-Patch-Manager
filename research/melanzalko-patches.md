# melanzalko's Miscellaneous CM0102 Patches & Fixes (champman0102 t=10877)

Source: https://champman0102.co.uk/viewtopic.php?t=10877 (Workshop; start=0,20,40,60,80). Read 2026-12-19.
Author: melanzalko (Aug-Nov 2026). Target: cm0102.exe 3.9.68 (davdav/Nick patched; he says it also works on CLZ Leagues Patch 25-26 v5.4).
Format of lines below: `fileOffset old new` (hex). File offset, not VA (VA = offset + 0x400000, e.g. 0x18F8B6 -> 0058F8B6). Applied with Nick's CM0102Patcher 2.31 -> Tools -> Apply Patch (.patch text file). Code-cave patches (0x57FFxx / 0x6DDxxx) need the "Nick" code cave section: on a clean exe click Apply once in Nick's Patcher first.
Original posts have more screenshots/options. Long cave patches are NOT copied here in full (see "Not copied in full").

## A. Economy / game logic
1. Training Level Fix (facility description thresholds; all clubs keep their level)
   0x61532 90 1D | 0x61533 01 01 | 0x61552 58 B3 | 0x61553 02 01 | 0x61572 20 49 | 0x61573 03 02 | 0x61592 E8 B6 | 0x61593 03 03
   (285 / 435 / 585 / 950)
2. Financial Board Status Fix (Secure ~70M, Rich ~150M at rep 17/20)
   0x1986EE 70 98 | 0x1986EF 17 93 | 0x198716 04 38 | 0x198717 29 95
3. Percentage of next sale max 50% (+ button above 25%; davdav's final byte)
   0x4EDB67 19 32
4. Smooth Dividend (=taxation) threshold (01..08, default 04; original 03; 01 lowest)
   0x19DB0C 74 EB   (bypass random chairman decisions)
   0x19DCBB C1 6B | 0x19DCBC E0 C0 | 0x19DCBD 03 04
   Note: 0x19DCC1 7C 90, 0x19DCC2 67 90, 0x19DCC7 76 90, 0x19DCC8 61 90 would make EVERY club pay; he does NOT use them. Earlier 0x59714D/0x597A92 dividend patch was withdrawn (didn't work).
5. Clean Sheet Bonus for all outfield players (fixed 16.10.2026)
   0x467ABE 8A B8 | 0x467ABF 4C 01 | 0x467AC0 24 00 | 0x467AC1 08 00 | 0x467AC2 33 00 | 0x467AC3 C0 C3 | 0x467AC4..0x467ACA 80 F9 02 0F 95 C0 C3 -> 90 x7
6. Global Continent Unlock for Tours (rep > ~2000; byte 03 = rep > ~4000)
   0x71EF1 04 02
7. Pitch condition on Next Match screen (13-day forecast)
   0x5E8C3..C8: 0F 85 1C 01 00 00 -> EB 09 90 90 90 90
   0x5E8CE..D3: 0F 85 11 01 00 00 -> EB 04 90 90 90 90
   0x5E920 06 02

## B. Menu / UI removals
8. Remove PRINT buttons (fixed 16.10.2026)
   Club screen: 0x56415 0F E9 | 0x56416 85 91 | 0x56417 90 02 | 0x56418 02 00 | 0x56419 00 00 | 0x5641A 00 90
   Competitions: 0x90219 75 EB | 0x9021A 0B 05 | 0x90220 0F E9 | 0x90221 84 CC | 0x90222 CB 04 | 0x90223 04 00 | 0x90225 00 90
9. Remove "Control All Teams" (nations) from Manager menu
   0x35E8E5 68 EB | 0x35E8E6 90 62 | 0x35E8E7 A6 90 | 0x35E8E8 A5 90 | 0x35E8E9 00 90
10. Remove "Control Reserve Team" (clubs)
   0x35EBD4 68 E9 | 0x35EBD5 38 DF | 0x35EBD6 A6 00 | 0x35EBD7 A5 00 | 0x35EBD9 68 90 | 0x35EBDA 64 90 | 0x35EBDB 1F 90 | 0x35EBDC DE 90 | 0x35EBDD 00 90
11. Menu Buttons Remove Borders (main menu, submenus, Enter Name)
   byte 22 -> 02 at: 0x1ED5D0, 0x1ED5F1, 0x18FBFD, 0x18FC51, 0x42101F, 0x421114, 0x42120F, 0x421313

## C. Text renames (new text overwrites old, NUL padded)
12. Dividends -> Taxation: 0x58F9B0 "  Taxation " (finance column); 0x5C9720 "Annual taxation payment"; 0x5C96B8 board message re-worded to "taxation" (full byte list in post, 2026-08-17 3:05pm).
13. Season Tickets -> Sponsorship: 0x58FA94 (16 bytes) "  Sponsorship" + 3x00. (Here2Win79 disagreed; optional.)
14. Club info "Stats" -> "Facts": 0x58EE70 " Facts"; match screen keeps "Stats": 0x18FF74 " Stats"+00 (was 90 NOPs); pointer 0x56F85 70 EE 98 -> 74 FF 58.
15. "Set Staff Transfer Status" -> "Set Transfer Status": 0x6A0DEC "Set Transfer Status"+NULs.
16. "Non-Playing Staff" -> "Team Staff": 0x58FF14 "Team Staff"+NULs (to 0x58FF24).
17. Tour -> Camp (7 sections): 0x58F8D0 "Camp"; 0x590D54 "Camp"; 0x58F834..0x58F84C new calendar format string "  {} <%s - nation> {} Camp" (bytes in post); 0x590DC4 "Arrange Training Camp"; 0x5908C3 "Camp"; 0x5908D3 "camp"; 0x59091B "camp".
18. Board / FA request screens (post 2026-09-16 12:10am): rewords "Select a request to make to the board:" (0x58A1A8) and "...to the Football Association:" (0x5C740C); "Meet with the Board" string moved to cave 0x5E8200 (push at 0x254FA -> 0x5E8200 VA 009E8200... see post); "Expand the Stadium" -> "Expand the stadium" 0x60FD7B 53 73; "Invest in youth investment" -> "Invest in training ground" 0x60FD54..6E and news header 0x60FEA6..B5.

## D. Colours (all on Nick patched exe)
19. Fixtures screen H/A/N letter colours (2 byte RGB565 values): HOME 0x83F55 66 66|0x83F56 8B B9|0x83F57 0D 3B|0x83F58 E8 E7|0x83F59 BD 90|0x83F5A AE 90|0x83F5B 00 90; AWAY 0x83F7F.. (B9->BA, 0x83F81 = 75, 0x83F82 = AD); NEUTRAL 0x83FA0..: 66,B8,79(0x83FA2),CE(0x83FA3),90,90. Defaults light/dark/medium grey; 2nd variant gives blue-ish colours.
20. Menu Banners Color Changer: ONE colour at cave 0x57FF00/01 (default 0C 38 = purple #3C0060), RGB565 little-endian "XX YY" (cheat sheet in post), helper routine 0x57FF10-21, and ~35 redirect sites (0x41BB1D, 0x41D0D6, 0x41E935 ... 0x4395A0, 0x18F8B6 CALL) that change A8 31 AE -> 00 FF 97. Optional 0x423B17 for Game Settings header.
21. Menu Banners Font Colour (companion): colour at 0x57FFCE/CF (default 04 21), helper 0x57FFBB-C4, redirects (0x41BB16, 0x18F85C CALL, ... ) 84 31 AE -> CE FF 97.
22. Game Settings screen pack (2026-11-27 11:18pm): window bg RGB bytes 0x423AB9/0x423AB5/0x423AB0 (default 28 28 28), header 0x423B16.. , arrow buttons colour 0x57FF02/03, pitch + lines colour 0x57FF04-09 + cave routines 0x57FF30-8D + hooks 0x423CEB/0x423CF0/0x4AC675, options font colour 0x57FF0A/0B (default A3 FC) with ~33 redirects 0x424487... (C4 6E DD -> 0A FF 97).
23. Goalkeeper kit colours v1 "Classic" (two colours, RGB bytes): kit1 0x499F00/0x499EFB/0x499EF7, kit2 0x6DD263/0x6DD25E/0x6DD259, cave 0x6DD254-0x6DD275, redirect 0x49E4AD 66 A1 EC BD AE 00 -> E9 A2 9D 54 00 90. 14 presets in post.
24. Dynamic Goalkeeper Kit Colours v2 (2 palettes x 10 RGB565 colours: palette1 0x6DD500-13, palette2 0x6DD514-27; logic hook at 0x49E440 -> JMP cave 0x6DD29E.., code 0x6DD280-0x6DD38F and 0x6DD400-0x6DD4FF; also 0x499EF7 00 FF, 0x499EFB 90 00, 0x499F00 00 80). INCOMPATIBLE with v1 (both patch 0x499Exx / 0x49E4xx).

## E. Other (not patches)
- Sharp Fonts + Sorted Attributes (Technical/Mental/Physical, English US language): mediafire zip (language.ldb 131 KB + fonts WolfSans/Quicksand/NewsGothic in Data/Fonts) + Euro-symbol patch inside the zip. English (US) selects the sorted view.
- Backgrounds pack 800x600 (Green Pitch, Stadium ver1/2) + Tapani Color Adjuster settings (mediafire).
- Requests he declined/unknown: CA/PA on player screen, stadium bg from pics.cfg.

## Compatibility notes
- Banner colour (20) + Game Settings pack (22) share cave 0x57FF00-0x57FF0B / 0x57FF30; they were designed together. Font colour (21) uses 0x57FFBB-CF.
- GK v1 vs v2 conflict. All are meant for a clean/Nick-patched 3.9.68 exe; always check the "old" bytes before applying.
- Not copied in full: items 12,17,18 per-byte string lists; 20-24 redirect lists; the 33 option-font redirects in 22 (tail unseen).

---
# Other champman0102 topics read 2026-12-19 (for tools; the raw pages are kept apart from the source)

## t=11157 "Known bugs" (Rudi Assauer, Nov 2026, 78 posts/4 pages; only page 1 read) - code reading of clean 3.9.68, file offset = address - 0x400000
Candidate byte patches posted (author: not tested in game):
- Leinster Senior Cup 13th club overrun: 0x236B8C 83 FF 4E -> 83 FF 48
- "Wants first team football" story never fires ((day%7)+id==0): 0x1D2485 (18 bytes) 0F BF 05 90 2C AE 00 99 B9 07 00 00 00 F7 F9 03 55 00 -> 0F BF 05 90 2C AE 00 03 45 00 99 6A 07 59 F7 F9 85 D2
- FA request allowance order (always 3 above rep 3250): 0x2A9F3A 66 3D B2 0C -> 66 3D 46 1E | 0x2A9F40 B1 03 -> B1 07 | 0x2A9F56 66 3D 46 1E -> 66 3D B2 0C | 0x2A9F5C B1 07 -> B1 03
Bugs described (no byte patch seen on page 1): K17 "lashes out" never (0x6F09F0/0x7C1E30), K19 scout seen (0x587220), K18 ecstatic after win (0x6B5F00), K2 World Player vote skew (0x417C50), K20 contract offer other job (0x4CF720), K4 floodlight call-off (0x923630), K5 abandoned reason (0x924160), K6 temperature 1 degree (0x9232C0), K50 appeal never works in Greece/Australia (intended), "match_eng.cpp 652/612 error when reserve side < 11 players" (0x6B8866.. home; relevant to CM Start Year crash with empty U21), new game with only some leagues crashes (club pair table, routine 0x540A50, file 0x140A50), League Table click during friendly crashes, free-space check bugs for saves (0 MB / 150 MB / always 25 MB), "{s}"/"{}" after club names in some languages. Dermotron: GKs without all attributes filled in the Editor load with a debuff.
## t=1540 "[RESOURCES] Offsets" (793 posts / 32 pages; page 1 read)
- John Locke's list of TV/prize money offsets (file offsets, add 0x400000 for Olly), e.g. England.Premier.Prize 0x174B1D, .TV 0x174B40; Champions League prizes 0x184539.. ; full list in the post (not saved in raw dump, re-read page 1).
- Footballer: moving a competition between nations needs 9CF value @0x835F4C, PUSH @0x835F22, CALL @0x835F69. League selection screen 9CF at 0x668373.
- Saturn "Swapping leagues" tutorial text (replace 9CF*** refs with competition ID from club_comp.dat; Northern Ireland->Switzerland example).
- Offside Trap: English transfer window to end of Aug: code cave 0x566F00-0x566F43 (bytes in post), Board never cancels deals: 0x4CDC56 01 00; Euro/WC history dates 0x566F1C.
## t=2801 9CF*** thread (competition/nation global ids, e.g. [9CF5BC] ENGLISH_PREMIER_DIVISION = DS:[9CF5BC] holds the club_comp.dat ID), t=2802 Offset Index (Xeno: globals like [AE2350]=number of nations, [AE236C]=number of players, [AE23A4..]=first-record pointers). Both fully dumped (page 1; t=2802 has page 2).
## t=3613 General Patch Queries (724 posts / 29 pages): page 1 = beginner Q&A only (use Nick's patcher; Uncap20s in Misc Patches; Saturn leagues need DB changes). Nothing for our tools yet.

## Known bugs t=11157, pages start=20/40/60 (read 2026-12-19; Rudi Assauer, AI-assisted code reading, clean 3.9.68, Oct 2026 data). Byte patches given (UNTESTED; file offsets):
- Assistant comment on fine repeats daily: 0x1A5918  8B 4C 24 10 -> 8B CE 90 90
- "Install seats" enlarges stadium instead of converting terraces: 0x19D7FD  89 53 3C -> 90 90 90
- Background players processed only 3 days/yr (precedence (day%7)+id): 0x1CE483  8B C7 B9 07 00 00 00 99 F7 F9 0F BF 05 90 2C AE 00 03 D0 -> 0F BF 05 90 2C AE 00 03 C7 B9 07 00 00 00 99 F7 F9 85 D2
- Assistant negative training reports never appear: 0x1CF23C  0F BF 05 90 2C AE 00 99 B9 0E 00 00 00 F7 F9 03 55 00 -> 0F BF 05 90 2C AE 00 03 45 00 99 6A 0E 59 F7 F9 85 D2
- "Upset manager signed a rival" fades too slowly: 0x1CF890  same pattern with 0A: 0F BF 05 90 2C AE 00 99 B9 0A 00 00 00 F7 F9 03 55 00 -> 0F BF 05 90 2C AE 00 03 45 00 99 6A 0A 59 F7 F9 85 D2
- "Feels he deserves more pay" almost never arises: 0x1CFBE8  8B 45 00 B9 07 00 00 00 99 F7 F9 0F BF 05 90 2C AE 00 03 D0 -> 0F BF 05 90 2C AE 00 03 45 00 B9 07 00 00 00 99 F7 F9 85 D2
Bug titles without byte patch (addresses in raw dumps champman-raw/t11157-*): Local council blocks planning (money is real cause, 0x59CFA0); player rejecting extension never "willing to negotiate"; rejected transfer contract news from uninitialised values; transfer request never fades; cup-draw/fixture shuffles biased; away section sized with visitor attendance; gate receipts per-spectator extra always 1.75; floodlight failure never postpones; end-of-season attendance factor branches; stadium places wrap (16-bit) for large balance; replacement referee inherits rating; typo "FA react to ref complaint"; press criticism: quoted-in-media branch never fires and first criticism counts as repeat (0x7430E8); African favourite winning qualifying group judged "less than satisfied"; "satisfied" FA sets FA confidence to exactly 3500; temperature class 0 always 1 degree; Norwegian transfer window closed only 1 day/yr; daily contract processing can freeze game for minutes; fast typing loses characters; contract dispute half finished with second contract; occasional "Langlib.cpp 479" error at start-up; MLS: only the 4 Eastern clubs get the board new-season pass (0x908F9A, needs a code cave; davdav confirmed the fix works); weekly board check lifts confidence to exactly 4275 where sacking check still runs (0x6999AB/0x69AC0D); Australian League championship group never happens from season 2 (Nick's patcher already fixes); can't warn players for sendings off in CL matches (KJ838383 post p=174411).

## Update 2026-12-20 - completed tails
- Game Settings pack, options font colour (item 22): redirect sites (each is 3 bytes C4 6E DD -> 0A FF 97) are, in file offsets, three bytes at: WAGES 424487, 4244F6, 424565; SCREEN MODE 42460B, 424674; BACKGROUND CHANGES 424717, 424785; SOUND 424828, 42489A; DATABASE 424952, 42497A, 4249E0, 424A08, 424A69, 424A91; MATCHES STORED 424B28, 424B54, 424BB5, 424BE1, 424C42, 424C6E; SAVE COMPRESSED 425321, 425392; SAVE SAFELY 425455, 4254F0; FLASHING TEXT 4255DA, 425651; BACKGROUND MATCHES 4256FA, 42576E, 4257E2; PRINT TO 425886, 4258F5, 42596D (33 sites). Colour bytes at 0x57FF0A/0B (default A3 FC). (Raw: champman-raw/t10877-melanzalko-desc-p1.txt)
- Other cut tails (Offsets p24, p31/32 newest posts) are in champman-raw/offsets-tails.md. New useful: referee name fix 0x39D099 C3->13, 0x39D09A CB->D1; editor squad-number limit; national squad call-up guide.
