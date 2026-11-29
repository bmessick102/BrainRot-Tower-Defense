# Live demo checklist

The checklist for the live application demonstration in the final presentation (deck slide 9, "Live demo"). The demo is
played on the live site with the team's real account, **Kebahon**. Every member presents; the presenter split is decided by
the team and is not written here. The deck's speaker notes are written by section, so whoever presents a section can use them.

- **Live site:** https://bmessick102.github.io/BrainRot-Tower-Defense/
- **Version to expect:** v0.15.10 (bottom-left corner of the title screen; the live site also shows the commit it was built from).
- **Deck:** `docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx` (copy in `submission/`). The deck has no video: the trailer is played from YouTube in a browser tab before the deck is opened (link: https://youtu.be/sTuB2ytAs3c), with the local file `submission/iBTD_Trailer.mp4` as the offline backup.
- The Kebahon password is never written in this file, the deck or any chat. Brady gives it to the presenter in person.

## 1. Pre-demo setup (before class)

| Done | Step |
| --- | --- |
| [ ] | Charge the demo laptop fully and bring its charger. Turn off sleep and screen saver for the session; close chat apps and turn on Do Not Disturb so no pop-ups appear on the projector. |
| [ ] | Open the live URL in Chrome or Edge, in a normal (not private) window, and **log in as Kebahon before class**. Logging in on this laptop also makes it the device that **Play Offline** opens if the server can't be reached later (see the backup plan). |
| [ ] | One device at a time is live: logging in as Kebahon anywhere else (a phone, another laptop) signs this laptop out of saving ("Your village was opened on another device"). Nobody else logs in as Kebahon during the presentation. If it happens anyway, press **Reload** on the demo laptop to take the account back. |
| [ ] | Check the version in the bottom-left corner of the title screen: it reads v0.15.10 (or newer if the team has shipped a later patch; then update this file and the deck). |
| [ ] | Check that the demo village has what the script needs: an RV Lab (Village Hall 4 or higher), a Fuel Station, at least one hero altar, Bitcoin and Shakes enough for one upgrade, one perk and one spell, and ideally a Level 10 defense for the Merge window. If something is missing, build or save up for it before class. |
| [ ] | Browser zoom at 100% (Ctrl+0), then press the game's full-screen button (top right of the title screen) or F11 so the game fills the projector. Check the whole game is visible at the projector's resolution. |
| [ ] | Sound: test the laptop's audio on the room's speakers before class (the startup jingle and effects). Set Music and Effects in Settings to a level that doesn't drown out the presenter (for example Music 30%, Effects 70%). If the room has no audio, the demo still works muted. |
| [ ] | If Chrome shows "Tap to start" (it blocks page sound after a refresh), tap once; that is expected, not a bug. |
| [ ] | Keep the deck open in PowerPoint in a second window, on the "Live demo" slide, so switching back and forth is one Alt+Tab. |
| [ ] | Have the backup ready (section 3): the recorded clips and screenshots on the laptop's desktop, and a local copy of the game that runs without the internet. |

## 2. Demo script (matches deck slide 9)

Click by click. No step depends on a timer; skip a step if it is slow and move on. Step 0 comes before the deck is
opened; steps 1 to 10 are the ten steps on slide 9.

| No. | Do this | Say / show |
| --- | --- | --- |
| 0 | (Before opening the deck.) Play the trailer from YouTube in a browser tab (https://youtu.be/sTuB2ytAs3c), with the sound on the room's speakers; let it run to the end, then open the deck. If it doesn't play, play the local file `submission/iBTD_Trailer.mp4`. | The game in action: the village, upgrades, heroes, spells and the meme enemies. |
| 1 | Show the live site in the browser. Point at the version in the bottom-left corner. If "Tap to start" shows, tap once. | It is the real, deployed game: every push to main is tested, built and published. |
| 2 | Kebahon is signed in (top left). Open **What's New**, show the v0.15 tab and page once, then close it. | Every release has player-facing notes; the final sprint's changes are here. |
| 3 | Press **Start Game**. In the village, select a Bitcoin Mine and press **Collect All** (or tap a mine's coin icon). | The economy: mines fill, you collect, storage holds it. |
| 4 | Select a building and press **Upgrade**: the Upgrade window shows the next level's picture, what it adds and its price. Buy it. | New in v0.15: see the next level before you pay. Green buttons mean you can afford it. |
| 5 | Select the **RV Lab**, press **Research**, pick a defense and research one perk (confirm). | Research applies to every building of that type at once. |
| 6 | Select the **Fuel Station**, press **Brew**, brew one spell. | Spells are cast from the hotbar during a wave. |
| 7 | Press **Start Wave**, then **Start Now**. Press the speed button (1x, 2x, 4x). Cast the spell from the hotbar onto the enemies, and use a hero ability (Brisket Feast, Encore Cloak or Arcane Aegis, whichever is on the hotbar). | Waves start only when you are ready; heroes and spells change the fight. |
| 8 | Let the wave end: show the cleared banner with its stars, and that destroyed buildings come back for free. | You can lose a fight but never your village. |
| 9 | (If the village has a Level 10 defense: select it and open **Merge** to show the Merge window, then close it without merging.) Press Esc (or the pause button) and press **Save and Quit**. | The village is saved online. |
| 10 | On the title screen open **Leaderboard**, press **Profile** on a player, then **Visit** one of their villages. Press **Back**, then switch back to the deck. | Online: leagues, the leaderboard, player cards and village visits. |

## 3. Backup plan

Decide the fallback quickly: if a step fails twice, move to the next backup instead of debugging in front of the class.

| Problem | What to do |
| --- | --- |
| A step is slow or a window doesn't open | Skip that step and continue the script. Mention what it would have shown. |
| The room network is down or very slow | Try a phone hotspot first. If the game can't reach the server at launch, the login screen offers **Retry** and **Play Offline**: Play Offline opens Kebahon's village from this laptop's copy (that is why we log in on this laptop before class). Offline, the leaderboard, visits and new villages are unavailable: skip step 10. |
| Supabase (the online service) is down | Same as above: Play Offline. Note: if the "I'm human" check can't load, the login screen may show "Couldn't load the I'm human check" instead of Play Offline (seen in Phase 3 testing); then use the local copy below. |
| Nothing online works | Run the local copy: in the project folder, `npm run dev`, then open `http://localhost:5173/BrainRot-Tower-Defense/?backend=local`. This keeps accounts and villages in the browser only, so prepare a test account and village in it before class (it is not Kebahon's real village; say so). |
| The laptop or projector fails | Present from the deck and play the **recorded clips** (the trailer in the deck, plus short screen recordings of the demo steps made during the rehearsal) and the **screenshots** in the deck. |
| Someone else logs in as Kebahon | The demo laptop shows "Your village was opened on another device". Press **Reload** to take the account back, then continue. |

## 4. Rehearsal checklist

| Done | Item |
| --- | --- |
| [ ] | Run the whole demo script once on the live site as Kebahon, on the demo laptop, with the projector or an external screen if possible. |
| [ ] | Every member presents a part: agree who presents which deck section and who drives the demo, and practise the hand-overs. |
| [ ] | Record short screen clips of each demo step during the rehearsal (Windows: Win+Alt+R with the Xbox Game Bar, or any screen recorder) and keep them on the laptop's desktop for the backup plan. |
| [ ] | Rehearse the backup once: start the game with the network off (Play Offline), and start the local copy (`npm run dev`). |
| [ ] | Keep the demo short and visual: show, don't read the slides. Note which steps can be dropped if the presentation runs long. |
| [ ] | After the rehearsal, put the demo village back in a good state (Bitcoin and Shakes for the upgrade, perk and spell; a wave not in progress) and Save and Quit. |
| [ ] | Check the YouTube trailer (https://youtu.be/sTuB2ytAs3c) plays with sound on the demo laptop, that the local backup `submission/iBTD_Trailer.mp4` plays, and that the last slide's QR code opens the live site on a phone. |
| [ ] | On the day: log in as Kebahon on the demo laptop before class, run section 1 again, and keep this sheet open. |
