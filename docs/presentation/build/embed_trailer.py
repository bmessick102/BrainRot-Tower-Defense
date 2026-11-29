"""Embed the trailer MP4 into the deck's "Trailer" slide (slide 2).

Usage (from the repository root; needs python-pptx):
  python docs/presentation/build/embed_trailer.py                  # trailer/out/iBTD_Trailer_deck.mp4 into the v0.15.10 deck
  python docs/presentation/build/embed_trailer.py --mp4 path/to/trailer.mp4 --poster poster.png --deck deck.pptx --out out.pptx
  python docs/presentation/build/embed_trailer.py --copy-to-submission   # also copies the result to submission/

What it does: finds the slide holding the shape named "TrailerScreen" (the empty 16:9 frame), adds the video exactly
over it with a poster image (a frame grabbed from the video with the repository's ffmpeg-static at --poster-at
seconds, unless --poster is given), and removes the "TrailerHint-*" shapes (the play icon and the "Trailer video"
label). Running it again replaces the previously embedded video (and drops its media from the file).

The deck embeds a lighter 1080p copy of the trailer, not the full-quality render (470 MB). Make it with:
  node_modules/ffmpeg-static/ffmpeg.exe -i trailer/out/iBTD_Trailer.mp4 -vf "scale=in_range=pc:out_range=tv,format=yuv420p" \
    -c:v libx264 -preset slow -crf 25 -profile:v high -level 4.2 -colorspace bt470bg -color_range tv \
    -c:a aac -b:a 192k -movflags +faststart trailer/out/iBTD_Trailer_deck.mp4
"""
import argparse, os, shutil, subprocess, sys, tempfile

from pptx import Presentation
from pptx.oxml.ns import qn

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))


def grab_poster(mp4, at_seconds, out_png):
    ffmpeg = os.path.join(REPO, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe' if os.name == 'nt' else 'ffmpeg')
    if not os.path.exists(ffmpeg):
        return None
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-ss', str(at_seconds), '-i', mp4, '-frames:v', '1', out_png], check=False)
    return out_png if os.path.exists(out_png) and os.path.getsize(out_png) > 0 else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--deck', default=os.path.join(REPO, 'docs', 'presentation', 'Italian_Brainrot_TD_v0.15.10.pptx'))
    ap.add_argument('--mp4', default=os.path.join(REPO, 'trailer', 'out', 'iBTD_Trailer_deck.mp4'))
    ap.add_argument('--poster', default=None, help='poster image; default: a frame of the video at --poster-at seconds')
    ap.add_argument('--poster-at', type=float, default=12.0, help='12 s: the enemy line-up, no game clock on screen')
    ap.add_argument('--out', default=None, help='default: overwrite --deck')
    ap.add_argument('--copy-to-submission', action='store_true')
    a = ap.parse_args()

    if not os.path.exists(a.mp4):
        sys.exit(f'No video at {a.mp4}. Render the trailer and make the deck copy first (see the top of this file).')
    tmp = tempfile.mkdtemp()
    poster = a.poster or grab_poster(a.mp4, a.poster_at, os.path.join(tmp, 'poster.png')) \
        or os.path.join(REPO, 'art-source', 'title', 'title_bg.png')

    prs = Presentation(a.deck)
    target = None
    for slide in prs.slides:
        for sh in slide.shapes:
            if sh.name == 'TrailerScreen':
                target = (slide, sh)
    if not target:
        sys.exit('No shape named "TrailerScreen" in the deck.')
    slide, screen = target
    for sh in list(slide.shapes):  # remove the hint and any earlier embedded trailer, with its media relationships
        if sh.name.startswith('TrailerHint') or sh.name == 'Trailer video':
            rids = {v for node in sh._element.iter() for k, v in node.attrib.items()
                    if k in (qn('r:embed'), qn('r:link'), qn('r:id'))}
            sh._element.getparent().remove(sh._element)
            for rid in rids:
                # An embedded movie carries an empty link (r:link=""); skip ids the slide doesn't have.
                if rid and rid in slide.part.rels:
                    slide.part.drop_rel(rid)
    movie = slide.shapes.add_movie(a.mp4, screen.left, screen.top, screen.width, screen.height,
                                   poster_frame_image=poster, mime_type='video/mp4')
    movie.name = 'Trailer video'
    out = a.out or a.deck
    prs.save(out)
    print(f'Embedded {a.mp4} (poster {poster}) into slide {prs.slides.index(slide) + 1}; saved {out} ({os.path.getsize(out) // 1024} KB)')
    if a.copy_to_submission:
        dst = os.path.join(REPO, 'submission')
        os.makedirs(dst, exist_ok=True)
        shutil.copy2(out, dst)
        print('Copied to', dst)


if __name__ == '__main__':
    main()
