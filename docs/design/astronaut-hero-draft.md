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
- **Attack:** a ray gun that hits ground and air. Every 3rd shot is a charged blast that pierces a short line of
  enemies.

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
| **Ray Gunner** | Damage, a longer piercing blast, then an overheat burst every few seconds. |
| **Gravity Well** | A bigger, longer Zero-G that pulls floating enemies together (so splash defenses hit more of them); the last tier slams them down for damage. |
| **Mission Control** | A support satellite: marks the enemy he shoots so defenses deal extra damage to it, gives air defenses more range near him, and lets him spot invisible and tunneling enemies. |

**Balance note:** the hall-perk simulations showed that always-on boosts swing the hands-off Final Siege result
unpredictably. Most of his power should be in Zero-G, which the player casts, not in passive auras.

## Art

The same picture set as the King and the Queen (art-source/heroes/), all facing the same way at about the same size:

| Picture | Floating or ground |
| --- | --- |
| Idle (`hero_<key>.png`) | floating, jetpack firing softly |
| Attack (`_attack`) | floating, ray gun firing (no ground attack pose: he never attacks from the ground) |
| Defeated (`_defeated`) | ground: crash-landed, jetpack sputtering smoke |
| Select (`_select`) | floating, a confident pose |
| Sleep (`_sleep`) | landed: Brady's picture has him sitting asleep on the ground, so he's drawn at ground height between waves (a small code change: heroes have no lift today) |
| Wake (`_wake`) | the same as his sleep pose, waking |
| Zero-G cast (optional) | floating, one hand raised with violet energy |

- His altar: 5 pictures, one per altar level (`bld_<key>Altar_lv1` to `lv5`), like the Queen's and the Mage's.
- Sounds: ray gun shot, Zero-G whoosh, a select (tap) sound; knocked out, snore and ready can use the shared hero sounds.

### Delivered (Brady, December 9; source files in the project folder, not installed until he's built)

The poses were redrawn the same day without the NASA logo and lettering (Brady); the US flag patch stays.

| File (as dropped) | Becomes |
| --- | --- |
| Captain Case. O floating idle pose.png | `hero_caseo.png` (floating, faces right, ray gun in hand) |
| Captain Case. O Attack Pose.png | `hero_caseo_attack.png` (floating, firing right) |
| Captain Case. O Interact-Ability Pose.png | `hero_caseo_select.png` (fist raised; also his Zero-G cast pose) |
| Captain Case. O Sleeping Pose.png | `hero_caseo_sleep.png` (sitting asleep on the ground) |
| Captain Case. O Wake Up Pose.png | `hero_caseo_wake.png` (sitting, stretching awake) |
| Captain Case. O defeated pose.png | `hero_caseo_defeated.png` (slumped on the ground) |
| Captain Case O. Alter level 1-5.png | `bld_caseoAltar_lv1` to `lv5` (a landing pad, growing per level) |
| ui_zerog_ready.png | `ui_zerog_ready.png` (the helmet in the violet vortex) |
| Captain Case O. attack sound.mp3 | `sfx_caseo_attack.mp3` |
| Captain Case-O Ability sound effect.mp3 | `sfx_caseo_zerog.mp3` |
| Captain Case-O Interact Sound Effect.mp3 | `sfx_caseo_select.mp3` |

Every picture he needs is in: the full hero set (idle, attack, select, sleep, wake, defeated) plus the Zero-G cast
(the select picture), his altar and his ability icon. Knocked out, snore and ready use the shared hero sounds.

**Zero-G icon** (`ui_zerog_ready.png`, the hotbar and the ready icon over him). Add the shared hero icon style from
docs/phase3/team/hero-ability-icon-prompts.md to the end:

> A glossy white astronaut helmet with a reflective gold visor, floating at the center of a swirling violet gravity
> vortex. Three small cartoon rocks and a little lost sneaker drift upward around it, weightless, with faint
> ring-shaped ripples spreading out beneath like a gravity pulse. Deep violet, white and gold, with small starry
> sparkles.

Other takes: a white moon boot lifting off on a purple anti-gravity ring with pebbles floating beside it; or a purple
energy orb with a tiny ringed planet orbiting it inside two silver orbit rings.
