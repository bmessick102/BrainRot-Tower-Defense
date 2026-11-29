# Deck build

The scripts that make the final presentation, `docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx`. What is on each
slide and where every number comes from is in [docs/POWERPOINT_BRIEF.md](../../POWERPOINT_BRIEF.md).

Needs Python 3 with `python-pptx` and `Pillow` (`pip install python-pptx Pillow`), git, and the repository's
`node_modules` (for `ffmpeg-static`). Run everything from the repository root.

```
python docs/presentation/build/kanban_image.py      # 1. the Kanban slide's picture, from docs/phase3/kanban-board.html
python docs/presentation/build/build_deck.py        # 2. the 24 slides (no video yet)
python docs/presentation/build/embed_trailer.py --copy-to-submission   # 3. the trailer on slide 2, copy to submission/
```

Then check it: render every slide (`render_slides.ps1 -deck <pptx> -outdir <folder>`, PowerPoint on Windows), look
at each picture for overflow and overlap, and decode the QR code on the last slide.

## Files

| File | What it is |
| --- | --- |
| `build_deck.py` | Builds the deck from the v0.9.2 deck in git history (commit 1eb06be, extracted automatically): keeps its masters, layouts, theme, Lilita One font and backgrounds, draws the 24 slides and their speaker notes. Every number on the slides is written in this file; update it, and the brief, when the project changes. |
| `embed_trailer.py` | Puts the trailer video over the empty frame on slide 2 (shape `TrailerScreen`) with a poster frame from 12 s in, and removes the play-icon hint. Safe to run again. Its docstring has the ffmpeg command for the deck's video copy. |
| `kanban_image.py` | Screenshots the board page in a muted headless Chrome or Edge and crops it for the slide (no title strip, no dated card title). |
| `render_slides.ps1` | Exports every slide to PNG through PowerPoint. |
| `assets/shots/` | The seven screenshots (1600 px JPEG): the Village Hall 20 overview, a battle, the leaderboard, a player card, and the upgrade, merge and Info windows. |
| `assets/qr.png` | QR code for https://bmessick102.github.io/BrainRot-Tower-Defense/ (Python `qrcode` package). |
| `assets/kanban_board.png` | Output of `kanban_image.py`. |

Cut-outs of buildings, enemies, heroes, spells and league badges come from `art-source/`, and the app icon and the
team logo from `docs/branding/`; the script trims and shrinks them into a cache folder in the system temp folder
(`ibtd-deck-cache`), never into the repository.

## Where the screenshots came from

They were taken on a v0.15.5 build with the local development server and
`?backend=local` (accounts kept in the browser, never the live database), in headless Chrome with `--mute-audio`, at
1280 x 720 with a 1.5 device scale. The accounts in them (BrainrotBoss, a Village Hall 20 village built through the
game's own actions; TungTungTitan, a Village Hall 9 village) are test accounts with made-up names. The pictures were
cropped to leave out the version label, the in-game clock, the Shake storage numbers and a "Playing since" date.
Later patches changed one detail they show: the ability icons at the bottom edge of the battle picture (Live demo
slide) are the art from before v0.15.9. Retake that picture if the slide should show the new icons.

## The trailer video

`trailer/out/` is not in git. The full-quality trailer (`iBTD_Trailer.mp4`, 470 MB) is rendered by the trailer project
(`trailer/README.md`) and submitted on its own. The deck embeds a lighter copy, `trailer/out/iBTD_Trailer_deck.mp4`
(1920 x 1080, 60 fps, H.264 CRF 25, AAC 192 kbps, about 119 MB), made from it with the command in `embed_trailer.py`.
With it the deck is about 143 MB.

## The two copies of the deck

- `submission/Italian_Brainrot_TD_v0.15.10.pptx` (about 143 MB) has the trailer embedded on slide 2. It is not in git (the
  `submission/` folder is ignored) and is the copy the team presents from.
- `docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx` (about 23 MB) is the same deck without the video: slide 2 keeps the
  poster frame as a still picture in the gold frame, with the caption "Trailer: iBTD_Trailer.mp4 (played from the
  presentation copy)". This one is committed, because GitHub rejects files over 100 MB. `make_repo_copy.py` makes it from
  the embedded deck (`python docs/presentation/build/make_repo_copy.py <embedded deck> <output>`).
