# Brady's final-sprint requests (2026-11-27)

Requested by Brady Messick after the code freeze at v0.15.3. All three are P1 items for agent 2 (app development).

## 1. Animated dots on the connecting screen

After pressing the start button, the waiting message ("Connecting…", today a static ellipsis in
`src/scenes/AuthScene.js` `pill(...)`) should animate its dots: `.` → `..` → `...` → `.` and so on, about every
0.4 s, until the screen changes.

- **Every** waiting message on that screen animates the same way (Connecting, Signing in and any other message
  that ends in "…"), not only "Connecting".
- The text width must not jump while the dots change: keep the pill and the word fixed, and change only the dots.
- The timer stops when the message or the scene goes away. Nothing may keep running after the scene changes.

## 2. Edit Mode controls in one straight line

Today the Edit Mode controls sit at four different heights (`src/scenes/UIScene.js`):
- the Shift pad, a diamond of 4 round arrows at `SHIFT_PAD` (y 474);
- Select Row at `ROW_BTN` (y 474);
- the hint pill and Remove All / Cancel / Save at `HOTBAR.y - 32`;
- the placement buttons Put Back / Store / Rotate / Place at `HOTBAR.y - 90` (`showPlacementButtons`).

Brady wants all of them in **one straight row, not too big**:

```
        Select a building by its base · ...            <- slim hint line above the row
[◀▲▼▶] [Select Row]   [Rotate][Put Back]   [Remove All][Cancel][Save]
┌──────────────── building bar ───────────────────┐
│  [card] [card] [card] [card] [card] [card]      │
└─────────────────────────────────────────────────┘
```

- One row just above the building bar (hotbar). Every control has the same, modest height (around 40 px, smaller than
  today's 46-52 px) and the same vertical center.
- **Shift:** the diamond becomes a compact "Shift" group of **four small arrow buttons side by side**, each arrow still
  pointing along its diagonal grid direction. Same height as the other buttons.
- Order, left to right: the Shift group, Select Row, then the placement buttons for the carried building (centered;
  only while carrying, as today), then Remove All, Cancel and Save on the right.
- The hint text moves to a slim line above the row (Brady's choice: "One row above the bar").
- Keep each control's existing behavior, visibility rules (for example, Shift only while something is placed and
  Select Row only while walls are placed) and colors. Only the layout and size change. Hidden controls must not leave
  gaps that look broken (re-pack the row) and must not block clicks.
- Check desktop and phone width (touch mode, where Place is in the row), the guide bubble and the ability bar
  (`liftClear` today), and that nothing overlaps the Edit button at (1062, 650).

## 3. Hero altars too big and off-center in the upgrade confirmation

In the upgrade confirmation window (the picture standing on a grass tile, `src/objects/PurchasePreview.js`), the
altars of **all three heroes** (Brisket King `altar`, Hatsune Queen `queenAltar`, Locklair Mage `mageAltar`) look too
big and sit off-center compared with the grass tile.

Likely cause, to confirm before fixing: the picture is placed by its bottom-center (`setOrigin(0.5, 1)` at
`tileY + 30`) and scaled to fill a 260x186 box (`fitIcon`). The game itself places these pictures differently, in
`src/objects/BuildingView.js`: per-picture foot anchors such as `bld_mageAltar_lv1: { x: 0.713, y: 0.918 }` (the
Mage's statue isn't centered in its picture), `GROUND_SHARE` (the altars meet the ground about 44-45% (King, Queen) and
21% (Mage) up the picture) and `SPRITE_SCALE`.

- Each altar should stand centered on the tile's top face, at a size in proportion to the tile, the way it stands on
  its tiles in the village, for every altar level picture (they change every 4 levels).
- Don't change how other buildings look in the window unless they share the same bug. Check them all (every
  building type at its first and last picture, plus merged ones) and list any others that were off.
- Check with screenshots of the window for each hero at several levels, on desktop and phone sizes.

All three changes are player-visible: ship them as a new patch version (0.15.4), with `src/patchNotes.js` (items 1 and 2
under Changes, item 3 under Bug Fixes), `CHANGELOG.md`, the version bump and the tests, per CLAUDE.md.

## 4. RV Lab: the "locked path" note overflows the perk card (added later the same day)

Brady's screenshot (RV Lab, Litman Mortar, Path C, Earthshaker Tier 5, "Earthquake"): the grey note "Your Litman
Mortars are locked to Path A. Reset the path to switch." (`src/objects/AbilityWindow.js` line ~508, `detail.note`)
is drawn as a box that isn't centered in the card (its left and right edges don't line up with the card's), and it
runs over the card's bottom border, so it sits on top of the frame just above the "Reset path" button.

- The note must sit fully inside the card, centered, with the same side margins as the card text, and clear of the
  card's bottom border and the Reset path button. Wrap or shrink its text if needed.
- **Brady also asked that there be no other overflow:** check every RV Lab detail-card state (each building type and
  path, every tier, the states available / taken / locked / maxed / can't afford, with and without a note, the longest
  perk names and descriptions) on desktop and at phone size, and fix any text or box that spills out of its card or
  window.
- Bug Fixes section of the v0.15.4 What's New.

## 5. The building Info panel uses the upgrade window's look (added later the same day)

Brady wants the Info panel for every building (the side panel at the top right with the **Info / Stats / Hero** tabs,
`src/scenes/UIScene.js` `buildInfo` / `refreshInfo`, `INFO_W` 440) to use the **same health bar, stat bars, text
styles and UI pictures** as the upgrade confirmation window (`src/objects/PurchasePreview.js`: `drawShowcase`,
`drawStatBars`, the `ui_stat_<kind>` icons, `drawFacts`), so everything looks uniform.

Brady's choices:
- **Restyle the side panel; don't replace it.** It stays a side panel at the top right, in the same place, and the
  village stays visible. Inside it, use the upgrade window's parts: the building picture on the same grass tile
  (scaled to the panel), the same health bar and stat bars with the same icons, and the same fonts and fact-row style.
  Reuse or parameterize the PurchasePreview helpers rather than drawing look-alikes, so the two can't drift apart.
- **All tabs:** Info, Stats and Hero. Every building type: defenses, walls, Bitcoin Mines, Shake Collectors, storages,
  the Village Hall, the RV Lab, the Fuel Station, the DJ, the three hero altars, and merged buildings.
- Keep everything the panel does now: the Upgrade / ability / Repair / Collect buttons and what they do, live updates
  (health during a wave, collection amounts, hero recovery), how the panel steps aside for the ability bar, the
  guide and the hotbar (`placeInfoPanel`), and phone/touch sizes. Only the look changes.
- No text or bar may spill out of the panel (Brady's "no overflow" rule from item 4 applies here too).
- Under Changes in the v0.15.4 What's New and CHANGELOG.

## 6. One device at a time per account (added 2026-11-27, late)

A player must not have the same account (and so the same village) open on two devices at once. Today a player can
open their village on a phone and a computer and do different things on each, and the two saves overwrite each other.

Coordinator's default (Brady may still change it): **the newest login wins**, as in Clash of Clans. When the account
opens on a second device, the first device is disconnected. It shows a message such as "Your village was opened on
another device", with a Reload button, and it can no longer save. Guest/local play is not affected.

- **The server must enforce it**, not only the screen: a stale device must not be able to overwrite the save (for
  example, an active-session id stored with the profile/base, checked by the save write via RLS, an RPC or a
  revision check, plus a periodic or realtime check so the old device notices quickly). Write it as a new
  `supabase/migration-2026-11-28-single-session.sql`, and add it to `supabase/schema.sql`.
- **The pushed code must be safe before the migration runs:** if the new column or function isn't there yet, the game
  works exactly as today (the feature is off) and doesn't error. Brady runs the migration after the push.
- The local backend (`src/net/localBackend.js`) and the tests must cover it: a second session takes over, the first
  is told and blocked from saving, and a reload on the first device takes the session back.
- Under New Features in the What's New and CHANGELOG (with a **Database:** line naming the migration).

## 7. The "logged in on another device" message in the game's style

The message from item 6 uses the game's own window style (drawWindow, the Lilita One title, the game's buttons and
colors, like the other confirmation windows), not browser alerts or plain text.

## 8. The "turn your phone sideways" screen in the game's style

The rotate prompt in `index.html` (`#rotate`, shown on phones held upright) should look like the rest of the game:
the game's font (Lilita One), its colors, window frame and button styling, and the existing phone-turn animation kept.
It is plain HTML/CSS shown before Phaser can draw, so match the look with CSS (the font file in public/assets/fonts,
the window colors from src/config.js or uiDraw). Check it at phone portrait sizes. Under Changes.

## 9. Purchase buttons: no green when you can't afford it

Today the Upgrade / Repair / Rebuild buttons (the Info panel and the quick bar, `COLORS.buttonGood`) and other buy
buttons are always green, so they look affordable even when the player is short.

Coordinator's recommendation, which Brady may still change: **make the color follow affordability.** The button is
green only when the player has enough of every currency it costs (and nothing else blocks it). When the player is
short, it becomes the neutral grey/dark button and the missing amount turns red, the same way the upgrade
confirmation window already shows a short cost. It updates live as gold/Bitcoin and Shakes change. This works better
than an always-neutral color: the player sees at a glance what they can buy now, and it matches the confirmation
window. Apply it to every purchase button that shows a price (Info panel, quick bar, shop cards, the RV Lab, the
Fuel Station, hero upgrades, merge). Under Changes.
