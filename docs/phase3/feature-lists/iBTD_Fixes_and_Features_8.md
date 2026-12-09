# iBTD Fixes and Features 8

**Italian Brainrot Tower Defense** · Fixes and Features List 8 of 8

Compiled by Brady Messick (creator: concept, design and every item on this list) from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.17.0 (December 9, 2026) |
| **Items** | 25 |
| **Status** | 18 completed, 4 completed with changes, 3 cancelled |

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
| 4 | New boss: Brainrot Blimp (now Tropy) | Feature | Completed with changes | 0.17.0 | Dec 9, 2026 |
| 5 | New boss: Crocadillo Catapult | Feature | Cancelled | 0.17.0 | Dec 9, 2026 |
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
| 19 | Overdrive bought in the RV Lab | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 20 | Close any guide | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 21 | Village Hall perks | Feature | Completed | 0.17.0 | Dec 9, 2026 |
| 22 | Every boss in the Final Siege | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 23 | Ranged tab folded into Ground | Change | Completed | 0.17.0 | Dec 9, 2026 |
| 24 | New support enemy: Steve | Feature | Completed | 0.17.0 | Dec 9, 2026 |
| 25 | New support enemy: Rizzler | Feature | Completed | 0.17.0 | Dec 9, 2026 |

## Items

### 1. The Final Siege at wave 150
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** A scripted finale at about wave 150 that a fully maxed village can just about beat with good play: two of
every boss with the toughest troops, its own banner, a warning the wave before, a "Village Saved!" screen with a trophy,
and Endless after it. Nothing changes before it.

**Outcome.** Wave 150 is the Final Siege: two Da Baby Cars and two Tropys on top of an escort with three times the normal troop Space, sent at the normal pace. The banner and top bar read "The Final
Siege", a tip warns the wave before, and saving the Village Hall opens the "Village Saved!" window with the trophy and
starts Endless. A village already past wave 150 fights its Siege on its next wave. On the simulated maxed village,
active play cleared it from 1, 4 and 8 entrances (losing 1, 5 and 4 buildings, the Village Hall never damaged); left
alone, the village survived 1 entrance and fell on 4 and 8. **Changes:** four bosses instead of ten, since three bosses
were cut (items 5, 6 and 7).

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
prices and the resulting stats, with the usual confirm window, between waves only. Brady then moved buying into the
RV Lab (item 19).

### 4. New boss: Brainrot Blimp (now Tropy)
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** An air version of Da Baby Car from wave 60 that flies straight to the Village Hall, bombs it, warns with a
route line and, shot down, crashes and drops an army where it falls.

**Outcome.** Tropy leads Boss Wave 60: 7,000 HP, speed 0.35, Space 35, bounty 200. It flies in a straight
line over everything with a dashed route line and a horn as it appears, and drops bombs on the Village Hall for 250
every 2.5 seconds. Only defenses and heroes that hit air can reach it. Shot down, it crashes for 500 damage within 2
tiles and drops Da Baby Car's army (6 troops plus 1 for every 5 waves past wave 10) on the nearest dry ground. Its How
to Play page has the "Crash Landing" ability row. **Changes:** before release Brady turned the Blimp into Tropy, a
flying cat lobster, with new pictures (flying, bombing and crashed); it works exactly the same. Its arrival plays Brady's
"Trippy Troppy" sound, and its crash plays the Neegy Balloon's death sound.

### 5. New boss: Crocadillo Catapult
**Type:** Feature · **Status:** Cancelled · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** A boss from wave 100 that stops 7.5 tiles away and throws Glurbo Fruttodrillos over the walls, with limited
ammo that spills out when it is destroyed.

**Outcome.** Built and tested (renamed from the Glurbo Catapult on the way), then cut by Brady before release. Its
code and pictures are kept in the project history.

### 6. New boss: Skibidi Drill
**Type:** Feature · **Status:** Cancelled · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** The Skibidi Toilets' king from wave 70: it drills under walls, erupts beside a building and plants itself as
a spawner of Skibidi Toilets until destroyed.

**Outcome.** Built and tested, then cut by Brady before release. Its code and pictures are kept in the project
history. Underground waves have no boss.

### 7. New boss: Tung Tung Tronco
**Type:** Feature · **Status:** Cancelled · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** A log-launching siege cart from wave 80 that rolls logs through buildings from 7 tiles away and releases
three Tung Tung Tung Sahurs when destroyed.

**Outcome.** Built and tested, then cut by Brady before release. Its code and pictures are kept in the project
history.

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

**Outcome.** Tropy debuts at wave 60 with a tip the wave before; the schedule takes any number of new bosses, one
debut per Boss Wave. On regular boss waves the first boss is always Da Baby Car and the second takes turns among the new
bosses met (so, for now, Tropy), so meeting a boss never adds boss pressure. Boss Waves bring their three Da Baby Cars
plus one of each new boss met, and Air Raid waves bring one Tropy. **Changes:** one new boss instead of four, so
Underground waves have no boss.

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
Brr Brr Patapim, Grimace Golem, Glurbo Fruttodrillo and Tropy (on Bosses, not Air).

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

**Outcome.** The prompts are in docs/design/v0.17.0-icon-prompts.md: Tropy's Crash Landing ability icon, the
Overdrive icon and the Final Siege trophy. Brady supplied the Crash Landing and Overdrive icons; until the trophy
exists a stand-in fills in. Tropy's arrival sound is Brady's too.

### 17. Art and sound installation
**Type:** Task · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Install the supplied boss pictures the project's way.

**Outcome.** The supplied pictures were installed and prepared for the game. The ones that shipped (Tropy's three
pictures and ability icon, Da Baby Car's wreck and the Overdrive icon) were checked in the game at the right size; those of the cut
bosses and of the Blimp, which Tropy replaced, were removed from the project; they stay in its history.

### 18. Balance log, version and release notes
**Type:** Task · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Set the version to 0.17.0 and write the release notes and balance log.

**Outcome.** The game is version 0.17.0 with a new "v0.17" tab in What's New, a 0.17.0 section in the changelog and the
balance log, and an updated README. Old saves load with all their progress (save version 12).

### 19. Overdrive bought in the RV Lab
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Move Overdrive into the RV Lab and rework its screens to fit; show an Overdriven defense's level when it
is hovered, with a blue glow around it; make it all work on phones too.

**Outcome.** After the Final Siege the RV Lab's research window gets a third tab, Overdrive: a summary card with the
village's Overdrive Power, and one card for each of the 12 defense types and 3 heroes with its level, its bonus now and
next, and an Upgrade button showing the price (or why it can't be bought yet, such as "Build one first" or "Needs hero
level 20"). The defense panel, upgrade window and hero window now open this tab instead of buying there. Hovering or
selecting an Overdriven building shows a blue glow around it, a blue outline on its tiles and an "Overdrive N" tag over
its labels. The tab row widens for three tabs so they stay readable on phones; both were checked on a desktop and a
phone-sized touch screen. Overdrive levels have no cap: past the price caps every level costs the same and adds a
little less.

### 20. Close any guide
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Add an option to dismiss every tutorial in the game.

**Outcome.** Every tutorial, guide and tip message has a red X in its top right corner that closes it without clicking
through: a tip goes away, and the RV Lab, Fuel Station and Village Bell guides and the first tutorial end at once
(closing the tutorial gives the starter village, on any step; during its wave the X just closes that message until
the next one). The guide notes inside the RV Lab and Fuel Station windows have the same X. Closing is saved. A Skip all
guides button in the pause menu was built first; Brady asked for a close button on each message instead, so it was
removed.

### 21. Village Hall perks
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Give the Village Hall perks in the RV Lab, and decide whether it should get Overdrive levels.

**Outcome.** The Village Hall has its own tree, first in the RV Lab's Economy tab, with the usual prices and path lock.
Command rallies the defenses within 7 tiles of the hall (9 at tier 3) for 10 seconds after every spell cast: up to 30%
faster fire and 15% more damage, plus one more spell slot. Treasury makes the hall's Bitcoin and Shakes trickle up to
twice as big, lets every Storage and Shake Storage hold 10% more, and pays up to 20% of a wave's Bitcoin bounty again
when it is beaten. Bulwark cuts the damage the hall takes when it is low, hits attackers back, and adds the Royal Stomp:
once a raid, when the hall drops below 40% health, it shoves nearby enemies back and stuns them, heals the walls around
it (tier 4) and comes again below 15% (tier 5). The hall gets no Overdrive: its health only matters when the village
is already losing. Command was first an always-on boost, but the late-game simulation showed it let a village nobody
played win the Final Siege, so it was tied to spell casts; the other two paths change no Siege result. Checked on a
desktop and a phone-sized touch screen.

### 22. Every boss in the Final Siege
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** The Final Siege should have all the bosses.

**Outcome.** Wave 150 now brings two of every enemy in How to Play's Bosses tab: Da Baby Car, Tropy and the four
giants, Lirili Larila, Brr Brr Patapim, Grimace Golem and Glurbo Fruttodrillo. The giants were already in the Siege's
army, packed together like other troops; Brady chose to add two of each as featured bosses on top: they lead their
entrances behind the Da Baby Cars and Tropys and come at full single-enemy health, never packed. They keep their
ordinary rules. In the late-game simulation of the real wave, active play still clears it from 1, 4 and 8 entrances;
a village left alone now also survives 4 entrances and still falls on 8. A bigger army (3.5x) did not change that, so
the 3x army stays.

### 23. Ranged tab folded into Ground
**Type:** Change · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Move the ranged enemies into other How to Play tabs and remove the Ranged tab.

**Outcome.** How to Play's enemy tabs are now Ground, Air, Bosses and Spawned. Cappuccino Assasino and Big Yahu walk
in like other ground enemies, so they moved to Ground (now 15 enemies); their pages still show the purple Ranged tag
and their attack range. Checked on a desktop and a phone-sized touch screen.

### 24. New support enemy: Steve
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Brady drew a new enemy, Steve: a normal melee troop whose ability raises the level of every enemy around
him, so their stats go up. Give him his own niche and add him to How to Play.

**Outcome.** Steve, a bearded miner with a pickaxe, joins the waves from wave 42. Every 8 seconds he shouts and every
enemy within 3 tiles, himself too, gains a level, up to 3: 20% more health (and healed by that much), 15% more damage
and 5% more speed per level. Bosses never level up. Each level shows as a gold chevron over the enemy and one more on
its health bar's level number, with a gold flash, two gold rings, "LEVEL UP!" and his shout pose and sound. Brady
asked for a support, not a tank: he has 320 health for 3 Space (Bobrini, the other support, has 650 for 5), so his
worth is his shout and a defense that picks him out of the crowd removes it. His first wave moved from 37 to 42 so the
waves keep their size. He is on How to Play's Ground tab with his ability and Brady's icon for it (a gold chevron on a
pickaxe). Checked on a desktop and a phone-sized touch screen.

### 25. New support enemy: Rizzler
**Type:** Feature · **Status:** Completed · **Version:** 0.17.0 · **Date:** December 9, 2026

**Request.** Brady drew a second new enemy, the Rizzler: a ranged enemy who throws cookies at buildings. Every so often
he dazzles the defense he is attacking; it shows a color the player can see and attacks the village's other defenses
for reduced damage. Give him his own niche and add him to How to Play.

**Outcome.** The Rizzler joins from wave 45. He stays back 5.5 tiles, goes for defenses first and throws spinning
cookies. After 9 seconds of attacking, the defense he is hitting is dazzled for 5 seconds: it turns hot pink with
floating hearts, stops defending and shoots the nearest of the village's other defenses with pink shots at 40% of its
damage. Brady chose base attacks only: the dazzled shot is the building's level damage at its normal fire rate, with
no perks, so upgrading a defense never makes it a worse traitor. Traps are never dazzled, and every wave starts clear.
Like Steve he is a support (280 health for 3 Space). No dazzle icon was needed: the effect is drawn by the game. His
ability icon, a cookie with a pink heart, is Brady's. Checked on a desktop and a
phone-sized touch screen.
