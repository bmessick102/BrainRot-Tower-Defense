# unused-assets

Image and audio files the game does not use, kept here (outside `public/`, so Vite never ships them).
The folders under here mirror where each file came from. Nothing in `src/`, `scripts/prepare-art.mjs`,
`index.html` or the web manifest points at these files. To use one again, move it back to the same path and
run `npm run prepare-art` (an `art-source/` file also needs a matching rule in that script's `TARGETS`).

## public/ and art-source/ (in git)

| File | Why it's here |
| --- | --- |
| `public/assets/images/ui/ui_title_background.png` | The old flat title picture (logo painted in). It was listed in the manifest but never loaded (`UNLOADED_FILES`); the title screen is now the animated `TitleBackdropScene`. Kept as that scene's layout reference. |
| `art-source/ui/ui_title_background.png` | Its full-size original (the `prepare-art` source of the file above). |
| `public/assets/images/ui/ui_research_point_flask_v1.png` | The old research point (RP) token: a gold hexagon with a book and flask. In 0.5.0 research points became **Burgers** and the burger picture took over the same key, `ui_research_point`. |
| `art-source/ui/ui_research_point_flask_v1.png` | Its full-size original. |
| `public/assets/images/ui/ui_research_point_burger_v1.webp` | The Burger icon (`ui_research_point`, 0.5.0-0.13). In v0.14 Burgers became **Shakes** and the Grimace Shake (`ui_shake`) took over (`TEX.researchPoint`). |
| `art-source/ui/ui_research_point_burger_v1.png` | Its full-size original. |
| `public/assets/images/enemies/enemy_drill*.webp`, `enemy_tronco*.webp`, `public/assets/images/projectiles/proj_tronco_log.webp` | The Skibidi Drill (walking, death, planted, planted death) and Tung Tung Tronco (walking, death, its log), built as v0.17 bosses and cut by Brady before release. Their logic is in git history (commit `c0fa36d`). |
| `art-source/enemies/enemy_drill*.png`, `enemy_tronco*.png`, `art-source/projectiles/proj_tronco_log.png` | Their full-size originals (re-adding them needs their `TARGETS` rules back in `prepare-art.mjs`). |
| `public/assets/images/enemies/enemy_glurbocat.webp`, `enemy_glurbocat_death.webp` (with `art-source/enemies/` originals) | The Crocadillo Catapult (the Glurbo-throwing v0.17 boss), cut by Brady before release. Its logic is in git history (`src/logic/bosses.js` before the Tropy commit). |
| `public/assets/images/enemies/enemy_blimp.webp`, `enemy_blimp_death.webp` (with `art-source/enemies/` originals) | The Brainrot Blimp's pictures. Before release Brady turned the Blimp into **Tropy** (same rules, new pictures `enemy_tropy*`). |

Older versions of the title picture (`ui_title_background_v1`-`v5`) are in `docs/archive/`.

## root/ (on disk only, git-ignored)

Raw files that were dropped into the project root to be installed.

**v0.9.1 cleanup:** every drop that was byte-for-byte the same as an installed file was deleted (118 files, 147 MB),
as were this session's root drops (`Merged Diddypult building image v2.png` -> `art-source/buildings/bld_catapult_merged.png`,
`ui_ability_barrel_burst.png` -> `art-source/ui/ui_ability_barrel_burst.png`, `Merged KSI Tower Image.png` ->
`art-source/buildings/bld_ksi_merged.png`, `Building destroyed Sound.mp3` -> `art-source/audio/sfx_building_destroyed.mp3`).
The tables below stay as the record of each drop's first name. What's still on disk here is only what isn't a copy:
`Gear Icon Image.png`, `Merged Mortar Image.png`, `Merged Litman Mortar V2.png` (pre-crop originals),
`Merge Building Sound.mov` (the video the merge sound came from), `sfx_ability_unlocked_v1.mp3` (the old perk sound),
the three art zips (`merged cannon_sprites.zip`, `Spear_Thrower.zip`, `Spear_Thrower_Merged.zip`), and
`iBTD_40x40_grid.zip` (v0.9.0: another agent's 40 x 40 grid fit, its gridded map exports and screenshots; superseded by
the maps with the tiles drawn on, `art-source/map/`).

v0.13 drops (Storage Levels 1-20; kept here as the originals). Each is 3 storages side by side, emptiest on the left; each
was cut into `_fill1` / `_fill2` / `_fill3` (the plain `bld_storage_lvN.png` is a copy of the full one) on the shared
718 x 738 storage canvas. The five pre-0.13 pictures moved up one number (`lv1` -> `lv2` ... `lv5` -> `lv6`):

| Dropped file | Installed as |
| --- | --- |
| `Bitcoin storage level 1 v2 Spritesheet.png` (found in Downloads, not the project folder) | `art-source/buildings/bld_storage_lv1*.png` (Level 1) |
| `Gold Storage level 12 Spritesheet.png` | `art-source/buildings/bld_storage_lv7*.png` (Level 12) |
| `Gold Storage level 13 Spritesheet.png` | `art-source/buildings/bld_storage_lv8*.png` (Level 13) |
| `Gold Storage level 14 Spritesheet.png` | `art-source/buildings/bld_storage_lv9*.png` (Level 14) |
| `Bitcoin storage level 15 spritesheet.png` | `art-source/buildings/bld_storage_lv10*.png` (Levels 15-20) |

v0.12 drops (the Locklair Mage; kept here as the originals):

| Dropped file | Installed as |
| --- | --- |
| `Locklair Mage Level 1.png` ... `Locklair Mage Level 5.png` (Level 3 as `level 3`) | `art-source/buildings/bld_mageAltar_lv1.png` ... `lv5.png` (the same files) |
| `Locklair Mage Attack Sound Effect.mp3` | `art-source/audio/sfx_mage_attack.mp3` (his staff zap) |
| `Locklair Mage Ability Icon.png` | `art-source/ui/ui_aegis_ready.png` (v0.12.1, the Arcane Aegis icon) |
| `Brisket King Ability Icon v2.png` | `art-source/ui/ui_feast_ready.png` (v0.12.3, Brisket Feast; replaces the old crown) |
| `Hasune Queen Ability Icon v2.png` | `art-source/ui/ui_encore_ready.png` (v0.12.3, Encore Cloak; replaces the old cloak) |
| `Merged FLOCK tower attack sound.mp3` | not installed: byte-for-byte the same file as `sfx_spell_lightning.mp3`, which the Mothership already plays |

v0.11 drops (Village Halls 16-20 and 10 wall levels; kept here as the originals):

| Dropped file | Installed as |
| --- | --- |
| `Village Hall 11 Image.png` ... `Village Hall 15 Image.png` | `art-source/buildings/bld_townHall_lv6.png` ... `lv10.png` (the same files; one picture per 2 halls: 11-12 ... 19-20) |
| `Wall Level 5.png` | `art-source/buildings/bld_wall_lv6.png` (the new Level 6, scaled onto the 1024 wall canvas at the old pillars' width and baseline) |
| `Wall level 10 image.png` | `art-source/buildings/bld_wall_lv10.png` (the new top wall, placed the same way) |

v0.10.2 drops (the Great Pyramid of Rah, the merged Tower of Rah; both kept here as the originals):

| Dropped file | Installed as |
| --- | --- |
| `Merged Tower of Rah Image.png` | `art-source/buildings/bld_ra_merged.png` (the same file) |
| `ui_ability_solar_lance.png` | `art-source/ui/ui_ability_solar_lance.png` (dropped already named; the Solar Lance icon) |

The drops as they were:

| Dropped file | Installed as |
| --- | --- |
| `Archer Character.png` | `art-source/title/title_archer.png` |
| `Gandolf Character.png` | `art-source/title/title_wizard.png` |
| `Mortar Firing Image.png` | `art-source/title/title_mortar_fire.png` |
| `Character Flying out of Mortar Image.png` | `art-source/title/title_flyer.png` |
| `Flying guy Pose Image.png` | `art-source/title/title_flyer_pose.png` |
| `IBTD base background no characters.png` | `art-source/title/title_bg.png` |
| `Brisket King interact pose.png` | `art-source/heroes/hero_brisket_select.png` |
| `Hero UI crown image.png` | `art-source/ui/ui_hero_crown.png` |
| `Gnome Blade.png` | `art-source/villagers/villager_gnome.png` |
| `gnome interact pose image.png` | `art-source/villagers/villager_gnome_work.png` |
| `Mr Least Character Image(replaces Goyum Goblin).png` | `art-source/enemies/enemy_thief.png` |
| `Mr Least Attack Frame.png` | `art-source/enemies/enemy_thief_attack.png` |
| `Mr. Least Death Frame.png` | `art-source/enemies/enemy_thief_death.png` |
| `skibidi Toilet Attack Image.png` | `art-source/enemies/enemy_toilet_attack.png` |
| `Fuel Station Level 1.png` ... `Level 4.png` | `art-source/buildings/bld_fuelStation_lv1.png` ... `lv4.png` |

v0.6 drops (KSI Tower, the five v0.6 enemies, the Skeleton, spell sounds); sounds were installed to `art-source/audio/`, whose game copies `npm run prepare-audio` makes:

| Dropped file | Installed as |
| --- | --- |
| `Big Yahu Defeated Pose.png` | `art-source/enemies/enemy_yahu_death.png` |
| `Big Yahu Enemy Attack Pose.png` | `art-source/enemies/enemy_yahu_attack.png` |
| `Big Yahu Enemy Idle.png` | `art-source/enemies/enemy_yahu.png` |
| `Brr Brr PataPim Attack Pose Image.png` | `art-source/enemies/enemy_patapim_attack.png` |
| `Brr Brr Patapim Death Pose.png` | `art-source/enemies/enemy_patapim_death.png` |
| `Brr Brr Patapim Idle Image.png` | `art-source/enemies/enemy_patapim.png` |
| `John Pork Attack Pose.png` | `art-source/enemies/enemy_pork_attack.png` |
| `John Pork Calling Pose.png` | `art-source/enemies/enemy_pork_call.png` |
| `John Pork Death Pose.png` | `art-source/enemies/enemy_pork_death.png` |
| `John Pork Enemy.png` | `art-source/enemies/enemy_pork.png` |
| `KSI Tower Bottle projectile image.png` | `art-source/projectiles/proj_ksi.png` |
| `KSI Tower L1.png` | `art-source/buildings/bld_ksi_lv1.png` |
| `KSI Tower L2.png` | `art-source/buildings/bld_ksi_lv2.png` |
| `KSI Tower L3.png` | `art-source/buildings/bld_ksi_lv3.png` |
| `KSI Tower L4.png` | `art-source/buildings/bld_ksi_lv4.png` |
| `KSI Tower L5.png` | `art-source/buildings/bld_ksi_lv5.png` |
| `La Vaca Saturno Attack Image.png` | `art-source/enemies/enemy_vaca_attack.png` |
| `La Vaca Saturno Boulder Projectile Image.png` | `art-source/projectiles/proj_vaca.png` |
| `La Vaca Saturno Death Image.png` | `art-source/enemies/enemy_vaca_death.png` |
| `La Vaca Saturno Idle.png` | `art-source/enemies/enemy_vaca.png` |
| `Rahhh Skeleton Attack pose image.png` | `art-source/enemies/enemy_skeleton_attack.png` |
| `Rahhh Skeleton Death Frame Image.png` | `art-source/enemies/enemy_skeleton_death.png` |
| `Rahhh Skeleton Idle.png` | `art-source/enemies/enemy_skeleton.png` |
| `Rahhh Skeleton Rage Ability Image.png` | `art-source/enemies/enemy_skeleton_rage.png` |
| `Spawned Skelaton image.png` | `art-source/enemies/enemy_bones.png` |
| `Spawned Skeleton Attack Image.png` | `art-source/enemies/enemy_bones_attack.png` |
| `Spawned Skeloton death image.png` | `art-source/enemies/enemy_bones_death.png` |
| `Brr Brr Patapim Walking Sound effect.mp3` | `art-source/audio/sfx_patapim_quake.mp3` |
| `Freeze Spell Deploy Sound Effect.mp3` | `art-source/audio/sfx_spell_freeze.mp3` |
| `Heal Spell Sound Effect.mp3` | `art-source/audio/sfx_spell_heal.mp3` |
| `Heat Field Spell Sound Effect.mp3` | `art-source/audio/sfx_spell_heat.mp3` |
| `Invisibility Spell Sound Effect.mp3` | `art-source/audio/sfx_spell_invisibility.mp3` |
| `John Pork Calling Sound.mp3` | `art-source/audio/sfx_pork_call.mp3` |
| `KSI Tower Projectile Impact.mp3` | `art-source/audio/sfx_ksi_impact.mp3` |
| `La Vaca Saturno Projectile Impact.mp3` | `art-source/audio/sfx_vaca_impact.mp3` |
| `Lightning Spell Sound Effect.mp3` | `art-source/audio/sfx_spell_lightning.mp3` |
| `Rage Spell Sound Effect.mp3` | `art-source/audio/sfx_spell_rage.mp3` |
| `Rahhh Skeleton Ability Sound effect.mp3` | `art-source/audio/sfx_skeleton_rage.mp3` |
| `Rahhh Skeleton Attack Sound effect.mp3` | `art-source/audio/sfx_skeleton_attack.mp3` |
| `The Diddypult Level 4.png`, `Level 5.png` | `art-source/buildings/bld_catapult_lv4.png`, `lv5.png` |
| `Spear_Thrower.zip` (20 PNGs: levels 1-5, facings NE/NW/SE/SW) | `art-source/buildings/bld_spear_lv1..5_ur/_ul/_dr/_dl.png` (SW is also the plain `bld_spear_lvN.png`) |
| `Burger Icon Image(replaces RP).png` | `art-source/ui/ui_research_point.png` (the Burger icon) |
| `Spear Thrower Projectile.png` | `art-source/projectiles/proj_spear.png` |
| `Rage Spell Image(Karuba Coffee).png` | `art-source/spells/ui_spell_rage.png` |
| `Healing Spell Icon(Donut).png` | `art-source/spells/ui_spell_heal.png` |
| `Freeze spell image (Ice Bag).png` | `art-source/spells/ui_spell_freeze.png` |
| `Burn Spell Image(Spicy Tornado).png` | `art-source/spells/ui_spell_heat.png` |
| `Invisibility Spell Icon(Chocolate Milk).png` | `art-source/spells/ui_spell_invisibility.png` |
| `Lightning Spell Icon(energy Drink).png` | `art-source/spells/ui_spell_lightning.png` |
| `Spear thrower sound 1.mp3`, `sound 2.mp3` | `public/assets/audio/sfx_spear_fire1.mp3`, `sfx_spear_fire2.mp3` |
| `Spear thrower hit enemy sound effect.mp3` | `public/assets/audio/sfx_spear_hit.mp3` |
| `Sppear thrower hit sound(replace current and delete it).mp3` | `art-source/audio/sfx_spear_hit.mp3` (replaced the old one) |
| `Hero Knocked out sound.mp3` | `art-source/audio/sfx_hero_knocked_out.mp3` |
| `hero ready or hero revived.mp3` | `art-source/audio/sfx_hero_ready.mp3` |
| `Queen arrow hit sound(...).mp3` | `art-source/audio/sfx_arrow_hit.mp3` |
| `building taking damage(make less loud).mp3` | `art-source/audio/sfx_building_damaged.mp3` (played at 35%) |
| `enemy frozen sound.mp3` | `art-source/audio/sfx_enemy_frozen.mp3` |
| `Skibidi toilet appears above ground.mp3`, `skibidi toilet digging underground.mp3` | `art-source/audio/sfx_toilet_surface.mp3`, `sfx_toilet_dig.mp3` |
| `Neegy balloon died.mp3` | `art-source/audio/sfx_balloon_died.mp3` |

## Not here on purpose

- `docs/archive/` and `docs/branding/` are already archives (old art versions, the original logo the icons are made from).
- `dist/` is build output.

v0.7 drops (Bri Bri Bicus Dicus, Frigo Camillo, Bombombini Gusini, Lirili Larila, Chimpanzini Bananini):

| Dropped file | Installed as |
| --- | --- |
| `Chimanzini bananini Death Pose.png` | `art-source/enemies/enemy_chimp_death.png` |
| `Chimpanzini Bananini Image.png` | `art-source/enemies/enemy_chimp.png` |
| `Chimpanzini bananini Attack Image.png` | `art-source/enemies/enemy_chimp_attack.png` |
| `Frigo Camillo Death Pose.png` | `art-source/enemies/enemy_frigo_death.png` |
| `Frigo Camillo Idle Image.png` | `art-source/enemies/enemy_frigo.png` |
| `Frigo Camillo attack Pose.png` | `art-source/enemies/enemy_frigo_attack.png` |
| `Lirili Larila Attack Pose Image.png` | `art-source/enemies/enemy_lirili_attack.png` |
| `Lirili Larila Death pose.png` | `art-source/enemies/enemy_lirili_death.png` |
| `Lirili Larila Idle Image.png` | `art-source/enemies/enemy_lirili.png` |
| `bombombini gusini Attack Pose.png` | `art-source/enemies/enemy_bombo_attack.png` |
| `bombombini gusini Death pose.png` | `art-source/enemies/enemy_bombo_death.png` |
| `bombombini gusini idle image.png` | `art-source/enemies/enemy_bombo.png` |
| `bri bri bicus dicus attack pose image.png` | `art-source/enemies/enemy_bicus_attack.png` |
| `bri bri bicus dicus idle image.png` | `art-source/enemies/enemy_bicus.png` |
| `bri bri bicus dicus armor break sound.mp3` | `art-source/audio/sfx_bicus_armor_break.mp3` |
| `Leaderboard 1st Gold Medal Icon.png` | `art-source/ui/ui_medal_1.png` |
| `Leaderboard 2nd Silver Medal Icon.png` | `art-source/ui/ui_medal_2.png` |
| `Leaderboard 3rd bronze medal icon.png` | `art-source/ui/ui_medal_3.png` |

v0.7.1 voice lines (lirili cropped to 3 s):

| Dropped file | Installed as |
| --- | --- |
| `brri-brri-dicus-bicus-bombicus.mp3` | `art-source/audio/sfx_bicus_voice.mp3` |
| `47-frigo-camelo.mp3` | `art-source/audio/sfx_frigo_voice.mp3` |
| `brr-brr-patapim.mp3` | `art-source/audio/sfx_patapim_voice.mp3` |
| `lirili-larila.mp3` | `art-source/audio/sfx_lirili_voice.mp3` |
| `Da Baby Car Sound Effect.mp3` | `art-source/audio/sfx_babycar_voice.mp3` (v0.7.1, Da Baby Car's voice line) |

v0.8.0 new enemies (Quandale Dingle, Grimace Golem):

| Dropped file | Installed as |
| --- | --- |
| `Quandale Dingle Idle Image.png` | `art-source/enemies/enemy_quandale.png` |
| `Quandale Dingle Attack Pose.png` | `art-source/enemies/enemy_quandale_attack.png` |
| `Quanddale dingle death pose.png` | `art-source/enemies/enemy_quandale_death.png` |
| `Grimace Enemy Idle.png` | `art-source/enemies/enemy_grimace.png` |
| `Grimace Enemy Attack.png` | `art-source/enemies/enemy_grimace_attack.png` |
| `Grimace Enemy death image.png` | `art-source/enemies/enemy_grimace_death.png` |
| `Quandale Dingle Dash Start Sound Effect.mp3` | `art-source/audio/sfx_quandale_dash.mp3` |
| `Quandale dingle troop random sound effect.mp3` | `art-source/audio/sfx_quandale_voice.mp3` |
| `Gear Icon Image.png` | `art-source/ui/ui_merge_gear.png` (v0.8.0, the badge over merged defenses) |
| `Merged Locklair Tower.png` | `art-source/buildings/bld_archer_merged.png` (v0.8.0, the Locklair Citadel) |
| `Merged Mortar Image.png` | `art-source/buildings/bld_mortar_merged.png` (v0.8.0, the merged Mortar, three barrels) |
| `Merged Litman Mortar V2.png` | `art-source/buildings/bld_mortar_merged.png` (v0.8.0, replaces the first merged Mortar picture) |
| `Litman MultiMortar Image V2.png` | `art-source/buildings/bld_mortar_merged.png` (v0.8.1, replaces the v0.8.0 merged Mortar picture) |
| `Merged Gandolf Tower.png` | `art-source/buildings/bld_wizard_merged.png` (v0.8.2, Gandolf the Grand) |
| `Cloack Icon for Hatsune Queen Ability.png` | `art-source/ui/ui_encore_ready.png` (v0.8.2, the Hatsune Queen's Encore Cloak icon) |
| `Spear_Thrower_Merged.zip` (`Spear_Thrower_Merged_down_left/_down_right/_up_left/_up_right.png`) | `art-source/buildings/bld_spear_merged_dl/_dr/_ul/_ur.png` (v0.8.6, the Harpoon Ballista, 4 facings) |
| `Merged FLOCK Tower.png` | `art-source/buildings/bld_flock_merged.png` (v0.8.3; the same file, installed then) |
| `ui_ability_*.png` (7), `ui_merge_gear.png`, `ui_armor_shield.png` | dropped already named, moved straight to `art-source/ui/` (v0.8.5: merged ability icons, the new merge gear (replaces `Gear Icon Image.png`), the armor shield) |
| `Merged Firework Launcher aimed left image 2.png` | `art-source/buildings/bld_firework_merged_left.png` (v0.8.0, merged Firework Launcher, aiming left) |
| `Merged Firework Launcher aimed right Image.png` | `art-source/buildings/bld_firework_merged_right.png` (v0.8.0, aiming right) |
| `merged cannon_sprites.zip` (and an identical `cannon_sprites.zip`) | `art-source/buildings/bld_cannon_merged_dl/_dr/_ul/_ur.png` (v0.8.0, the Mega Cannon, 4 facings) |

v0.8 drops (the Hatsune Queen):

| Dropped file | Installed as |
| --- | --- |
| `Hatsune Queen Alter Level 1.png` ... `Level 5.png` | `art-source/buildings/bld_queenAltar_lv1.png` ... `lv5.png` |
| `Hatsune Queen Idle Image.png` | `art-source/heroes/hero_queen.png` |
| `hatsune Queen shooting pose image.png` | `art-source/heroes/hero_queen_attack.png` |
| `Hatsune Queen Sleeping or Knocked out pose.png` | `art-source/heroes/hero_queen_sleep.png` (also her knocked-out picture) |
| `hatsune queen clicked on sound.mp3` | `art-source/audio/sfx_queen_select.mp3` |
| `Merge Building Sound.mov` | `art-source/audio/sfx_merge.mp3` (v0.8.0, audio extracted with ffmpeg; plays when two buildings merge) |
| `New Perk Unlocked sound.mp3` | `art-source/audio/sfx_ability_unlocked.mp3` (v0.8.0, replaces the old perk-researched sound) |
| `sfx_ability_unlocked_v1.mp3` | the old perk-researched sound it replaced (kept for reference) |

v0.15.8 drops:

| Dropped file | Installed as |
| --- | --- |
| `nani-hatsune-miku_MbslAPr.mp3` | `art-source/audio/sfx_queen_encore.mp3` (the Hatsune Queen's Encore Cloak sound, supplied by Brady) |
| `Intro jingle V2.mp3` | `art-source/audio/music_startup_jingle.mp3` (the startup jingle, replacing the v0.15.0 one; copied as supplied) |

v0.15.9 drops (Brady's icons; moved straight into `art-source/ui/`, so no copy is left here):

| Dropped file | Installed as |
| --- | --- |
| `ui_enemy_ability_<kind>.png` (16: babycar, balloon, bicus, bombo, breaker, frigo, grimace, lirili, patapim, pork, quandale, skeleton, thief, toilet, vaca, yahu) | `art-source/ui/ui_enemy_ability_<kind>.png` (the special enemies' ability icons, How to Play) |
| `ui_feast_ready.png`, `ui_encore_ready.png`, `ui_aegis_ready.png`, `ui_beat_ready.png` | the same names in `art-source/ui/`, replacing the old hero and DJ icons (the old ones are only in git history) |

v0.17 drops (Fixes and Features List 8, the four new bosses, installed 2026-12-08; kept here as the originals). The
file names' "Traco" is the Tung Tung Tronco and "Brainrot Drill" the Skibidi Drill:

| Dropped file | Installed as |
| --- | --- |
| `Brainrot Blimp.png`, `Brainrot Blimp Defeated.png` | `art-source/enemies/enemy_blimp.png`, `enemy_blimp_death.png` (faces right) |
| `Tung Tung Traco Idle&firing.png`, `Tung Tung Traco Defeated.png` | `art-source/enemies/enemy_tronco.png` (moving, idle and firing), `enemy_tronco_death.png` (faces right) |
| `Tung Tung Traco Log projectile.png` | `art-source/projectiles/proj_tronco_log.png` (its face on the right end) |
| `Glurbo Catapult Image.png`, `Destroyed Glurbo Catapult.png` | `art-source/enemies/enemy_glurbocat.png`, `enemy_glurbocat_death.png` (face left) |
| `Brainrot Drill Revealed Image.png`, `Brainrot Drill Revealed Destroyed.png` | `art-source/enemies/enemy_drill.png` (drilling, seen when revealed), `enemy_drill_death.png` (faces right) |
| `Skibidi Drill Unearthed.png`, `Brainrot Drill Unearthed Destroyed.png` | `art-source/enemies/enemy_drill_planted.png` (the planted spawner), `enemy_drill_planted_death.png` (face right) |
| `Da Baby Car Defeated Pose.png` | `art-source/enemies/enemy_babycar_death.png` (Da Baby Car's death picture; faces left) |
| `Trippi Troppi Idle pose.png`, `Trippi Troppi Attack pose.png`, `Trippi Troppi Death Pose.png` | `art-source/enemies/enemy_tropy.png`, `enemy_tropy_attack.png`, `enemy_tropy_death.png` (Tropy, which replaced the Blimp; face right; installed 2026-12-09) |
| `ui_overdrive.png` | `art-source/ui/ui_overdrive.png` (the Overdrive icon, replacing the stand-in) |

v0.16 drops (Fixes and Features List 7, installed 2026-12-04; kept here as the originals):

| Dropped file | Installed as |
| --- | --- |
| `ui_enemy_ability_ballerina.png`, `ui_enemy_ability_bobrini.png` | `art-source/ui/` (same names): the Pirouette and Coconut Water ability icons |
| `ui_ability_spin_up.png`, `ui_ability_ring_bell.png` | `art-source/ui/` (same names): the Barrage Bastion's Spin-Up icon and the Village Bell's Ring the Bell button icon |
| `ui_bell_ready.png` | `art-source/ui/ui_bell_ready.png`: floats over the Village Bell while Ring the Bell is ready |
| `ballerina cappuccina idle pose.png`, `... attack pose.png`, `... spin ability pose.png`, `... death pose.png` | `art-source/enemies/enemy_ballerina.png`, `enemy_ballerina_attack.png`, `enemy_ballerina_spin.png` (her Pirouette pose; a soft brown swirl haze fills its whole canvas), `enemy_ballerina_death.png` |
| `Ballerina Cappuchina Woosh.mp3` | `art-source/audio/sfx_ballerina_spin.mp3` (her Pirouette spin) |
| `Fruli Frula Idle Image.png`, `Fruli Frula Attack pose.png`, `Fruli Frula Death Pose.png` | `art-source/enemies/enemy_fruli.png`, `enemy_fruli_attack.png`, `enemy_fruli_death.png` |
| `Glorbo Fruttodrillo Idle Pose.png`, `Glorbo Futtodrillo Enemy attack pose.png`, `Glorbo Fruttodrillo enemy death pose.png` | `art-source/enemies/enemy_glurbo.png`, `enemy_glurbo_attack.png`, `enemy_glurbo_death.png` (Glurbo Fruttodrillo; the file names' spelling is Brady's) |
| `Bobrini Cocosini idle pose.png`, `Bobrini Cocosini Attack pose.png`, `Bobrini Cocosini death pose.png` | `art-source/enemies/enemy_bobrini.png`, `enemy_bobrini_attack.png`, `enemy_bobrini_death.png` |
| `Village Bell Level 0(Ruined Image).png` | `art-source/buildings/bld_bell_lv0.png` (the starting ruin, named like the Village Hall's `bld_townHall_lv0`) |
| `Village Bell level 1 image.png`, `Village Bell Level 2 Image.png` ... `Level 5 Image.png` | `art-source/buildings/bld_bell_lv1.png` ... `lv5.png` (one picture per level) |
| `Bell Swung Level 1.png` ... `Bell Swung Level 5.png` | `art-source/buildings/bld_bell_lv1_swung.png` ... `lv5_swung.png` (the ringing bell) |
| `Bell Rung Sound.mp3` | `art-source/audio/sfx_bell_ring.mp3` |
| `Tree.png`, `Tree Grove(group) Image.png`, `Firefly Group Decor for Nightime.png` | `art-source/decor/deco_tree.png`, `deco_grove.png`, `deco_fireflies.png` |
| `Tree Removed Sound.mp3` | `art-source/audio/sfx_tree_removed.mp3` |
| `Down Facing Green Arrow UI.png` | `art-source/ui/ui_merge_arrow.png` (the arrow over a merge partner) |
| `Multiturret Attack Sound(per projectile).mp3` | `art-source/audio/sfx_multiturret_fire.mp3` (once per cannonball) |
| `Multi_Turret and merged multiturret assets.zip` (left in Brady's Downloads, not copied here): `Multi_Turret_level_{1..5}_{left,right,left_back,right_back}.png` | `art-source/buildings/bld_multiTurret_lv{1..5}_dl / _dr / _ul / _ur.png` (left = dl, right = dr, left_back = ul, right_back = ur, as the Cannon's facings), plus the plain `bld_multiTurret_lv{1..5}.png` (a copy of `_dl`, for the shop) |
| the same zip's `Multi_Turret_Merged_{left,right,left_back,right_back}.png` | `art-source/buildings/bld_multiTurret_merged_dl / _dr / _ul / _ur.png` (the Barrage Bastion; no plain copy, like `bld_cannon_merged_*`) |

Cleanup on 2026-11-29: the drops still lying in the repo root, all already installed or used, were moved to `root/`:

| Dropped file(s) | Where it lives now |
| --- | --- |
| `Shake Collector Level 1.png`, `Grimace Shake collector level 2-5.png`, `Grimace Shake UI Icon.png` | the Shake Collector pictures and the Shake icon in `art-source/` (v0.14) |
| `Shake Storage L1-L8 spritesheet` images | `bld_shakeStorage_lv1`-`lv8` in `art-source/buildings/` (v0.15.0) |
| `Village Hall 13-14 / 15-16 / 17-18 / 19-20` v2 images | `bld_townHall_lv7`-`lv10` in `art-source/buildings/` (v0.15.0) |
| `Collect Shake Sound.mp3` | `art-source/audio/sfx_shake_collect.mp3` |
| The three `...confirmation screen ... example.jpg` | Brady's reference pictures for the v0.15.0 upgrade and merge windows (not used by the game) |
| `Play Now Voice Trailer Sound Effect.mp3` | `trailer/assets/play_now_voice.mp3` (the trailer's end-card voice) |
| `Triple T Team Logo V2.png` | `docs/branding/Tung_Tung_Tung_Team_Logo.png` |
