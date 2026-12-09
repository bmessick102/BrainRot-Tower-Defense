# iBTD Fixes and Features 8

**Italian Brainrot Tower Defense** · Fixes and Features List 8 of 8

Compiled by Brady Messick (creator: concept, design and every item on this list) from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.17.0 (December 9, 2026) |
| **Items** | 18 |
| **Status** | 12 completed, 4 completed with changes, 2 cancelled |

**Continues List 7.** Every item shipped together as one minor release, v0.17.0: the late game and new bosses. Claude
Code built the bosses and led the release; Codex built the late game (the Final Siege, Endless, Overdrive and the online
records). The designs (with every number and the reasons) are in docs/design/v0.17.0-design-bosses.md and
docs/design/v0.17.0-design-lategame.md; the balance numbers, old and new, are in docs/BALANCE_LOG.md.

**Types.** *Feature*: something players could not do or meet before. *Change*: an existing part of the game that works differently. *Balance*: numbers only. *Bug Fix*: something broken that now works as intended. *Task*: project work that is not a game change. **Cancelled** means the item was built and then cut by Brady before release.

## Summary

| # | Item | Type | Status | Version | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | The Final Siege at wave 150 | Feature | Completed with changes | 0.17.0 | Dec 9, 2026 |
| 2 | Endless mode with checkpoints | Feature | Completed | 0.17.0 | Dec 9, 2026 |
| 3 | Overdrive levels | Feature | Completed | 0.17.0 | Dec 9, 2026 |
| 4 | New boss: Brainrot Blimp | Feature | Completed | 0.17.0 | Dec 9, 2026 |
| 5 | New boss: Crocadillo Catapult | Feature | Completed with changes | 0.17.0 | Dec 9, 2026 |
| 6 | New boss: Skibidi Drill | Feature | Cancelled | 0.17.0 | Dec 9, 2026 |
| 7 | New boss: Tung Tung Tronco | Feature | Cancelled | 0.17.0 | Dec 9, 2026 |
| 8 | Online: Siege trophy and Overdrive Power | Feature | Completed | 0.17.0 | Dec 9, 2026 |
| 9 | Boss schedule | Change | Completed with changes | 0.17.0 | Dec 9, 2026 |
| 10 | Faster waves from one to three entrances | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 11 | Bosses face the side they come from | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 12 | Da Baby Car's defeated picture | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 13 | Bosses tab in How to Play | Change | Completed with changes | 0.17.0 | Dec 9, 2026 |
| 14 | Waves that never ended | Bug Fix | Completed | 0.17.0 | Dec 9, 2026 |
| 15 | Late-game simulation and Siege tuning | Task | Completed | 0.17.0 | Dec 9, 2026 |
| 16 | Icon prompts and stand-ins | Task | Completed | 0.17.0 | Dec 9, 2026 |
| 17 | Art and sound installation | Task | Completed | 0.17.0 | Dec 9, 2026 |
| 18 | Balance log, version and release notes | Task | Completed | 0.17.0 | Dec 9, 2026 |

## Items

### 1. The Final Siege at wave 150
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** A scripted finale at about wave 150 that a fully maxed village can just about beat with good play: two of
every boss with the toughest troops, its own banner, a warning the wave before, a "Village Saved!" screen with a trophy,
and Endless after it. Nothing changes before it.

**Outcome.** Wave 150 is the Final Siege: two Da Baby Cars, two Brainrot Blimps and two Crocadillo Catapults on top of
an escort with three times the normal troop Space, sent at the normal pace. The banner and top bar read "The Final
Siege", a tip warns the wave before, and saving the Village Hall opens the "Village Saved!" window with the trophy and
starts Endless. A village already past wave 150 fights its Siege on its next wave. On the simulated maxed village,
active play cleared it from 1, 4 and 8 entrances (losing 4, 4 and 6 buildings, the Village Hall never damaged); left
alone, the village survived 1 and 4 entrances and fell on 8. **Changes:** six bosses instead of ten, since two bosses
were cut (items 6 and 7).

### 2. Endless mode with checkpoints
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** After the Siege, enemy health grows 3% a wave, compounding. Every 10 waves cleared is a checkpoint: a loss
ends the run and the next one starts after the last checkpoint. Replayed waves pay 25%; the furthest wave stays the
score.

**Outcome.** Past wave 150 enemy health is wave 150's multiplied by 1.03 for every wave since (x8.70 at wave 151, x17.69
at 175, x37.04 at 200, where the old ramp gave x8.50, x9.70 and x10.95). The Siege clear is the first checkpoint, then
every 10 clears. A loss puts the village back as it was at the checkpoint (buildings, upgrades and balances), and the
defeat screen says where the run restarts: with checkpoint 180, losing wave 187 restarts at 181. Waves already cleared
pay 25% of their Bitcoin and Shakes, new waves pay in full, and the best wave stays on the leaderboard. In the
simulation the maxed village cleared waves 151, 160 and 175 without losing a building.

### 3. Overdrive levels
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Once the Siege is beaten, one village-wide level per defense type and per hero, with a bonus to damage and
health of 50% x (1 - 0.97^level), paid in Bitcoin and Shakes at about 50,000 + 1,500 rising 10% a level, then flat just
under the Village Hall 20 storage caps. Shown in the Info panel, upgrade window and hero panel with a confirm window.

**Outcome.** Built as asked: 12 defense types (merged copies included) and the 3 heroes at Level 20. The bonus is +1.5%
at Level 1, +13.13% at 10 and +47.62% at 100, never reaching +50%. Prices start at 50,000 Bitcoin and 1,500 Shakes, rise
10% a level and stop at 900,000 and 25,000 (from Levels 32 and 31), which fit the 1,095,500 Bitcoin and 27,550 Shakes an
unresearched Village Hall 20 village can hold (a test checks this). The panels show the current and next bonus, both
prices and the resulting stats, with the usual confirm window, between waves only.

### 4. New boss: Brainrot Blimp
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** An air version of Da Baby Car from wave 60 that flies straight to the Village Hall, bombs it, warns with a
route line and, shot down, crashes and drops an army where it falls.

**Outcome.** The Brainrot Blimp leads Boss Wave 60: 7,000 HP, speed 0.35, Space 35, bounty 200. It flies in a straight
line over everything with a dashed route line and a horn as it appears, and drops bombs on the Village Hall for 250
every 2.5 seconds. Only defenses and heroes that hit air can reach it. Shot down, it crashes for 500 damage within 2
tiles and drops Da Baby Car's army (6 troops plus 1 for every 5 waves past wave 10) on the nearest dry ground. Its How
to Play page has the "Crash Landing" ability row.

### 5. New boss: Crocadillo Catapult
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** A boss from wave 100 that stops 7.5 tiles away and throws Glurbo Fruttodrillos over the walls, with limited
ammo that spills out when it is destroyed.

**Outcome.** The Crocadillo Catapult leads Boss Wave 100: 6,500 HP, speed 0.4, Space 40, bounty 225. Every 7 seconds,
after a short aim ring, it lobs a Glurbo over the walls for 400 damage (half that to buildings beside it); the Glurbo
lands dazed for 1.5 seconds at 60% health, then fights. It carries 4 (plus 1 every 15 waves, up to 8, shown on it),
recoils on each throw and rams weakly when empty. Destroyed, its remaining Glurbos tumble out where it falls. Its How to
Play page has the "Glurbo Toss" ability row. **Changes:** renamed from the Glurbo Catapult by Brady.

### 6. New boss: Skibidi Drill
**Type:** Feature · **Status:** Cancelled · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** The Skibidi Toilets' king from wave 70: it drills under walls, erupts beside a building and plants itself as
a spawner of Skibidi Toilets until destroyed.

**Outcome.** Built and tested, then cut by Brady before release. Its code is kept in the project history and its
pictures in the unused-assets archive. Underground waves have no boss.

### 7. New boss: Tung Tung Tronco
**Type:** Feature · **Status:** Cancelled · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** A log-launching siege cart from wave 80 that rolls logs through buildings from 7 tiles away and releases
three Tung Tung Tung Sahurs when destroyed.

**Outcome.** Built and tested, then cut by Brady before release. Its code is kept in the project history and its
pictures in the unused-assets archive.

### 8. Online: Siege trophy and Overdrive Power
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Show the Final Siege trophy and Overdrive Power on the profile and the village leaderboard, checked by the
server, with one database update, and keep the game working before that update runs.

**Outcome.** The profile, player cards and village leaderboard show the trophy and an Overdrive Power column once the
database update has run; before that, the board looks as it did, with no errors. The server only grants the trophy for
a wave count it has verified, and lets Overdrive Power grow by at most 1 level per 30 seconds of real time. Rank and
leagues still go by the furthest wave survived.

### 9. Boss schedule
**Type:** Change · **Status:** Completed with changes · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Each new boss debuts as the leader of a Boss Wave; the regular boss slot takes turns among the bosses met;
Boss Waves bring one of each; Air Raid and Underground waves can bring a boss.

**Outcome.** The Blimp debuts at wave 60 and the Catapult at 100, one new boss per Boss Wave, each with a tip the wave
before. On regular boss waves the first boss is always Da Baby Car and the second takes turns among the new bosses met,
so meeting a boss never adds boss pressure. Boss Waves bring their three Da Baby Cars plus one of each new boss met, and
Air Raid waves bring one Blimp. **Changes:** two new bosses instead of four, so Underground waves have no boss.

### 10. Faster waves from one to three entrances
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Found while reviewing the late game: a wave that comes from only one side trickles in at the same rate as
always. Brady: "they need to either spawn quicker, spawn in bigger quantities or both."

**Outcome.** Both. From wave 5 a wave sends at least 3.6 enemies a second across its entrances: from a single entrance,
three at a time every 0.83 seconds (was one every 0.8 seconds); from two, faster and then in pairs; from three, a little
faster. Waves from four or more entrances are unchanged.

### 11. Bosses face the side they come from
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Every boss faces the way it came in from the moment it spawns, and keeps that facing; bosses only mirror,
never rotate.

**Outcome.** A boss that spawns left of the Village Hall faces right, one from the right faces left, and it keeps that
facing while moving, attacking and in its defeated picture. Normal enemies still face the way they walk.

### 12. Da Baby Car's defeated picture
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Install Da Baby Car's defeated picture so it leaves a wreck like other enemies.

**Outcome.** A destroyed Da Baby Car leaves its wreck where it fell, facing its spawn side, sized to its living picture.
Its troops still burst out.

### 13. Bosses tab in How to Play
**Type:** Change · **Status:** Completed with changes · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** The Bosses tab holds only the real bosses; Lirili Larila, Brr Brr Patapim, Grimace Golem and Glurbo
Fruttodrillo move to Ground.

**Outcome.** **Changes:** after trying it, Brady kept the giants on the Bosses tab. It shows Da Baby Car, Lirili Larila,
Brr Brr Patapim, Grimace Golem, Glurbo Fruttodrillo and the two new bosses (the Blimp on Bosses, not Air).

### 14. Waves that never ended
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Found by the late-game simulation: a wave could go on forever.

**Outcome.** A lone enemy that no defense could reach kept hitting a building that gnomes with the Brave Gnomes perk
kept repairing, so neither side could win. Brave Gnomes now stop repairing under fire once the wave's enemies enrage.

### 15. Late-game simulation and Siege tuning
**Type:** Task · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Tune the Siege with a simulation of a fully maxed Village Hall 20 village.

**Outcome.** Codex wrote a simulation that builds a maxed village and fights real waves with and without a player's
spells and heroes, from 1, 4 and 8 entrances. With the final bosses, three times the escort is the lowest setting where
play decides the result (four times is the harder option: every played village cleared, every unplayed one fell). The
tables are in docs/design/v0.17.0-design-lategame.md.

### 16. Icon prompts and stand-ins
**Type:** Task · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Write image prompts for the new icons, with stand-ins until the pictures exist.

**Outcome.** Four prompts are in docs/design/v0.17.0-icon-prompts.md: the Crash Landing and Glurbo Toss ability icons,
the Overdrive icon and the Final Siege trophy. Until Brady supplies them, the bosses' own pictures and two stand-in
icons fill in, and the three boss sounds play existing sounds.

### 17. Art and sound installation
**Type:** Task · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Install the supplied boss pictures the project's way.

**Outcome.** The 12 supplied pictures were installed and prepared for the game. The 5 that shipped (the Blimp and the
Catapult with their defeated pictures, and Da Baby Car's wreck) were measured to stand at the right size; the 7 of the
two cut bosses were moved to the unused-assets archive and recorded there.

### 18. Balance log, version and release notes
**Type:** Task · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Set the version to 0.17.0 and write the release notes and balance log.

**Outcome.** The game is version 0.17.0 with a new "v0.17" tab in What's New, a 0.17.0 section in the changelog and the
balance log, and an updated README. Old saves load with all their progress (save version 12).
