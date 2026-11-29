# Italian Brainrot Tower Defense: manual test checklist

Version under test: v0.15.10 (the live site once it is deployed; check the version number in the bottom-left corner of every screen). Live site: https://bmessick102.github.io/BrainRot-Tower-Defense/

**To be run by the team** (Nathan DiCarlo, Testing, and anyone helping). Nothing in this checklist has been run yet: every Pass / Fail box is empty. An automated agent already walked many of these paths in a development browser (see [TEST_SUMMARY.md](TEST_SUMMARY.md)); that is not a substitute for running them here, on the live site, with the real account and a real phone.

| Tester name | |
| --- | --- |
| Date | |
| Device (model) | |
| Browser and version | |
| Screen size or orientation notes | |
| Sound on or off | |

## How to use this sheet

Run the groups in order. Write **Pass** or **Fail** in the Pass / Fail box. For every Fail, write what you saw in Notes (and take a screenshot if you can). Use the real demo account **Kebahon** for the live-site groups (ask Brady for the password; never write it on this sheet). Groups K to M need a second device or a phone. Do not edit the live account's villages more than the tests need: use a spare village for destructive tests (waves, merges, Remove All).

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| 0.1 | Before you start, write down the version shown bottom-left | It reads v0.15.10 | | |

## A. Startup and the title screen (FS-06)

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| A1 | Open the live URL in a fresh tab (first load) with sound allowed | Loading screen, then the connecting screen with animated dots, then the main menu (or the login screen when signed out). It never hangs | | |
| A2 | Refresh the page (F5) | Chrome may block page sound: if it does, "Tap to start" (or "Click to start") appears, and one tap reaches the menu. The connecting screen never hangs | | |
| A3 | On a phone, open the site and tap once when "Tap to start" shows | The jingle plays after the tap and the menu opens | | |
| A4 | Settings, drag Music to 0, refresh | The menu is reached with no sound and no hang | | |
| A5 | Watch the connecting message | The dots cycle . .. ... and the message does not change width | | |
| A5b | Press Start Game and watch "Opening…" (and "Loading village…" if it shows) | The dots cycle . .. ... the same way (v0.15.5); the word does not move | | |
| A6 | Look at the title screen | Title art, Start Game, Villages, Leaderboard, How to Play, Settings, What's New, Log Out, full-screen button, version number | | |
| A7 | Listen to the startup jingle on a first load with sound on (v0.15.8) | The new, clearer jingle (about 4 s) plays to its end and is not cut off; the menu opens about a second after it | | |

## B. Sign up and log in

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| B1 | Log Out, then press Log In with both fields empty | A message asks for the email, no crash | | |
| B2 | Log In with a wrong password for Kebahon's email | "Wrong email or password"; after several fast tries a "too many tries, wait" message | | |
| B3 | Log In as Kebahon | The menu opens, "Signed in as Kebahon" shows top left | | |
| B4 | Sign Up tab: try a 2-character name, a name with a space, a 17-character name, a name with an emoji | Each is refused with the username rule (3-16 letters, numbers or _) | | |
| B5 | Sign Up: password shorter than 8, a password with no number, a password with no letter, two different confirm passwords | Each is refused with a clear message | | |
| B6 | Sign Up with a bad email (no @) | "That email address doesn't look right" | | |
| B7 | Sign Up with a name that already exists (different capitals) | "That username is taken" | | |
| B8 | Create a spare test account only if Brady agrees (confirm-email flow) | The "check your email" message shows; the link finishes sign-up | | |
| B8b | On a new account with no village yet (the spare test account of B8, or the test backend), press Start Game (v0.15.8) | "Your First Village" suggests "<username>'s Village" when it fits in 20 characters, otherwise "Home Village"; never a cut-off word like "BrainrotBoss's Villa" | | |
| B9 | Log In, close the tab, reopen the site | Still signed in (saved login) | | |
| B10 | Use the "I'm human" check on Log In | It appears and the login works after it is ticked | | |

## C. Villages and the village screen

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| C1 | Start Game on a new account (or Create a village) | "Your First Village" window with a name; Create & Play opens the village with the tutorial guide | | |
| C2 | Create a village with an empty name, then with a 30-character name, then with symbols | Empty gets "Village N"; long names are cut to 20 characters; symbols show without breaking the layout | | |
| C3 | Villages window: create up to 5 villages | A 6th is refused with a message | | |
| C4 | Rename and delete a spare village | Both work and the list updates | | |
| C5 | Switch to another village and back | Each keeps its own buildings and wave | | |
| C6 | Pan the map (drag), zoom (scroll or pinch), use the on-screen full-screen button | All work; no black areas inside the map | | |
| C7 | Follow the tutorial: click the ruined Village Hall, Rebuild, open the shop, place a building | Each guide step advances; "Skip tutorial" works | | |

## D. Shop, building and upgrading

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| D1 | Open the Shop, page through every tab (Defenses, Traps, Economy, Heroes, Walls) | Every card shows a picture, price and "Built x/y"; locked cards say which Village Hall is needed | | |
| D2 | Place a building by clicking a card and then the map | It appears, Bitcoin is spent, the card count updates | | |
| D3 | Try to place on an occupied tile, off the map, and beyond the limit | Refused (invalid sound or "Limit reached"), no Bitcoin spent | | |
| D4 | Click a building, press Upgrade | The upgrade window shows the next-level picture, stats and price | | |
| D5 | Press the green confirm button quickly several times | Charged once, one level gained | | |
| D6 | Open an upgrade with too little Bitcoin | The Upgrade button in the quick bar and Info is light grey (v0.15.5; it was dark grey in v0.15.4) and the missing amount is red and readable; it still lights up under the mouse and opens the upgrade window; it turns green by itself when you can afford it | | |
| D7 | Upgrade the Village Hall | The window lists every building it unlocks; new buildings appear in the shop | | |
| D8 | Select a building, press Info, then Stats | The picture sits on a grass tile, stat bars and fact rows look like the upgrade window (v0.15.4), nothing runs outside the panel | | |
| D9 | Select a hero altar (Brisket King, Hatsune Queen, Locklair Mage) and open its upgrade window | The altar is centered on the tile at a sensible size (v0.15.4) | | |
| D10 | Select a Bitcoin Mine when it shows a coin; press Info, Collect all | Bitcoin from every mine is added; with only some room it fills up to the room and the rest stays in the mines | | |
| D11 | Fill your Bitcoin storage to the top, then tap a mine showing its coin (v0.15.7) | "Bitcoin storage full!" shows over the mine with the invalid sound; nothing is collected; the mine still opens; in Info, Collect all is grey and says "Bitcoin storage full" | | |
| D12 | Spend some Bitcoin with that Info open | Collect all turns green by itself and collects up to the room | | |
| D13 | The same with Shakes at their cap and a Shake Collector showing its Shake (v0.15.7) | "Shake storage full!", the invalid sound, nothing collected, Collect all grey until you spend Shakes | | |

## E. Edit Mode (v0.15.4 row)

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| E1 | Press the Edit button (bottom right) | One row of controls sits just above the building bar: Shift (four arrows), Select Row, Remove All, Cancel, Save; a slim hint line above | | |
| E2 | Pick up a building | Put Back, Store in Hotbar and Place (touch) appear in the same row, centered | | |
| E3 | Move a building, press Save; reload the page | The new layout is kept | | |
| E4 | Press Cancel after moving something | The layout goes back to how it was | | |
| E5 | Use each Shift arrow on a group of buildings | Each moves along its own diagonal | | |
| E6 | Select Row on a wall, drag walls to draw a line | Works; walls that touch join up | | |
| E7 | Open Edit while the guide bubble is showing | The row rises above the bubble; nothing overlaps the Edit button | | |
| E8 | During a wave, try the Shop and Edit | Both are locked | | |

## F. Waves, speed and the Retry flow

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| F1 | Press Start Wave | A 30 s countdown, red "!" markers at the entrances, banner | | |
| F2 | Press Cancel during the countdown | Back to waiting, same wave number | | |
| F3 | Start Wave, then Start Now | The wave attacks; enemies walk in and towers fire | | |
| F4 | Press the round speed button during a wave: 1x, 2x, 4x, 1x | The label and speed change; the choice is kept for later waves | | |
| F5 | Beat a wave | Cleared banner, stars, destroyed buildings rebuilt free, the game saves | | |
| F6 | Fight a themed wave and a new-enemy wave | The wave pill shows the theme or "New: ..." and enemies match | | |
| F7 | Reach a Boss Wave (every 10th wave without a new-enemy debut) | Boss banner and a boss enemy appear; a Village Hall that falls shows Defeat | | |
| F8 | On Defeat, press Retry | The village returns to how it was before the wave | | |
| F9 | Play through a night (day and night cycle) | Night banner; enemies are restless; loot +25% | | |
| F10 | Keep the game open for 5 minutes in a long wave | No freeze or crash | | |

## G. Heroes, spells and the Fuel Station

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| G1 | Build and rebuild a hero altar, open the Hero tab | Status, level, health and abilities show | | |
| G2 | In a wave, use a hero ability from the hotbar (key F or G) | The ability fires with its effect and cooldown | | |
| G3 | A hero knocked out is recovered after the wave | Recovery works at 1x, 2x and 4x | | |
| G4 | Click the Fuel Station, Brew Spells, brew a spell | It uses Shakes and appears on the hotbar | | |
| G5 | Cast a brewed spell in a wave (click the slot, then the map) | The effect shows where you clicked | | |
| G6 | Run the Fuel Station guide as a new player | The steps advance and the guide sound plays at once | | |
| G7 | Use the Hatsune Queen's Encore Cloak in a wave; also tap her and her altar (v0.15.8) | Encore Cloak plays its new sound (once, not doubled if pressed fast); tapping her or her altar sounds as before | | |
| G8 | In a wave with the heroes and DJ Babyface ready, look at the ability bar and over the heroes and the DJ booth; then use each (v0.15.9) | The new Feast, Encore, Aegis and Drop the Beat pictures show, crisp; used ones grey out; the How to Play enemy pages show each enemy's own ability icon | | |
| G9 | In a wave with the Locklair Mage awake, look over his statue; use Arcane Aegis (v0.15.10) | The Aegis icon bobs over him (above his health bar, like the icons over the King and the Queen) while it's ready, and goes away while Aegis lasts and once it's used; it never shows asleep, knocked out or between waves | | |

## H. RV Lab, merging and achievements

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| H1 | Open the RV Lab, Research, pick a perk, confirm | Shakes are spent, the perk is applied, the path locks | | |
| H2 | Look at a locked perk card on desktop and phone | The locked-path note sits inside the card, clear of the border and the Reset path button (v0.15.4) | | |
| H3 | Reset path | Costs Shakes and unlocks the path | | |
| H4 | Max a defense, press Merge | The merge window shows the merged building, stats, ability and price; with too little money it names what is missing | | |
| H5 | Confirm the merge and tap the second copy on the map | One merged building remains; the Info panel marks it Merged | | |
| H6 | Open Profile (top left), Achievements; claim one | The reward is added, the badge count drops, claim persists after reload (FS-04) | | |
| H7 | Earn a village achievement, log out and in on another browser | The achievement is still there (saved online) | | |

## I. Saving, reloading and the What's New window

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| I1 | Build something, wait 5 seconds, refresh | The change is still there | | |
| I2 | Pause, Save (the "Saving…" dots move), then Save and Quit (v0.15.5: the button was "Quit to Title") and Start Game | The label fits its button; the same village returns | | |
| I3 | Open What's New | v0.15 tab opens first; page through every page and tab; no text runs outside its row | | |
| I4 | Open How to Play and every tab | All six tabs read correctly; Back returns | | |
| I4b | How to Play, Enemies: open every enemy (v0.15.8) | The 16 special enemies show a "Special ability" row (an icon in a gold box, the ability's name and what it does) like a merged defense's; the plain troops have none; nothing overlaps or runs off the page, also on a phone | | |
| I5 | Open Settings, Credits | Brady reads "Creator: concept and design / Front-end and back-end design / Building and enemy ideas", Robert "Gameplay ideas, playtesting and balancing", Cole "Game art, sound effects, UI/UX", Nathan "Testing and business analysis (Jira)" (v0.15.5); nobody is missing and nothing overlaps | | |

## J. Settings, sound and graphics

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| J1 | Move the Music and Effects sliders | Volume changes live; 0% is silent | | |
| J2 | Choose Low graphics, then High, then Auto | The choice is kept after a refresh; Low shows fewer effects | | |
| J3 | Let a slow device run a wave | Auto may switch to Low and says so | | |
| J4 | Mute the browser tab | The game keeps running | | |

## K. Live-site demo path (FS-05), run as Kebahon

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| K1 | Open the site, tap to start, wait on the connecting screen | Reaches the Log In screen or the menu | | |
| K2 | Log In as Kebahon | Signed in, village list shows | | |
| K3 | Start Game and load the demo village | The village loads with its buildings | | |
| K4 | Build one building | It appears and saves | | |
| K5 | Upgrade a building through the new window | Level goes up | | |
| K6 | Start Wave, Start Now, watch it end | Wave clears, banner shows | | |
| K7 | Use a hero ability in the wave | Works | | |
| K8 | Open the Merge window on a max-level defense | The window opens | | |
| K9 | Save, refresh, return to the village | Same state | | |
| K10 | Visit another player's village (see group L) | The visit scene opens and returns | | |

## L. Online features: leaderboard, villages of others, Find Players

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| L1 | Open Leaderboard | Rows load with usernames, waves and league badges | | |
| L2 | Look for villages with Village Hall above 15 (FS-04) | Real levels 16-20 show, not capped at 15 | | |
| L3 | Press Visit or Profile on a leaderboard row | The player card opens | | |
| L4 | Visit that player's village | You see their village with range circles; sound works; you can leave | | |
| L5 | Settings, Find Players, search a name | Matching players are listed | | |
| L5b | Visit a village whose name starts with its owner's name (for example "Kebahon's Village") and one that doesn't (v0.15.7) | The title shows the owner once ("Kebahon's Village") or owner plus name ("Kebahon's Farm"); long names fit | | |
| L6 | Turn "Let others view my villages" Off, then ask another player to visit | The other player cannot view your villages (write down what they see); turn it back On | | |

## M. One device at a time (FS-18, needs two real devices)

Run this only after Brady has run supabase/migration-2026-11-28-single-session.sql on the live database.

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| M1 | Log in as the same account on device 1 and open a village | It plays normally | | |
| M2 | Log in as that account on device 2 | Device 2 plays normally | | |
| M3 | Within about 15 seconds watch device 1 (or bring its tab back into view) | The notice "Your village was opened on another device" appears in the game's window style with a Reload button | | |
| M4 | Try to build on device 1 behind the notice | Nothing saves; device 2's village is not changed | | |
| M5 | Press Reload on device 1 | It logs in again and takes the account back; device 2 now shows the notice | | |
| M6 | Open two tabs of the same browser | They share one device and do not push each other out | | |
| M7 | Before the migration is run (if you can test earlier) | The game works exactly as before and shows no notice | | |
| M8 | (After Brady has also run supabase/migration-2026-11-29-single-session-villages.sql.) Log in on device 2, then on device 1 (before its notice shows) open Villages and make a new village | Refused: device 1 shows "Your village was opened on another device"; device 2's village list has no new village | | |
| M9 | Same as M8, but delete a spare village on device 1 | Refused the same way; the village is still there on device 2 | | |
| M10 | On the device that has the account (device 2), make and then delete a spare village | Both work as before | | |

## N. Phone: landscape and portrait (real phone)

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| N1 | Open the site on the phone in portrait | The "Turn your phone" window in the game's style, with the app icon and the turning phone button, fits the screen | | |
| N2 | Rotate to landscape | The game appears and plays | | |
| N3 | Rotate back to portrait in the village | The game pauses behind the turn screen; rotating back lets you resume | | |
| N4 | Tap through the title buttons | Every button is easy to hit | | |
| N5 | Tap a building, use the quick bar, open Info | Panel fits the screen, nothing overlaps | | |
| N6 | Pinch to zoom and drag to pan | Smooth; no accidental placing | | |
| N7 | Edit Mode on the phone: pick up, Place, Rotate, Save | The row is one line and every button is tappable | | |
| N8 | Open RV Lab, Fuel Station, Merge and upgrade windows | Everything fits; no text outside its box | | |
| N9 | Play one wave at 2x | Plays smoothly or Auto switches to Low | | |
| N10 | Add to Home Screen (iOS or Android) and open it | Opens full screen and plays | | |

## O. Edge cases

| No. | Steps | Expected result | Pass / Fail | Notes |
| --- | --- | --- | --- | --- |
| O1 | Turn Wi-Fi off, then open the site on a device that was signed in before | "Retry" and "Play Offline" appear; Play Offline opens the last village; nothing is sent | | |
| O2 | Turn Wi-Fi off in the middle of a game | The game keeps playing; when it is back, progress syncs | | |
| O3 | Log In with no network | A clear message, no freeze | | |
| O4 | Click the same button very fast ten times (Upgrade confirm, Start Wave, Collect all) | One action only; no crash or double charge | | |
| O5 | Resize the browser window from small to large and back | The game scales; no scrollbars; no part is cut off | | |
| O6 | Press Esc on every window | Only the top window closes | | |
| O7 | Open the site in two windows of the same browser | The second shows a notice that the village is open in another tab, and does not overwrite | | |
| O8 | (Brady, on a spare test account only.) In the Supabase SQL editor make one spare village's save unreadable, for example `{}`; then open that village in the game | A "Village Can't Be Opened" window says the save couldn't be read, was kept safe and nothing changed, with Reload and Start Fresh; closing it leaves the title screen caption "save can't be read · kept safe"; the database row is unchanged (v0.15.5) | | |
| O9 | Same village: Start Fresh, then Cancel on "Start Over?"; then Start Fresh and Start Over | Cancel changes nothing; Start Over opens a new village there and only then is the old save replaced | | |

## Summary

| Item | Result |
| --- | --- |
| Total tests run | |
| Passed | |
| Failed | |
| Blocked or not run | |
| Tester signature | |
