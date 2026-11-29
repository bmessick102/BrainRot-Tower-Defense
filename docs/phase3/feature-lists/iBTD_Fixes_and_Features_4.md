# iBTD Fixes and Features 4

**Italian Brainrot Tower Defense** · Fixes and Features List 4 of 6

Compiled by Brady Messick from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.8.0 to v0.8.12 (November 22 to 23, 2026) |
| **Items** | 28 |
| **Status** | 26 completed, 2 completed with changes |

**Working method requested.** Use the supplied pictures and sounds for new enemies, reusing existing sounds where none were supplied. Where two designs were proposed, choose the stronger one. This list continues with every feature and fix that followed; Lists 5 and 6 continue it.

**Types.** *Feature*: something players could not do or meet before. *Change*: an existing part of the game that works differently. *Balance*: numbers only. *Bug Fix*: something broken that now works as intended. *Task*: project work that is not a game change.

## Summary

| # | Item | Type | Status | Version | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | New enemy: Quandale Dingle | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 2 | New enemy: Grimace Golem | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 3 | Second hero: the Hatsune Queen | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 4 | Defense merging and Mastery | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 5 | Merges: Gandolf the Grand and F.L.O.C.K Mothership | Feature | Completed | 0.8.2 | Nov 22, 2026 |
| 6 | Merge: Harpoon Ballista | Feature | Completed | 0.8.3 | Nov 22, 2026 |
| 7 | Merge: KSI Frost Fortress | Feature | Completed | 0.8.11 | Nov 23, 2026 |
| 8 | Village Halls 12 to 15 | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 9 | Faster wave speeds (2x and 4x) | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 10 | Leaderboard by village | Feature | Completed | 0.8.0 | Nov 22, 2026 |
| 11 | Selling removed | Change | Completed | 0.8.0 | Nov 22, 2026 |
| 12 | Set building unlocks from Village Hall 11 | Change | Completed | 0.8.0 | Nov 22, 2026 |
| 13 | Profile buttons on player lists | Change | Completed | 0.8.0 | Nov 22, 2026 |
| 14 | Heroes sleep at night | Change | Completed | 0.8.2 | Nov 22, 2026 |
| 15 | Online safety: spam guards and paging | Change | Completed | 0.8.3 | Nov 22, 2026 |
| 16 | Crash window and friendly server errors | Change | Completed | 0.8.4 | Nov 22, 2026 |
| 17 | Credits sections and creator credit | Change | Completed | 0.8.3 | Nov 22, 2026 |
| 18 | Achievement sounds and a new app icon | Change | Completed | 0.8.1 | Nov 22, 2026 |
| 19 | Painted ability icons and the Triple Zap look | Change | Completed | 0.8.5 | Nov 22, 2026 |
| 20 | Gandolf Tower limit | Balance | Completed with changes | 0.8.1 | Nov 22, 2026 |
| 21 | Village drawn as placeholder blocks | Bug Fix | Completed | 0.8.0 | Nov 22, 2026 |
| 22 | Volume sliders did not silence everything | Bug Fix | Completed | 0.8.0 | Nov 22, 2026 |
| 23 | Hero health bar not full after an altar upgrade | Bug Fix | Completed | 0.8.0 | Nov 22, 2026 |
| 24 | Village visit problems | Bug Fix | Completed | 0.8.0 | Nov 22, 2026 |
| 25 | Leaderboard and database errors | Bug Fix | Completed | 0.8.3 | Nov 22, 2026 |
| 26 | Shots leaving from the wrong spot | Bug Fix | Completed | 0.8.7 | Nov 22, 2026 |
| 27 | Merged buildings covering their tile outline | Bug Fix | Completed with changes | 0.8.4 | Nov 22, 2026 |
| 28 | Presentation deck kept up to date | Task | Completed | 0.8.6 | Nov 22, 2026 |

## Items

### 1. New enemy: Quandale Dingle
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Add Quandale Dingle, a fast ground enemy, using the supplied pictures and sounds and reusing existing sounds for his hits. When a building is in range he dashes to it for impact damage, then attacks normally. After the building is destroyed he dashes to the next one, unless another building is already within walking range.

**Outcome.** Quandale Dingle, the "Dash Striker", joins waves from Village Hall 7. When his target is 1.5 to 4 tiles away he dashes to it, landing triple damage and stunning the building for 1.5 seconds. A wall in his way stops the dash. He has an attack pose with afterimages, a "WHAM!" and a small camera shake on impact, and stars over the stunned building.

### 2. New enemy: Grimace Golem
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Add the Grimace Golem, a ground tank, with one of two proposed abilities, whichever works better: splitting into weaker Grimaces when defeated, or leaving a trail of purple goo that enrages enemies walking through it.

**Outcome.** The goo trail was chosen. The Grimace Golem, the "Goo Tank", joins waves from Village Hall 11. He leaves goo every tile, and enemies standing in it are enraged (30% faster and 30% more damage, no stacking). Where he dies, a large goo pool stays for 8 seconds.

### 3. Second hero: the Hatsune Queen
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0, refined through 0.11.0 · **Date:** November 22, 2026

**Request.** Add a second hero.

**Outcome.** The Hatsune Queen has her own altar from Village Hall 8. She is a ranged crossbow hero who hits ground and air enemies and backs away from enemies that get close. Her **Encore Cloak** ability (once per wave) makes her untargetable for 4 seconds with stronger, piercing bolts and a heal. Her RV Lab tree has three paths: *Sharpshooter*, *Idol* and *Stagecraft*. Later updates fixed silent shots (0.8.1), fired her bolts from the crossbow (0.8.7), added new poses (0.10.0) and tied her levels to the Village Hall like the Brisket King's (0.11.0).

### 4. Defense merging and Mastery
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0, refined in 0.8.1 and 0.8.12 · **Date:** November 22, 2026

**Request.** Let two fully upgraded copies of a defense merge into one stronger building.

**Outcome.** Two Level 10 Cannons, Locklair Towers, Litman Mortars or Firework Launchers merge into a **Mega Cannon**, **Locklair Citadel**, **Litman Triple Mortar** or **Missile Silo**. The merged building still counts as two toward the limit, has about twice the stats and gains a unique ability. Merging costs gold plus Burgers. Each merged type has a three-tier **Mastery** in the RV Lab. The Merge button appears greyed with a preview before a defense reaches its top level (0.8.12).

### 5. Merges: Gandolf the Grand and F.L.O.C.K Mothership
**Type:** Feature · **Status:** Completed · **Version:** 0.8.2 · **Date:** November 22, 2026

**Request.** Extend merging to more defenses.

**Outcome.** Two Level 10 Gandolf Towers merge into **Gandolf the Grand**, whose *You Shall Not Pass* raises a short wall across the biggest ground crowd every 10 seconds. Two Level 10 F.L.O.C.K Towers merge into the **F.L.O.C.K Mothership**, whose *Triple Zap* strikes the three closest enemies every second.

### 6. Merge: Harpoon Ballista
**Type:** Feature · **Status:** Completed · **Version:** 0.8.3, art in 0.8.6 · **Date:** November 22, 2026

**Request.** Add a merged form of the Spear Thrower.

**Outcome.** Two Level 10 Spear Throwers merge into the **Harpoon Ballista**, whose *Reel In* harpoon pulls enemies toward it. Its four-facing pictures arrived in v0.8.6.

### 7. Merge: KSI Frost Fortress
**Type:** Feature · **Status:** Completed · **Version:** 0.8.11, centered in 0.8.12 · **Date:** November 23, 2026

**Request.** Add a merged form of the KSI Tower.

**Outcome.** Two Level 10 KSI Towers merge into the **KSI Frost Fortress**, whose *Shatter* ability builds on the tower's freezing.

### 8. Village Halls 12 to 15
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Raise the top Village Hall past 11.

**Outcome.** Village Halls 12 to 15 were added. Each unlocks specific extra buildings, and the Village Hall's Stats tab says what the next level adds.

### 9. Faster wave speeds (2x and 4x)
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0 (2x), 0.8.9 (4x), labels in 0.12.5 · **Date:** November 22, 2026

**Request.** Let players speed up waves.

**Outcome.** A speed button beside Start Wave runs the countdown and the wave at 2x (v0.8.0), and later also at 4x (v0.8.9). The game runs its normal step several times per frame, so every timer and collision behaves exactly as at normal speed. In v0.12.5 the button was labeled 1x / 2x / 4x.

### 10. Leaderboard by village
**Type:** Feature · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Rank individual villages on the leaderboard.

**Outcome.** The leaderboard has one row per village, ranked by best wave using only server-verified numbers, with the village name under the player's name. The player's own best village is added below when it is outside the top. A database update is required.

### 11. Selling removed
**Type:** Change · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Remove selling from the game.

**Outcome.** There is no Sell button for any building or wall. Every building type has a limit per Village Hall, and buildings are rearranged in edit mode instead. Nothing was refunded or removed from existing villages.

### 12. Set building unlocks from Village Hall 11
**Type:** Change · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Replace the Village Hall 11 Bonus Slots (List 2, item 1) with a simpler rule.

**Outcome.** Village Hall 11 adds one more Tower of Rah, Gandolf, Diddypult, KSI Tower and Cannon over Village Hall 10, the same five extra defenses as before. Villages already over a new limit keep their buildings, and the shop marks the type as over the limit.

### 13. Profile buttons on player lists
**Type:** Change · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Make player lists open the player's profile.

**Outcome.** Leaderboard and Find Players rows end in a green **Profile** button that opens the player card, and visiting happens from the card. After a visit, Back returns to the same list and card.

### 14. Heroes sleep at night
**Type:** Change · **Status:** Completed · **Version:** 0.8.2 · **Date:** November 22, 2026

**Request.** Have idle heroes rest at night.

**Outcome.** At night, when no raid is on or counting down, an idle hero walks home to its altar and lies down with a sleeping pose. This is visual only.

### 15. Online safety: spam guards and paging
**Type:** Change · **Status:** Completed · **Version:** 0.8.3 · **Date:** November 22, 2026

**Request.** Protect the online features from abuse and keep long lists fast.

**Outcome.** Sign-in waits longer after repeated failed attempts, confirmation emails are limited to one every 30 seconds, and player searches are spaced out, with matching limits on the server. The leaderboard and Find Players page through their results ten at a time. A database update is required.

### 16. Crash window and friendly server errors
**Type:** Change · **Status:** Completed · **Version:** 0.8.4 · **Date:** November 22, 2026

**Request.** Handle crashes and server errors gracefully.

**Outcome.** If an error stops the game, a window in the game's style appears instead of a frozen screen. Database errors are shown to players in plain words ("This isn't available on the server yet. Try again later.") instead of raw messages.

### 17. Credits sections and creator credit
**Type:** Change · **Status:** Completed · **Version:** 0.8.3, music credit in 0.9.3 · **Date:** November 22, 2026

**Request.** Expand the credits.

**Outcome.** The Credits tab is organized into Team (with Brady Messick's full credit), Audio, Assets, and Font & Engine sections, with the fan-content notice required by Supercell's policy. In v0.9.3 the menu music credit was added.

### 18. Achievement sounds and a new app icon
**Type:** Change · **Status:** Completed · **Version:** 0.8.1 (icon), 0.8.3 (sounds) · **Date:** November 22, 2026

**Request.** Polish the app icon and achievement feedback.

**Outcome.** The app icon is the start screen's background with the game logo centered (v0.8.1). Achievements play their own sounds (v0.8.3).

### 19. Painted ability icons and the Triple Zap look
**Type:** Change · **Status:** Completed · **Version:** 0.8.5 · **Date:** November 22, 2026

**Request.** Replace the drawn stand-in icons for merged abilities.

**Outcome.** Merged abilities have painted icons. The F.L.O.C.K Mothership's Triple Zap has a new look in the style of a tesla coil and the merge gear badge was redrawn.

### 20. Gandolf Tower limit
**Type:** Balance · **Status:** Completed with changes · **Version:** 0.8.1, reverted in 0.8.2 · **Date:** November 22, 2026

**Request.** Reduce the number of Gandolf Towers allowed.

**Outcome.** v0.8.1 capped Gandolf Towers at 4, with an extra Litman Mortar at Village Hall 12 in their place. v0.8.2 restored the limit to 6 once the Gandolf the Grand merge was added. Villages that built under either rule keep their buildings.

### 21. Village drawn as placeholder blocks
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** A playtester reported the whole village drawn as placeholder blocks. A picture that failed or stalled while loading stayed a placeholder for the whole session.

**Outcome.** Missing pictures are now retried several times, both at start-up and while playing, and replace their placeholders as soon as they arrive. If several stay missing, a notice offers Retry or Reload. Browsers that cannot show the game's image format are detected and told so.

### 22. Volume sliders did not silence everything
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** Setting the volume sliders to 0 did not silence fading music, ambience while paused, or sound effects that were already playing.

**Outcome.** Music, ambience and every playing sound now follow the sliders immediately, including while paused. The volume logic has its own automated tests.

### 23. Hero health bar not full after an altar upgrade
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.8.0 · **Date:** November 22, 2026

**Request.** After an altar upgrade or a health perk, a hero's health bar looked damaged because its health was not rescaled.

**Outcome.** A hero keeps the same share of health when its maximum rises, so the bar stays full.

### 24. Village visit problems
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.8.0, 0.8.3 · **Date:** November 22, 2026

**Request.** Visiting a village showed a black screen while loading, the title screen's buttons stopped responding after a visit, and a second visit could get stuck.

**Outcome.** The visited map appears at once with a loading message. Failures show a message with a Back button. The title screen's buttons work after a visit, and repeat visits load normally (v0.8.3).

### 25. Leaderboard and database errors
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.8.3 to 0.8.5 · **Date:** November 22, 2026

**Request.** Several online errors: setting up a fresh database failed, the leaderboard failed on databases missing a newer column, a player card's rank did not match the leaderboard, and some villages showed Village Hall 11 instead of their real level.

**Outcome.** The database setup script runs cleanly on a new project (0.8.3). A catch-up database update fixes older databases (0.8.4). Player cards use the leaderboard's own rank, and a one-time update restores each village's real Village Hall level (0.8.5). Find Players' sort buttons, which ran past the window edge, were also fixed (0.8.3).

### 26. Shots leaving from the wrong spot
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.8.7 · **Date:** November 22, 2026

**Request.** Merged defenses' shots and the Hatsune Queen's bolts started from the wrong place on their pictures.

**Outcome.** Merged defenses fire from their muzzles, and the Hatsune Queen's bolts leave her crossbow.

### 27. Merged buildings covering their tile outline
**Type:** Bug Fix · **Status:** Completed with changes · **Version:** 0.8.4 to 0.8.12, 0.9.0 · **Date:** November 22 to 23, 2026

**Request.** Several merged buildings were drawn too large or off-center, hiding the outline of their tile.

**Outcome.** The Harpoon Ballista and Mega Cannon were drawn smaller, and the KSI Frost Fortress was centered on its tile. The F.L.O.C.K Mothership was first shrunk to show its outline (0.8.8), which made it smaller than the towers it is made from. It was enlarged again in v0.9.0, standing on its tile's corners instead.

### 28. Presentation deck kept up to date
**Type:** Task · **Status:** Completed · **Version:** 0.8.6, 0.8.8, 0.9.1, 0.9.2 · **Date:** November 22 to 23, 2026

**Request.** Keep the project presentation current with the game.

**Outcome.** The PowerPoint deck in docs/presentation was updated with the new art, the creator credit and every enemy (0.8.6 and 0.8.8), then with the new map (0.9.1 and 0.9.2).
