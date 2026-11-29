# iBTD Fixes and Features 1

**Italian Brainrot Tower Defense** · Fixes and Features List 1 of 6

Compiled by Brady Messick from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.5.0 (November 20, 2026), follow-up in v0.5.1 (November 20, 2026) |
| **Items** | 37 |
| **Status** | 33 completed, 4 completed with changes |

**Working method requested.** Before implementation, the team was to be asked several rounds of clarifying questions about specific features until every detail was settled. The work was then to be split into groups of related tasks, written up as an implementation plan, and each group assigned to its own agent.

**Types.** *Feature*: something players could not do or meet before. *Change*: an existing part of the game that works differently. *Balance*: numbers only. *Bug Fix*: something broken that now works as intended. *Task*: project work that is not a game change (testing, versioning, setup).

## Summary

| # | Item | Type | Status | Version | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | F.L.O.C.K Tower health bar | Bug Fix | Completed | 0.5.0 | Nov 20, 2026 |
| 2 | Wave indicator and random spawn corners | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 3 | Skibidi Toilet attack image | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 4 | Bitcoin Mine night light color | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 5 | Night light around the Brisket King | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 6 | Brisket King health bar, level and crown | Bug Fix | Completed | 0.5.0 | Nov 20, 2026 |
| 7 | Brisket Feast visual effect and ability description | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 8 | Brisket King knockout during raids | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 9 | Consistent Brisket King ability button | Change | Completed with changes | 0.5.0 | Nov 20, 2026 |
| 10 | Brisket King select pose | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 11 | Hero button in the Brisket King Altar's shop info | Feature | Completed | 0.5.0 | Nov 20, 2026 |
| 12 | Uniform shop tiles and shop pages | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 13 | Top bar alignment | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 14 | Mixed enemy types within waves | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 15 | New crown icon on the hero health bar | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 16 | RV Lab and research point rework | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 17 | League menu text overflow | Bug Fix | Completed with changes | 0.5.0 | Nov 20, 2026 |
| 18 | Simpler How to Play text | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 19 | More uses for research points | Feature | Completed | 0.5.0 | Nov 20, 2026 |
| 20 | New worker gnome picture | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 21 | Spear Thrower | Feature | Completed | 0.5.0 | Nov 20, 2026 |
| 22 | Ability icons aligned with the layout button | Change | Completed with changes | 0.5.0 | Nov 20, 2026 |
| 23 | Ability buttons for DJ Babyface and the Brisket King | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 24 | Building pictures flipping in the info menu | Bug Fix | Completed | 0.5.0 | Nov 20, 2026 |
| 25 | Fuel Station and spells | Feature | Completed | 0.5.0 | Nov 20, 2026 |
| 26 | Research point cost for RV Lab and Fuel Station upgrades | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 27 | Ability hotbar | Feature | Completed | 0.5.0 | Nov 20, 2026 |
| 28 | Research point resource bar | Change | Completed with changes | 0.5.0 | Nov 20, 2026 |
| 29 | Info panel clears the hotbar | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 30 | Walls upgrade all at once | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 31 | Full rebalance of buildings and enemies | Balance | Completed | 0.5.0 | Nov 20, 2026 |
| 32 | Multiple users with multiple villages | Task | Completed | 0.5.0 | Nov 20, 2026 |
| 33 | Fog only where enemies enter | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 34 | Edge-case testing | Task | Completed | 0.5.0 | Nov 20, 2026 |
| 35 | Diddypult as the final unlock, two new levels | Change | Completed | 0.5.0 | Nov 20, 2026 |
| 36 | Range indicators drawn above buildings | Bug Fix | Completed | 0.5.0 | Nov 20, 2026 |
| 37 | Version indicator | Task | Completed | 0.5.0 | Nov 20, 2026 |

## Items

### 1. F.L.O.C.K Tower health bar
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Correct the health bar display on the F.L.O.C.K Tower.

**Outcome.** Fixed in the v0.5.0 release of this list.

### 2. Wave indicator and random spawn corners
**Type:** Change · **Status:** Completed · **Version:** 0.5.0, refined in 0.5.1 · **Date:** November 20, 2026

**Request.** The wave indicator appeared over the player's village instead of at the edge of the screen. Keep the incoming-wave information always visible so players can prepare their defenses, and make the number of attacking corners and which ones they are random for every wave, at every Village Hall level.

**Outcome.** Each corner the next wave attacks from now shows a red marker with the enemy types and counts at the back of its path. The markers are always visible and the same size at any zoom. Every wave picks how many corners it uses, and which ones, at random. In v0.5.1 the warning "!" moved onto each corner's marker.

### 3. Skibidi Toilet attack image
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Add the supplied attack image to the Skibidi Toilet enemy.

**Outcome.** The Skibidi Toilet uses its attack picture when it attacks.

### 4. Bitcoin Mine night light color
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Match the color of the Bitcoin Mine's night light to the lights of the other buildings.

**Outcome.** Completed in the v0.5.0 release of this list.

### 5. Night light around the Brisket King
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Give the Brisket King hero a light at night, like the other characters.

**Outcome.** A soft light surrounds the Brisket King at night.

### 6. Brisket King health bar, level and crown
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** The Brisket King's health bar, level and crown did not always appear. Show them at every level.

**Outcome.** The Brisket King's health bar is always shown, with his level drawn on the crown.

### 7. Brisket Feast visual effect and ability description
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** While his ability is active, give the Brisket King a red shade and anger particles. Show the ability and its description on all of his hero information pages.

**Outcome.** During Brisket Feast he has a red tint and anger puffs, and the Feast has its own sound. His ability and its description appear on every hero information page.

### 8. Brisket King knockout during raids
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** When the Brisket King is defeated during a raid, keep him knocked out until the raid ends instead of sending him to sleep, unless a perk says otherwise. Show a knocked-out effect above his head.

**Outcome.** A defeated Brisket King stays down until the raid ends, with a knockout effect over his head. A new **Second Wind** perk brings him back after 20 seconds at 40% health.

### 9. Consistent Brisket King ability button
**Type:** Change · **Status:** Completed with changes · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Restyle the Brisket King's ability button to match the rest of the game's interface.

**Outcome.** The separate ability buttons were replaced by the new hotbar (item 27). Brisket Feast has a hotbar slot in the shared style, with the F key as a shortcut.

### 10. Brisket King select pose
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Show the supplied "select pose" image when the player clicks the Brisket King.

**Outcome.** Clicking the Brisket King shows his select pose. He also gained standing, attack, sleeping, waking and defeated poses.

### 11. Hero button in the Brisket King Altar's shop info
**Type:** Feature · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** In the shop's information view for the Brisket King Altar, add a button that opens the Brisket King hero's own page.

**Outcome.** The altar's shop information has a button that opens the Brisket King's Hero page.

### 12. Uniform shop tiles and shop pages
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Shop tiles were squeezed in tabs with many buildings and stretched in tabs with few. Make all tiles the same size, add a button to move to the next page, and keep the layout consistent as more buildings are added.

**Outcome.** Every shop card is the same size, and tabs page through their buildings with page arrows.

### 13. Top bar alignment
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Align all buttons at the top of the screen (profile, wave counter, Start Wave, gold bar and others) horizontally with each other.

**Outcome.** The top bar's elements sit on one aligned row.

### 14. Mixed enemy types within waves
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Waves sent all enemies of one type before the next. Mix the types so several different enemies attack at once.

**Outcome.** Each wave's enemy types now arrive mixed together.

### 15. New crown icon on the hero health bar
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Replace the crown icon next to the Brisket King's health bar with the supplied image, keeping the level number drawn on top.

**Outcome.** The health bar uses the new crown picture with the level drawn on it.

### 16. RV Lab and research point rework
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Rework the RV Lab and research points after discussing a recommended approach. Lock each building type to the research path it starts on (choosing Path A's first ability commits that type to Path A), and decide whether perks should be separate from building levels.

**Outcome.** A building type's first pick locks it to that path for tiers 2 to 5. A **Reset path** option clears a type's picks for half of what they cost, with no refund. Perks no longer depend on building level: each perk applies to every building of its type, and only the RV Lab's level decides which tiers are available.

### 17. League menu text overflow
**Type:** Bug Fix · **Status:** Completed with changes · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** The "you are here" and "reached" labels in the League menu overflowed their boxes. Fix the layout.

**Outcome.** The league display was redesigned. The Profile now lists every league's badge with the wave it requires, with the player's own league tagged "YOU", and How to Play gained a Leagues tab. League thresholds were also raised (Bronze at wave 5 up to WarLord at wave 160).

### 18. Simpler How to Play text
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Rewrite the How to Play descriptions to be simpler and easier to understand, with no text running off its elements.

**Outcome.** How to Play was reworded, and its stat tiles no longer let long values run into their labels.

### 19. More uses for research points
**Type:** Feature · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Explore more ways for players to spend research points.

**Outcome.** Research points were renamed **Burgers** and became a capped resource. They now pay for perks, path resets, spells, and upgrades of the RV Lab, the Fuel Station and the Brisket King's altar.

### 20. New worker gnome picture
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Replace the worker gnome picture with the supplied "gnome blade" image, rename the file to match the project's naming, and update it everywhere it appears in the interface.

**Outcome.** Gnomes use the new picture and show a working pose while mining or repairing.

### 21. Spear Thrower
**Type:** Feature · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Add a Spear Thrower defense that throws spears at enemies. Each spear pierces its first target and continues through a short line behind it, dealing 25% less damage for each enemy pierced. Use the supplied level pictures and attack sounds (played at random). Agree the design before starting.

**Outcome.** The Spear Thrower is a long-range defense from Village Hall 3 with 10 levels. It hits ground and air enemies, and its spear pierces at 100% / 75% / 50% / 25%. It has five pictures in four facings, two throw sounds and a hit sound, and three perk paths (*Impaler*, *Hunter*, *Throwing Arm*).

### 22. Ability icons aligned with the layout button
**Type:** Change · **Status:** Completed with changes · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Line up all ability icons (such as the Brisket King's) horizontally with the Edit Base Layout button.

**Outcome.** The ability icons moved into the new hotbar at the bottom center of the screen (item 27) instead of the row beside the layout button.

### 23. Ability buttons for DJ Babyface and the Brisket King
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Add an interface button to trigger DJ Babyface's ability, and stop abilities from triggering when the building is clicked. Apply the same change to the Brisket King.

**Outcome.** DJ Babyface's **Drop the Beat** and the Brisket King's **Brisket Feast** are triggered from the hotbar. Clicking the hero, his altar or the DJ booth now only selects them.

### 24. Building pictures flipping in the info menu
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Building pictures flipped inside the building information menu. Show a static picture for every building.

**Outcome.** Fixed in the v0.5.0 release of this list.

### 25. Fuel Station and spells
**Type:** Feature · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Add a Fuel Station economy building, opened like the RV Lab, that unlocks spells as it levels up. The Village Hall level sets how many spells can be brewed for a raid. Players add spells to the raid bar and cast them over an area, with distinct effects such as rage, healing, freezing, invisibility and a heat field. Give it its own perk tree and place it in the shop's Economy tab.

**Outcome.** The Fuel Station opens at Village Hall 2 with 8 levels. It brews six spells: Rage, Heal, Freeze, Heat Field, Invisibility and Lightning Strike. The Village Hall sets how many can be carried (1 to 5), and each is cast over an area from the hotbar. It has a Perks tab (*Potency*, *Spread*, *Refinery*), and a guided first brew teaches it.

### 26. Research point cost for RV Lab and Fuel Station upgrades
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Make RV Lab and Fuel Station upgrades cost research points.

**Outcome.** RV Lab Levels 2 to 5 cost 300 / 800 / 2,000 / 4,000 Burgers, and Fuel Station Levels 2 to 8 are paid in Burgers. The Fuel Station's first level is still bought with gold.

### 27. Ability hotbar
**Type:** Feature · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Add a hotbar at the bottom center of the screen for building abilities, hero abilities and spells.

**Outcome.** During waves the hotbar holds the player's spells, Brisket Feast and Drop the Beat, each with a number-key shortcut. A spell is aimed by clicking it and then the map, with a ring showing its radius.

### 28. Research point resource bar
**Type:** Change · **Status:** Completed with changes · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** If appropriate, make research points a resource with its own bar, like the gold bar, and move the day/night display below it.

**Outcome.** Burgers have their own bar in the top row, to the left of the gold bar, with a cap that grows with the RV Lab's level. The day/night display moved directly under the gold bar instead.

### 29. Info panel clears the hotbar
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Move the building information panel when it would cover the new hotbar.

**Outcome.** The building information panel steps aside whenever it would cover the hotbar.

### 30. Walls upgrade all at once
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Upgrade all walls together instead of one at a time or in groups, to make the game less tedious and more replayable, and adjust wall costs to match.

**Outcome.** **Upgrade Walls** raises every wall one level at once. The per-wall and connected-group upgrades were removed, and new walls are built at the current wall level. Prices dropped to 10 / 20 / 40 / 80 / 150 / 300 / 500 / 800 gold per wall per level. Existing villages bring every wall to its most common level.

### 31. Full rebalance of buildings and enemies
**Type:** Balance · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Rebalance every structure and enemy (damage, ranges, damage scaling and health scaling) to account for the many new defenses and enemies.

**Outcome.** Waves at Village Halls 2 to 4 were toned down, and Village Hall 5 got its own scripted wave. Late waves grow faster (enemy count x1.18 and health x1.14 per Village Hall). Bitcoin Mine Levels 6 to 10 produce 12 to 33% more gold. Defense damage was retuned: Cannon +10%; Locklair Tower and Firework Launcher -10%; Litman Mortar -5%; Gandolf -7%. F.L.O.C.K Tower and Tower of Rah upgrades became cheaper.

### 32. Multiple users with multiple villages
**Type:** Task · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Make sure everything is set up for many players, each with several villages, to start playing.

**Outcome.** Saving was made safe across tabs and devices. A second tab takes over from the first. An older copy can no longer overwrite newer progress, and a refused copy is kept as a restorable backup. **Play Offline** handles an unreachable server. Each account's unsent copies stay with that account. The 5-village limit holds even when two tabs create villages at once. A database update is required before deploying.

### 33. Fog only where enemies enter
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Instead of fog in all four corners, place fog only in the corners where enemies spawn.

**Outcome.** Fog drifts over the back of each path where enemies come onto the map.

### 34. Edge-case testing
**Type:** Task · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Carry out edge-case testing.

**Outcome.** The release went through QA rounds. Saves from every format version (1 to 7) load, and corrupt or tampered saves are rejected without crashing. Very high waves were tested past wave 500, with safety caps added. A test that failed intermittently was fixed.

### 35. Diddypult as the final unlock, two new levels
**Type:** Change · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Make the Diddypult the last building the village unlocks, list it last in the shop, and add the two supplied level pictures.

**Outcome.** The Diddypult opens at Village Hall 10 and is last in the shop. It now has 5 levels with a new picture each (Levels 4 and 5 are new), hitting much harder per level so it holds up at Village Hall 10.

### 36. Range indicators drawn above buildings
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** When a tower is selected, draw its range indicator on top of other buildings so players can see it.

**Outcome.** Fixed in the v0.5.0 release of this list.

### 37. Version indicator
**Type:** Task · **Status:** Completed · **Version:** 0.5.0 · **Date:** November 20, 2026

**Request.** Update the version indicator to reflect all changes so far.

**Outcome.** The game was released as v0.5.0, shown in the version label.
