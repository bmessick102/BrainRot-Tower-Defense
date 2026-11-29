"""Make assets/kanban_board.png (the board on the Kanban slide) from docs/phase3/kanban-board.html.

Usage (needs Pillow and Google Chrome or Microsoft Edge):  python docs/presentation/build/kanban_image.py

The slide shows the board without its title strip (which carries the snapshot date) and without the one card title
that names a date (FS-06, "changed three times on Nov 27"), because the slides carry no dates. The browser is
started headless and muted (--mute-audio) and exits when the screenshot is taken.
"""
import os, shutil, subprocess, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
BOARD = os.path.join(REPO, 'docs', 'phase3', 'kanban-board.html')
OUT = os.path.join(HERE, 'assets', 'kanban_board.png')
TOP, HEIGHT = 84, 898            # the "OPEN WORK" label to the bottom of the Done columns, above the legend line
BROWSERS = [r'C:\Program Files\Google\Chrome\Application\chrome.exe',
            r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
            shutil.which('google-chrome') or '', shutil.which('chromium') or '']


def main():
    browser = next(b for b in BROWSERS if b and os.path.exists(b))
    tmp = tempfile.mkdtemp()
    html = open(BOARD, encoding='utf-8').read().replace(' check (changed three times on Nov 27)', ' check')
    page = os.path.join(tmp, 'board.html')
    open(page, 'w', encoding='utf-8').write(html)
    shot = os.path.join(tmp, 'board.png')
    subprocess.run([browser, '--headless=new', '--mute-audio', '--disable-gpu', '--hide-scrollbars',
                    f'--user-data-dir={os.path.join(tmp, "profile")}', '--window-size=1920,1080',
                    f'--screenshot={shot}', 'file:///' + page.replace('\\', '/')], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    Image.open(shot).crop((0, TOP, 1920, TOP + HEIGHT)).save(OUT, optimize=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print('wrote', OUT)


if __name__ == '__main__':
    main()
