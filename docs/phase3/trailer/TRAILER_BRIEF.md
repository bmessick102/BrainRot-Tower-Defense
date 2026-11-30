# Trailer brief (agent 8)

Brady Messick's trailer prompt, followed by the decisions that override or settle parts of it (2026-11-27).
Agent 8 runs after the code freeze and agent 7, alongside the deck, using the `remotion:*` skills.

## Decisions (these win over the prompt where they differ)

- **Music 0-15 s:** `public/assets/audio/music_startup_jingle.mp3` is only 3.8 s. Play it whole and unaltered at 0-3.8 s
  with the logo animation timed to it. Then play the title-screen theme `music_title.mp3` (43.2 s) from 3.8 to 12 s,
  and crossfade into `music_attack.mp3` (165.6 s) over 12-15 s. This is the same order the game plays them in.
  The sources are 96 kbps MP3: keep them as they are and render the audio at AAC 320 kbps.
- **Footage:** the agent records the gameplay itself. It drives the game in a headless browser on a local test village
  (no real account, no credentials) and captures clips for scenes 4-6. Clips that look choppy are replaced with
  animated-asset shots. Every capture script lives in `trailer/`.
- **Location:** a `trailer/` folder at the repo root with its own `package.json`, so the game's dependencies are
  untouched. The source is committed and goes in the course ZIP. `trailer/node_modules/` and `trailer/out/` are
  gitignored and left out of the ZIP.
- **Output:** a 1920x1080, 60 fps, H.264 MP4 of about 60 s in `trailer/out/`. Copy it into `submission/` and embed it
  in the PowerPoint.
- **Ending:** scene 7 shows the logo reveal, then a final **Play Now** card with
  `bmessick102.github.io/BrainRot-Tower-Defense` and a QR code.
- **Skills:** use the `remotion:*` skills and the `video-shotcraft:video-shotcraft` skill (installed 2026-11-27) in
  its **autonomous free-creation mode** (`references/pipeline.md`): the agent decides the shot mapping, storyboard and
  timing from this prompt without stopping at each stage. Its shot recipe cards are the motion vocabulary.
- **One preview stop:** before the final render, start Remotion Studio and report its local link to the coordinator,
  then wait for Brady's feedback. Render the final MP4 only after he approves (the prompt's Phase 7).
- **shotcraft audio:** never use its `bgm/` tracks. The music is the game's own (above). Use the game's sound effects
  first (`public/assets/audio/`). A shotcraft SFX (whoosh, riser, impact) is allowed only where the game has no
  equivalent, and only if `assets/audio/ATTRIBUTION.md` records a free license (Mixkit SFX Free License) with its
  source; skip every file marked "无法反查" or "来源待考" (source unknown). List every non-game sound used, with its
  license, in `trailer/README.md`.
- **Style:** a Clash of Clans / Bloons TD feel means pacing and polish only. Use no Supercell or Ninja Kiwi names, logos,
  fonts or art.
- **Credits** shown on screen follow docs/phase3/team/member-paragraphs.md (Brady: creator, building and enemy ideas,
  front-end and back-end design).

## Prompt as written

PROJECT: PROFESSIONAL CINEMATIC VIDEO GAME TRAILER

I want you to act as a professional video game trailer director, cinematic animator, motion graphics designer, and video production engineer.

Your task is to create a professional cinematic announcement trailer for the game contained in this repository.

The objective is to produce a trailer that looks like an official promotional video created by the developers of this game.

This trailer should have a look and feel of a Clash of Clans x baloons tower defense trailer

THE MOST IMPORTANT REQUIREMENT: USE THE ACTUAL ASSETS, CHARACTERS, ENVIRONMENTS, UI COMPONENTS, ANIMATIONS, AND AUDIO FROM MY EXISTING GAME.

I do not want a generic AI-generated trailer. I want the trailer to feel like the actual game has come to life.

⸻

PHASE 1: ANALYZE THE EXISTING GAME

Before creating anything, thoroughly inspect the entire project.

Identify and document:

1. All existing character sprites, models, illustrations, and animations.

2. Existing environments, maps, backgrounds, and arenas.

3. Existing UI components, menus, buttons, icons, and HUD elements.

4. Existing fonts, typography, colors, and visual effects.

5. Existing particle effects and animation systems.

6. Existing gameplay mechanics that would make exciting trailer footage.

7. All available audio, music, and sound effects.

8. The actual game startup theme/jingle.

9. The actual in-game attack/battle music.

10. The game’s logo and branding assets.

Study the game’s visual identity carefully.

Create a GAME_VISUAL_REFERENCE.md file documenting:

• Existing assets and their file locations.

• Character designs.

• UI design language.

• Color palette.

• Typography.

• Animation styles.

• Available audio tracks.

Do not modify the playable game during this phase.

⸻

PHASE 2: SET UP VIDEO PRODUCTION

Use Remotion with React to build the trailer.

Use the official Remotion best practices and available Claude Code Remotion skills.

Create a separate trailer project or isolated directory within the existing repository.

Technical requirements:

• Resolution: 1920x1080.

• Aspect ratio: 16:9.

• Frame rate: 60 FPS.

• Duration: Approximately 60 seconds.

• Format: MP4.

• Encoding: H.264.

• High-quality audio.

Keep the trailer completely separate from the actual game.

Do not introduce dependencies that unnecessarily disrupt the existing project.

⸻

PHASE 3: VISUAL DIRECTION

The trailer should have the production quality of a professional indie game announcement trailer.

Use the game’s actual art direction.

IMPORTANT VISUAL REQUIREMENTS:

• Reuse actual game characters.

• Reuse actual environments and backgrounds.

• Reuse existing UI components and visual elements.

• Preserve original character designs.

• Preserve the game’s color palette.

• Preserve original typography.

• Use existing animations wherever possible.

• Animate static assets when appropriate.

• Do not substitute generic characters or illustrations.

• Do not redesign the game’s interface.

• Do not introduce visual elements that conflict with the existing game.

The trailer should feel like the game itself has come to life.

Use cinematic techniques to make the existing assets more visually exciting without changing their identity.

⸻

PHASE 4: TRAILER STORYBOARD

Develop a cinematic 60-second trailer using the following structure.

SCENE 1 — THE OPENING (0–5 SECONDS)

• Begin with a visually interesting opening.

• Use the actual game startup jingle.

• Introduce the game’s visual identity.

• Use atmospheric lighting and cinematic camera movements.

• Build anticipation.

• Synchronize the opening animations with the startup jingle.

SCENE 2 — ENTER THE WORLD (5–12 SECONDS)

• Reveal the actual game environment.

• Introduce recognizable characters.

• Use cinematic camera movements.

• Showcase the game’s art style.

• Continue using the startup jingle.

• Build toward the transition into battle.

SCENE 3 — TRANSITION INTO BATTLE (12–15 SECONDS)

• Create a dramatic transition from the startup sequence into gameplay.

• Introduce the actual in-game attack/battle music.

• Synchronize the transition with a visual impact or dramatic reveal.

• Make it feel like the player is entering the actual game.

SCENE 4 — GAMEPLAY REVEAL (15–27 SECONDS)

• Showcase actual gameplay.

• Introduce the core gameplay loop.

• Highlight exciting mechanics.

• Use dynamic transitions between gameplay sequences.

• Feature recognizable game UI elements.

SCENE 5 — ACTION SEQUENCE (27–42 SECONDS)

• Showcase the most visually exciting characters and abilities.

• Animate character sprites and existing visual effects.

• Use dramatic zooms, screen transitions, and impact effects.

• Synchronize animations with the battle music.

• Highlight exciting gameplay moments.

SCENE 6 — THE CLIMAX (42–52 SECONDS)

• Build toward the most exciting moment of the trailer.

• Showcase the game’s strongest visual elements.

• Increase pacing and musical intensity.

• Use dynamic camera movements.

• Finish with a dramatic visual sequence.

SCENE 7 — TITLE REVEAL (52–60 SECONDS)

• Display the actual game logo.

• Use a cinematic title animation.

• Incorporate the game’s existing UI style.

• Create a memorable final frame.

• Use a dramatic audio finish.

• Optionally incorporate a recognizable musical element from the startup jingle.

⸻

PHASE 5: ANIMATION AND VISUAL EFFECTS

Create professional-quality motion graphics.

Consider incorporating:

• Parallax effects.

• Cinematic camera pans and zooms.

• Animated character entrances.

• Particle systems.

• Motion blur.

• Cinematic lighting.

• Screen shake.

• Animated typography.

• Depth effects.

• Smooth transitions.

• Impact frames.

• Layered backgrounds.

• Dynamic scene transitions.

• Animated UI elements.

Where possible, use existing game animations instead of recreating them.

For static sprites, create appropriate animations using transformations and layered movement without distorting the original character designs.

Use the existing game assets as the foundation for every scene.

⸻

PHASE 6: AUDIO — FOLLOW THIS EXACT MUSIC SEQUENCE

This is a particularly important requirement.

The trailer MUST use the actual music files already present in the game.

First, locate and identify:

1. The original game startup theme/jingle.

2. The original in-game attack/battle music.

3. Existing gameplay sound effects.

4. Existing character sounds and UI audio.

Do not substitute generic music for these tracks.

REQUIRED AUDIO PROGRESSION

OPENING: GAME STARTUP JINGLE (0–12 SECONDS)

• The trailer MUST BEGIN with the actual game startup jingle.

• Let the original jingle play prominently.

• Synchronize the opening visuals and logo animations with the music.

• Establish the game’s identity using its recognizable startup audio.

• Do not introduce battle music during this opening.

• Do not replace the startup jingle with generic cinematic music.

TRANSITION INTO BATTLE (12–15 SECONDS)

• Transition from the startup jingle into the actual in-game attack/battle music.

• Make the transition cinematic and intentional.

• Build anticipation visually.

• Synchronize the transition with an exciting visual reveal.

• Make it feel like the game is moving from its startup screen into actual gameplay.

BATTLE MUSIC (15–52 SECONDS)

• Use the original in-game battle music as the primary soundtrack.

• Feature the music throughout the gameplay and action sequences.

• Synchronize character attacks, abilities, visual effects, and gameplay transitions with the music.

• Build intensity throughout the sequence.

• Use existing game sound effects where appropriate.

• Do not replace the original battle music.

FINAL TITLE REVEAL (52–60 SECONDS)

• Bring the trailer to a dramatic conclusion.

• Incorporate a recognizable musical element from the startup jingle if appropriate.

• Finish with the actual game logo.

• Create a satisfying musical ending.

AUDIO RULES

• Use the original audio files from the repository.

• Do not recreate or replace either track.

• Do not unnecessarily alter the original music.

• Avoid abrupt audio cuts.

• Create smooth audio transitions.

• Use professional volume balancing.

• Synchronize major visual events with musical beats.

• Avoid overlapping both tracks unless intentionally creating a brief transition.

• Preserve the recognizable identity of both tracks.

THE REQUIRED AUDIO ORDER IS:

GAME STARTUP JINGLE → CINEMATIC TRANSITION → ORIGINAL BATTLE MUSIC → FINAL GAME TITLE REVEAL.

If either original music track cannot be located, report that to me before substituting anything.

⸻

PHASE 7: PREVIEW AND REFINEMENT

Before rendering the final video:

1. Build the complete Remotion composition.

2. Make every scene independently previewable.

3. Check that all existing game assets load correctly.

4. Check animation timing and transitions.

5. Ensure text is readable.

6. Verify that the trailer maintains a consistent visual identity.

7. Check audio synchronization.

8. Verify the startup jingle plays first.

9. Verify the battle music starts after the opening.

10. Fix visual inconsistencies and rendering errors.

Use Remotion Studio so I can preview the trailer.

Do not render the final version until the composition is working correctly.

⸻

PHASE 8: FINAL EXPORT

Render the finished trailer with the following specifications:

• MP4 format.

• 1920x1080 resolution.

• 60 FPS.

• H.264 encoding.

• High-quality audio.

• Approximately 60 seconds.

Save the final video in a clearly labeled output directory.

Also preserve the complete Remotion source project so I can make future edits.

Provide me with:

1. The finished MP4 trailer.

2. The complete Remotion source code.

3. The asset reference document.

4. Instructions for previewing and editing the trailer.

⸻

IMPORTANT DEVELOPMENT INSTRUCTIONS

1. Do not modify existing gameplay functionality.

2. Do not delete or overwrite existing game assets.

3. Reuse existing assets instead of creating unnecessary replacements.

4. Keep all trailer-related code isolated.

5. Do not stop after creating a storyboard.

6. Actually implement the animations and video composition.

7. Do not leave placeholder scenes in the final composition.

8. If something is missing, explain what is missing.

9. Work incrementally and verify that each stage functions.

10. Do not sacrifice the game’s original visual identity for cinematic effects.

11. Do not render unfinished or broken scenes as the final product.

12. Make sure the final trailer is a real rendered video, not just an interactive webpage.

FINAL OBJECTIVE

Deliver a complete, polished, cinematic video game announcement trailer that uses the actual game’s characters, environments, UI, animations, and original music.

I want the finished product to look like an official promotional trailer for a commercially released indie game.

The trailer should immediately feel recognizable to someone who has already played the game.

Begin by analyzing the repository. Proceed through each production phase, and actually build the finished trailer. The end of the trailer should be a play now scene. Ask me any clarifiying questions you have about the prompt

## Brady's preview feedback (2026-11-28) — these win over everything above

- **Length:** up to about 90 seconds (the 60 s target is lifted).
- **Every enemy:** all 24 enemy types appear, several per enemy slide (for example 4 slides of 6), each with its
  in-game picture animated in, its name and a one-line description of what it does, taken from the game's config,
  README or How to Play (no invented abilities), timed to the beat.
- **Resources:** a scene showing how players get currency: a Bitcoin Mine and a Shake Collector being collected
  (the coins and Shakes flying to the bars), and the worker gnomes at work.
- **Sound:** the game's sound effects in the gameplay clips are louder and never cut off (the Da Baby Car voice line
  plays to the end). The startup jingle at the start and at the end is louder, without clipping.
- **Village Hall:** show the Village Hall being upgraded (its upgrade window, the new picture) with a caption that
  upgrading it unlocks new buildings and higher levels (checked against the config).
- **Credits:** the trailer's credits say "Created by Tung Tung Tung Team" with "Members: Brady, Cole, Rob, Nathan" under it
  (those names, in that order), replacing every "Created by Brady Messick" line (logo reveal and Play Now card); the
  small menu-music credit ("Menu music: 'Bomboclat Wallahi' by TR3N TEN") stays.
- **Kept:** the jingle reprise ending, the on-screen lines, the game's top bar in gameplay shots, and the recorded
  clips staying out of git and the ZIP.
- A new draft and preview go to Brady for approval again before the final render.

## Brady's restructure (2026-11-30)

- **Scene-2 intro:** five cards instead of the heroes: Litman (top-level mortar with him in the barrel), Gandolf (top-level
  Gandolf Tower), Locklair (top-level Locklair Tower), Blade Gnome (the gnome, message pop-up sound), Bitcoin Mine
  (top-level mine, coin sound). Each with its name and a line from the game.
- **Early merge shot (~23 s):** replaced by opening the shop and buying a new building.
- **Normal enemies screen:** the 5 wave enemies only (Tung Tung Tung Sahur, Cappuccino Assasino, Tripi Tropi Tropi Tripa,
  Bombardillo Crocadillo, Tralalero Tralala); the spawned Skeleton, Neegy and Chimpanzini are left out.
- **The 16 special-enemy tiles are replaced by:** "MERGE YOUR TOWERS", all 10 merges (the first 3 full-screen, two maxed
  towers flashing into the giant with its name and ability; then the other 7 in a quick grid, one per beat), then 6
  enemy highlights in 3 side-by-side pairs (Skibidi Toilet, Brr Brr Patapim, Quandale Dingle, Grimace Golem, Rahhh
  Skeleton, Big Yahu), each with recorded gameplay of its ability, its ability icon and line.
- Length stays about 90 s, with the music and its beats unchanged.
