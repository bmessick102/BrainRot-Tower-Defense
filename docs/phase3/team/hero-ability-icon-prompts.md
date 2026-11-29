# Hero ability "ready" icon prompts (redesign)

Prompts for redesigned ability icons for the three heroes (and DJ Babyface's Drop the Beat, which shares the same
hotbar). They use the same style as the merged buildings' ability icons and the new enemy ability icons. Each icon
appears in the ability hotbar during waves and floats over the hero (or the DJ booth) while the ability is ready.

Save each as a transparent PNG with the **same file name as today's icon**. Drop it in the project folder, and it
replaces the old one in `art-source/ui/` and `public/assets/images/ui/` with no code change. (Today's are 1254x1254;
any square size of 1024 or more works.)

**Shared style (append to every prompt):**
> Game ability icon in a polished mobile strategy game style. One bold object filling the frame, chunky
> cartoon shapes, thick dark outlines, glossy highlights and soft shading, saturated colors, small motion
> streaks or sparkles for energy. Transparent background, no frame, no border, no circle, no text, no letters,
> no numbers. Square 1024x1024, centered, readable at 48 px.

| # | Hero | Ability (as in game) | File name |
| --- | --- | --- | --- |
| 1 | Brisket King | **Brisket Feast:** once per wave, +40% health, +50% damage and +40% speed for 6 s, and a slam (2x his hit, 1 s stun) on ground enemies within 1.5 tiles | `ui_feast_ready.png` |
| 2 | Hatsune Queen | **Encore Cloak:** once per wave, she vanishes in music notes for 4 s (enemies lose her), her bolts deal +150% and pierce 2 enemies, and she heals 30% | `ui_encore_ready.png` |
| 3 | Locklair Mage | **Arcane Aegis:** once per wave, every building inside his aura, his own statue too, can't be damaged for a few seconds | `ui_aegis_ready.png` |
| 4 | DJ Babyface (optional) | **Drop the Beat:** when the hype meter fills from defeated enemies, the drop boosts gnomes and nearby defenses | `ui_beat_ready.png` |

## Prompts

1. **Brisket Feast: `ui_feast_ready.png`.** A thick, juicy sliced brisket on a wooden carving board, topped by
   a small golden king's crown with red gems, steam rising, with a bright orange shockwave ring slamming out across
   the ground beneath the board and a few red "power-up" upward streaks. Warm browns, gold and fiery orange.

2. **Encore Cloak: `ui_encore_ready.png`.** A flowing teal-and-cyan idol's hooded cloak swirling into a
   spiral of glowing pink and cyan music notes, its lower edge dissolving into sparkles as if vanishing. A
   single bright crossbow bolt with a pink energy trail pierces through the swirl. Teal, hot pink and white
   sparkles.

3. **Arcane Aegis: `ui_aegis_ready.png`.** A glowing violet magic dome made of hexagon panels covering a small
   stone tower, with a golden shield crest emblazoned with a purple gem in front of the dome, and arcane runes
   circling its base. Rich purple, gold and soft lilac light.

4. **Drop the Beat (optional): `ui_beat_ready.png`.** A mirrored disco ball shaped like a grenade with a gold
   pull ring, bursting with neon equalizer bars and music notes, with a bass-drop shockwave ring around it. Neon
   pink, cyan, lime and purple.
