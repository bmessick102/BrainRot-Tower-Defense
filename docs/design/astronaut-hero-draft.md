# Captain Case-O (astronaut hero): draft spec

**Status:** idea stage (December 9, 2026). Not scheduled; planned after v0.17 ships. Name (Brady): **Captain
Case-O** (suggested key `caseo`: `CONFIG.caseoAltar`, art `hero_caseo*`, `bld_caseoAltar_lv1-5`). The numbers are starting points to check by simulation before any build, as was done
for the other heroes; nothing here is in the game yet.

## Role

The three heroes cover a melee tank (the Brisket King), a ranged single-target shooter (the Hatsune Queen) and a
stationary protector (the Locklair Mage). Nobody controls crowds and nobody flies. The astronaut does both, and he fits
the Space waves.

- **Unlock:** Village Hall 15 (the hall kept free for a 4th hero). 20 levels, a perk tree in the RV Lab (Defenses tab)
  and Overdrive at Level 20, like the other heroes.
- **Movement:** he hovers on a jetpack, the only hero who flies. He crosses walls and patrols near his altar like the
  others. Drawn lifted off the ground with a shadow under him, like flyers.
- **Attack (changed December 10, Brady): a minigun**, not a ray gun. It hits ground and air, spins up to fire faster
  the longer he keeps shooting, and overheats if he fires too long. Details in the next section.

## Weapon: the minigun

The numbers are starting points for the simulations, like the rest of this spec.

**Bullets.** One target at a time, ground or air, range 5 tiles (the Queen's). Every bullet hits (no misses, so the
simulations stay steady); no piercing. Each bullet draws a short yellow-orange tracer from the barrels.

**Spin-up (fire rate build-up).**
- A *spin* value from 0 to 1 rises while he has a target in range: 0 to 1 in **2.5 s**.
- Fire rate = **2 shots/s at spin 0, up to 10 shots/s at full spin** (straight line in between).
- With no target, the spin winds down at 0.5 a second (full to stopped in 2 s), so a short gap between enemies keeps
  most of the speed. Switching targets doesn't reset it.
- Damage per bullet is set so full-spin damage per second is about 1.6x the Hatsune Queen's at the same level and
  the spin-0 rate about a third of hers: weak against a lone fast enemy, the strongest single shooter against a
  steady stream. Tuned with the Final Siege simulations.

**Overheat.**
- *Heat* from 0 to 100: **+1 per bullet**. From a cold start that is about 11 s of nonstop fire (2.5 s spinning up,
  then about 8.5 s at full speed).
- He cools at **20 heat a second** whenever he hasn't fired for 0.5 s (5 s from full to cold), so short pauses
  between enemies let him keep going.
- At 100 he **overheats**: he stops firing for **3 s**, the barrels glow red and vent steam, and the overheat sound
  plays. Then heat is 0 and the spin starts again from 0 (he has to spin up again).
- **Zero-G vents the gun:** casting it sets his heat to 0 (the spin is kept). The player gets a reason to time the
  ability, and his hands-off power stays lower than his played power (the Siege lesson from the hall perks).
- Game time, so 2x and 4x wave speed work the same.

**What players see.**
- A thin **heat bar** under his health bar, shown only when heat is above 0: yellow, then orange, then red, blinking
  above 80%. While he's overheated it's red and drains over the 3 s, with steam puffs from the barrels.
- His attack picture while firing, his idle picture otherwise (both hold the minigun).
- The firing sound loops while he fires: its speed follows the spin (about 0.8x at spin 0, 1.15x at full spin), and it
  fades out within 0.15 s when he stops or overheats.

## Active ability: Zero-G

Once per wave, from the ability hotbar like the other heroes' abilities.

- Every non-boss enemy within about 3 tiles floats off the ground for about 3 s: it can't move or attack and takes +25%
  damage. Bosses are only slowed.
- It interrupts abilities: a floating Steve's Level Up timer restarts, and a floating Rizzler's Dazzle timer restarts.
- **Effect (Brady): a cylinder, not a dome.** Spell zones are glassy half-spheres (`src/domeFx.js`); Zero-G must look
  different so players can tell a hero ability from a spell at a glance. It is a vertical column of violet
  anti-gravity light standing on the ability's ground ring:
  - a glowing ground ellipse (the 3-tile radius) and a matching top ellipse straight above it, joined by two vertical
    side edges: an upright cylinder in the iso view;
  - the side walls filled with a faint violet glow, strongest near the ground and fading toward the top;
  - thin bright rings that slide up the column on a loop, so the lift reads as motion;
  - small debris and sparkles drifting upward inside it, along with the lifted enemies;
  - it rises out of the ground when cast and drops back down and fades when the float ends.
  Colors: the effect color it gets in `src/effectColors.js` (a violet distinct from Rage purple and Hacked violet).

## Perk tree (3 paths x 5 tiers)

| Path | What it does |
| --- | --- |
| **Heavy Gunner** (was Ray Gunner) | 1 Hollow Points: +20% damage per bullet. 2 Quick Spool: spins up in 1.5 s instead of 2.5, and winds down half as fast. 3 Heat Sinks: overheats at 150 heat instead of 100 and cools 50% faster. 4 Red Hot: above 60% heat his bullets deal +30% damage (red tracers). 5 Meltdown: overheating vents a blast that hits every enemy within 2 tiles, and he's back in 1.5 s instead of 3. |
| **Gravity Well** | 1 Wider Field: Zero-G reaches 1 tile farther. 2 Long Float: Zero-G lasts 1.5 s longer. 3 Gravity Pull: floating enemies drift together toward the middle of the field (so splash defenses hit more of them). 4 Second Launch: Zero-G twice per wave. 5 Ground Slam: when the float ends, every enemy in it slams down for 40 bullets of damage. |
| **Mission Control** | 1 Target Lock: enemies he hits take 10% more damage from everything for 2 s. 2 Thrusters: he flies 25% faster and shoots 1 tile farther. 3 Heat Shield: he takes 25% less damage. 4 Supply Drop: his naps are 50% shorter and Zero-G heals him 30%. 5 Orbital Strike: every 8 s in a wave, a satellite strike hits his target and the enemies within 1.5 tiles for 30 bullets of damage. |

As built (v0.18, `src/abilityConfig.js`): Mission Control became a self-support path (mark, mobility, toughness, a
satellite strike) instead of the first draft's air-defense range aura and invisible-enemy spotting, so his power stays
in what the player casts and in his own gun, per the balance note below.

**Balance note:** the hall-perk simulations showed that always-on boosts swing the hands-off Final Siege result
unpredictably. Most of his power should be in Zero-G, which the player casts, not in passive auras.

## Art

The same picture set as the King and the Queen (art-source/heroes/), all facing the same way at about the same size:

| Picture | Floating or ground |
| --- | --- |
| Idle (`hero_<key>.png`) | floating, jetpack firing softly |
| Attack (`_attack`) | floating, minigun firing (no ground attack pose: he never attacks from the ground) |
| Defeated (`_defeated`) | ground: crash-landed, jetpack sputtering smoke |
| Select (`_select`) | floating, a confident pose |
| Sleep (`_sleep`) | landed: Brady's picture has him sitting asleep on the ground, so he's drawn at ground height between waves (a small code change: heroes have no lift today) |
| Wake (`_wake`) | the same as his sleep pose, waking |

- His altar: 5 pictures, one per altar level (`bld_<key>Altar_lv1` to `lv5`), like the Queen's and the Mage's.
- Sounds: the minigun firing loop, the overheat hiss, the Zero-G whoosh, a select (tap) sound; knocked out, snore and ready can use the shared hero sounds.

### Delivered (Brady, December 9; source files in the project folder, not installed until he's built)

The poses were redrawn the same day without the NASA logo and lettering (Brady); the US flag patch stays.

| File (as dropped) | Becomes |
| --- | --- |
| Captain Case O. Floating idle v2.png (December 10) | `hero_caseo.png` (floating, faces right, minigun in hand) |
| Captain Case O. Attack Pose v2.png (December 10) | `hero_caseo_attack.png` (floating, minigun firing right) |
| Captain Case O. Interact Pose.png (December 10) | `hero_caseo_select.png` (fist raised, minigun in the other hand) |
| Captain Case. O Sleeping Pose.png | `hero_caseo_sleep.png` (sitting asleep on the ground) |
| Captain Case. O Wake Up Pose.png | `hero_caseo_wake.png` (sitting, stretching awake) |
| Captain Case. O defeated pose.png | `hero_caseo_defeated.png` (slumped on the ground) |
| Captain Case O. Alter level 1-5.png | `bld_caseoAltar_lv1` to `lv5` (a landing pad, growing per level) |
| ui_zerog_ready.png | `ui_zerog_ready.png` (the helmet in the violet vortex) |
| Mingun Firing Sound Effect.mp3 (December 10; 15.5 s, loops) | `sfx_caseo_minigun.mp3` |
| Case O. Mingun Overheated sound.mp3 (December 10; 1.5 s, very quiet: raised at install) | `sfx_caseo_overheat.mp3` |
| Captain Case-O Ability sound effect.mp3 | `sfx_caseo_zerog.mp3` |
| Captain Case-O Interact Sound Effect.mp3 | `sfx_caseo_select.mp3` |

Replaced on December 10 and not used: `Captain Case. O floating idle pose.png`, `Captain Case. O Attack Pose.png`,
`Captain Case. O Interact-Ability Pose.png` (all ray gun) and `Captain Case O. attack sound.mp3` (ray gun shot); they
go to unused-assets/root/ at install.

**No cast pose (Brady, December 10):** like the other heroes, casting Zero-G doesn't change his picture; the select
pose is only for being tapped.

Every picture he needs is in: the full hero set (idle, attack, select, sleep, wake, defeated), his altar and his
ability icon. Knocked out, snore and ready use the shared hero sounds.

**Zero-G icon** (`ui_zerog_ready.png`, the hotbar and the ready icon over him). Add the shared hero icon style from
docs/phase3/team/hero-ability-icon-prompts.md to the end:

> A glossy white astronaut helmet with a reflective gold visor, floating at the center of a swirling violet gravity
> vortex. Three small cartoon rocks and a little lost sneaker drift upward around it, weightless, with faint
> ring-shaped ripples spreading out beneath like a gravity pulse. Deep violet, white and gold, with small starry
> sparkles.

Other takes: a white moon boot lifting off on a purple anti-gravity ring with pebbles floating beside it; or a purple
energy orb with a tiny ringed planet orbiting it inside two silver orbit rings.
