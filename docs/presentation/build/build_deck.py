# Builds docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx from the v0.9.2 deck: keeps its masters, layouts, theme,
# embedded Lilita One font, slide backgrounds and title placeholders, and draws every new slide with the same shape
# styles (dark rounded cards with colored rims, gold pills, glows, framed screenshots). Old slides are removed at the end.
#
# Usage (needs python-pptx and Pillow):  python docs/presentation/build/build_deck.py [out.pptx]
# Inputs: the v0.9.2 deck from git history (extracted automatically), art-source/ and docs/branding/ cut-outs, the
# screenshots, QR code and Kanban image in docs/presentation/build/assets/. See README.md in this folder.
# The trailer is not part of this script: embed it afterwards with embed_trailer.py.
import copy, os, subprocess, sys, tempfile
from PIL import Image
from pptx import Presentation
from pptx.util import Emu
from pptx.oxml import parse_xml
from pptx.oxml.ns import qn, nsdecls
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.dml.color import RGBColor
from pptx.util import Pt

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..')).replace('\\', '/')
CACHE = os.path.join(tempfile.gettempdir(), 'ibtd-deck-cache')   # trimmed cut-outs and the source deck (not in the repo)
os.makedirs(CACHE, exist_ok=True)
SRC = os.path.join(CACHE, 'src_v0.9.2.pptx')
if not os.path.exists(SRC):  # the old deck lives in git history only
    with open(SRC, 'wb') as fh:
        fh.write(subprocess.check_output(['git', '-C', REPO, 'show', '1eb06be:docs/presentation/Italian_Brainrot_TD_v0.9.2.pptx']))
OUT = sys.argv[1] if len(sys.argv) > 1 else REPO + '/docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx'
ART = REPO + '/art-source/'
A = HERE + '/assets/'
SHOTS = A + 'shots/'
CUT = CACHE + '/cut/'
os.makedirs(CUT, exist_ok=True)
TEAM_LOGO = REPO + '/docs/branding/Tung_Tung_Tung_Team_Logo.png'

E = lambda v: int(round(v * 914400))
GOLD, RED, GREEN, PURPLE, ORANGE, BLUE, DARK, STONE = 'FFD84A', 'E2442F', '6CBF2C', '9B59E8', 'F2A227', '3D8FE0', '1B1712', 'D9D4C8'
TINT = {RED: 'FFC2B8', GREEN: 'D6F5B8', PURPLE: 'E3D0FF', ORANGE: 'FFE0B0', GOLD: 'FFE9A0', BLUE: 'CFE4FF'}

prs = Presentation(SRC)
OLD = list(prs.slides)
LAY = {l.name: l for l in prs.slide_layouts}


def cut(rel, maxpx=520):
    """A trimmed, downsized copy of an art-source picture (keeps the deck small)."""
    src = ART + rel if not os.path.isabs(rel) else rel
    dst = CUT + os.path.basename(rel)
    if not os.path.exists(dst):
        im = Image.open(src).convert('RGBA')
        bb = im.getchannel('A').getbbox()
        if bb: im = im.crop(bb)
        im.thumbnail((maxpx, maxpx), Image.LANCZOS)
        im.save(dst, optimize=True)
    return dst


def shot(name):
    """A screenshot from assets/shots/ (already downsized to 1600 px wide, JPEG quality 90; see README.md)."""
    return SHOTS + os.path.splitext(name)[0] + '.jpg'


def aspect(path):
    with Image.open(path) as im: return im.width / im.height


class S:
    """One new slide and its shape-id counter."""
    def __init__(self, slide): self.s = slide; self.nid = 200

    def id(self): self.nid += 1; return self.nid

    def add(self, xml):
        el = parse_xml(xml)
        self.s.shapes._spTree.append(el)
        return el


def clone_el(src_slide, el, dst):
    new = copy.deepcopy(el)
    for node in new.iter():
        for attr in (qn('r:embed'), qn('r:link'), qn('r:id')):
            rid = node.get(attr)
            if rid:
                rel = src_slide.part.rels[rid]
                if rel.is_external: node.set(attr, dst.s.part.relate_to(rel.target_ref, rel.reltype, is_external=True))
                else: node.set(attr, dst.s.part.relate_to(rel.target_part, rel.reltype))
    for node in new.iter():
        if node.tag == qn('p:cNvPr'): node.set('id', str(dst.id()))
    return new


def clone_shape(src_no, name, dst, index=None):
    src = OLD[src_no - 1]
    for sh in src.shapes:
        if sh.name == name:
            new = clone_el(src, sh._element, dst)
            tree = dst.s.shapes._spTree
            tree.insert(index, new) if index is not None else tree.append(new)
            return new
    raise KeyError(f'{src_no}:{name}')


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def rpr(size, color='FFFFFF', font='Calibri', bold=False, italic=False):
    b = ' b="1"' if bold else ''
    i = ' i="1"' if italic else ''
    return (f'<a:rPr lang="en-US" sz="{int(size * 100)}"{b}{i} dirty="0"><a:solidFill><a:srgbClr val="{color}"/></a:solidFill>'
            f'<a:latin typeface="{font}" pitchFamily="34" charset="0"/><a:ea typeface="{font}" pitchFamily="34" charset="-122"/>'
            f'<a:cs typeface="{font}" pitchFamily="34" charset="-120"/></a:rPr>')


def para(runs, align='l', after=0, line=None):
    """runs: list of (text, size, color, font, bold) or a single tuple."""
    if isinstance(runs, tuple): runs = [runs]
    sp = f'<a:spcAft><a:spcPts val="{int(after * 100)}"/></a:spcAft>' if after else ''
    ln = f'<a:lnSpc><a:spcPct val="{int(line * 1000)}"/></a:lnSpc>' if line else ''
    rs = ''.join(f'<a:r>{rpr(*r[1:])}<a:t>{esc(r[0])}</a:t></a:r>' for r in runs)
    return f'<a:p><a:pPr marL="0" indent="0" algn="{align}">{ln}{sp}<a:buNone/></a:pPr>{rs}<a:endParaRPr lang="en-US" sz="{int(runs[0][1] * 100)}" dirty="0"/></a:p>'


def text(sl, x, y, w, h, paras, anchor='t', name='text'):
    ps = ''.join(paras) if isinstance(paras, list) else paras
    return sl.add(f'<p:sp {nsdecls("p", "a")}><p:nvSpPr><p:cNvPr id="{sl.id()}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
                  f'<p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln/></p:spPr>'
                  f'<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="{anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>{ps}</p:txBody></p:sp>')


def shape(sl, x, y, w, h, geom='roundRect', adj=None, fill=DARK, alpha=None, line=None, lw=2.25, shadow=False, name='shape'):
    av = f'<a:gd name="adj" fmla="val {adj}"/>' if adj is not None else ''
    if fill is None: f = '<a:noFill/>'
    else:
        a = f'<a:alpha val="{alpha * 1000}"/>' if alpha is not None else ''
        f = f'<a:solidFill><a:srgbClr val="{fill}">{a}</a:srgbClr></a:solidFill>'
    l = f'<a:ln w="{int(lw * 12700)}"><a:solidFill><a:srgbClr val="{line}"/></a:solidFill><a:prstDash val="solid"/></a:ln>' if line else '<a:ln><a:noFill/></a:ln>'
    sh = ('<a:effectLst><a:outerShdw blurRad="76200" dist="38100" dir="5400000" algn="bl" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="45000"/></a:srgbClr></a:outerShdw></a:effectLst>' if shadow else '')
    return sl.add(f'<p:sp {nsdecls("p", "a")}><p:nvSpPr><p:cNvPr id="{sl.id()}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
                  f'<p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="{geom}"><a:avLst>{av}</a:avLst></a:prstGeom>{f}{l}{sh}</p:spPr>'
                  f'<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>')


def pic(sl, path, x, y, w=None, h=None, name='picture', descr='', fit=None, valign='bottom', round_adj=None):
    """Add a picture. fit=(bw, bh): scale into that box at (x, y), centered horizontally, aligned bottom or center."""
    ar = aspect(path)
    if fit:
        bw, bh = fit
        w, h = (bw, bw / ar) if bw / ar <= bh else (bh * ar, bh)
        x = x + (bw - w) / 2
        y = y + (bh - h) if valign == 'bottom' else y + (bh - h) / 2
    elif w and not h: h = w / ar
    elif h and not w: w = h * ar
    p = sl.s.shapes.add_picture(path, E(x), E(y), E(w), E(h))
    p.name = name
    p._element.nvPicPr.cNvPr.set('descr', descr or name)
    if round_adj is not None:
        geom = p._element.spPr.find(qn('a:prstGeom'))
        geom.set('prst', 'roundRect')
        geom.find(qn('a:avLst')).append(parse_xml(f'<a:gd {nsdecls("a")} name="adj" fmla="val {round_adj}"/>'))
    return p, (x, y, w, h)


def framed(sl, path, x, y, w, rim=GOLD, name='screenshot', descr=''):
    """A screenshot in a colored rounded frame (the deck's motif). Returns the frame's height."""
    ar = aspect(path)
    h = w / ar
    m = 0.07
    shape(sl, x - m, y - m, w + 2 * m, h + 2 * m, adj=2700, fill=rim, line=DARK, lw=1.5, shadow=True, name='frame')
    pic(sl, path, x, y, w, h, name=name, descr=descr, round_adj=1400)
    return h


def card(sl, x, y, w, h, rim, name='card'):
    return shape(sl, x, y, w, h, adj=6400, fill=DARK, alpha=78, line=rim, shadow=True, name=name)


def glow(sl, x, y, w, h, color):
    return shape(sl, x, y, w, h, geom='ellipse', fill=color, alpha=22, name='glow')


def tag(sl, x, y, label, color, w=0.95):
    shape(sl, x, y, w, 0.3, adj=50000, fill=color, line=DARK, lw=1, name='tag')
    text(sl, x, y, w, 0.3, para((label, 12, 'FFFFFF', 'Lilita One'), 'ctr'), anchor='ctr', name='tagtext')


def chip(sl, x, y, w, h, label, rim, size=14, icon=None):
    shape(sl, x, y, w, h, adj=50000, fill=DARK, alpha=85, line=rim, lw=2, name='chip')
    tx = x + 0.2
    if icon:
        pic(sl, icon, x + 0.12, y + 0.06, fit=(h - 0.12, h - 0.12), valign='center', name='chipicon')
        tx = x + h + 0.08
    text(sl, tx, y, x + w - tx - 0.15, h, para((label, size, 'FFFFFF', 'Calibri', True)), anchor='ctr', name='chiptext')


def card_text(sl, x, y, w, h, title, desc, tint, tsize=17, dsize=13, align='ctr'):
    ps = [para((title, tsize, 'FFFFFF', 'Lilita One'), align, after=2)]
    if desc: ps.append(para((desc, dsize, tint, 'Calibri', True), align, after=2))
    return text(sl, x, y, w, h, ps, name='cardtext')


def notes(sl, t):
    ns = sl.s.notes_slide
    if ns.notes_text_frame is None:
        src = OLD[1].notes_slide
        body = [ph for ph in src.placeholders if ph.placeholder_format.type == 2][0]
        ns.shapes._spTree.append(copy.deepcopy(body._element))
    ns.notes_text_frame.text = t


SECTIONS = ['OVERVIEW', 'SCOPE', 'TECH STACK', 'LIVE DEMO', 'PROCESS', 'TEAM', 'LESSONS', 'FUTURE']


def marker(sl, section):
    """The stage marker of the old deck, reused: a gold pill naming the section and one dot per course section."""
    k = SECTIONS.index(section)
    shape(sl, 9.55, 0.42, 3.25, 0.5, adj=50000, fill=DARK, alpha=85, line=GOLD, lw=2, name='stage-pill')
    text(sl, 9.55, 0.42, 3.25, 0.5, para((section, 17, GOLD, 'Lilita One'), 'ctr'), anchor='ctr', name='stage-label')
    n = len(SECTIONS); gap = 0.36; x0 = 9.55 + (3.25 - (n - 1) * gap - 0.15) / 2
    for i in range(n):
        filled = i <= k
        shape(sl, x0 + i * gap, 1.06, 0.15, 0.15, geom='ellipse', fill=GOLD if filled else DARK, alpha=None if filled else 60,
              line='B8860B' if filled else STONE, lw=0.75, name='stage-dot')


def new_slide(bg_from, title=None, subtitle=None, layout='Stage', section=None, number=True):
    s = prs.slides.add_slide(LAY[layout])
    sl = S(s)
    for ph in list(s.placeholders): ph._element.getparent().remove(ph._element)
    src = OLD[bg_from - 1]
    bg = src._element.cSld.find(qn('p:bg'))
    if bg is not None:
        nbg = clone_el(src, bg, sl)
        s._element.cSld.insert(0, nbg)
    tree = s.shapes._spTree
    if title is not None:
        el = clone_shape(2, 'Text 0', sl)
        el.findall('.//' + qn('a:t'))[0].text = title
    if subtitle is not None:
        src2 = [sh for sh in OLD[1].shapes if sh.name == 'Text 0'][1]
        el = clone_el(OLD[1], src2._element, sl); tree.append(el)
        el.findall('.//' + qn('a:t'))[0].text = subtitle
    if number:
        clone_shape(2, 'Slide Number Placeholder 0', sl)
    if section: marker(sl, section)
    return sl


GREEN_BG, PURPLE_BG = 2, 3  # old slides whose backgrounds are the green day map and the purple dusk map

# ------------------------------------------------------------------------------------------------ 1. Title
sl = new_slide(1, layout='Title', number=False)
for n in ['logo-1', 'enemy_grunt-2', 'enemy_shark-3', 'enemy_bomber-4', 'tagline-5']:
    clone_shape(1, n, sl)
# The credit block (team logo on a dark card, then "Created by", the course and the names) is centered as one group
# between the Tung Tung Tung Sahur cut-out on the left and the shark on the right.
SHIFT = 0.83   # the three text lines move right by this much to make room for the logo card on their left
sub = clone_shape(1, 'subline-6', sl)
sub.findall('.//' + qn('a:t'))[0].text = 'Created by Tung Tung Tung Team'
sub.find('.//' + qn('a:rPr')).set('sz', '2400')
off = sub.find('.//' + qn('a:off')); off.set('y', str(E(5.72))); off.set('x', str(int(off.get('x')) + E(SHIFT)))
text(sl, 2.6 + SHIFT, 6.28, 8.13, 0.4, para(('CSC 3070 Software Engineering', 17, 'FFFFFF', 'Calibri', True), 'ctr'), anchor='ctr', name='course')
text(sl, 2.6 + SHIFT, 6.68, 8.13, 0.4, para(('Brady Messick  ·  Robert  ·  Cole Martin  ·  Nathan DiCarlo', 16, STONE, 'Calibri', True), 'ctr'), anchor='ctr', name='team')
LOGO_BOX = 1.5   # the logo's white lettering has black outlines, so it sits on a dark card
card(sl, 3.05, 5.66, LOGO_BOX, LOGO_BOX, GOLD, name='team-logo-card')
pic(sl, cut(TEAM_LOGO, 700), 3.05 + 0.1, 5.66 + 0.1, fit=(LOGO_BOX - 0.2, LOGO_BOX - 0.2), valign='center',
    name='Tung Tung Tung Team logo', descr='Tung Tung Tung Team logo')
notes(sl, 'Overview. Welcome. This is Italian Brainrot Tower Defense, a free tower defense game you play in the browser, '
          'made by our team, the Tung Tung Tung Team, for CSC 3070 Software Engineering. Our team is Brady Messick, the '
          'game\'s creator, Robert, Cole Martin and Nathan DiCarlo. We will show the game, how we built it, how we worked, '
          'and what we learned. Most of the talk is a live demo.')

# ------------------------------------------------------------------------------------------------ 2. Trailer
sl = new_slide(PURPLE_BG, 'Trailer', 'The game in action.', section='OVERVIEW')
fw, fh = 9.2, 9.2 * 9 / 16
fx, fy = (13.333 - fw) / 2, 1.88
shape(sl, fx - 0.08, fy - 0.08, fw + 0.16, fh + 0.16, adj=2700, fill=GOLD, line=DARK, lw=1.5, shadow=True, name='TrailerFrame')
shape(sl, fx, fy, fw, fh, geom='rect', fill='0E0C09', name='TrailerScreen')
shape(sl, fx + fw / 2 - 0.55, fy + fh / 2 - 0.85, 1.1, 1.1, geom='ellipse', fill=DARK, alpha=85, line=GOLD, lw=2.25, name='TrailerHint-ring')
shape(sl, fx + fw / 2 - 0.17, fy + fh / 2 - 0.55, 0.45, 0.5, geom='triangle', fill=GOLD, name='TrailerHint-play').find('.//' + qn('a:xfrm')).set('rot', '5400000')
text(sl, fx, fy + fh / 2 + 0.45, fw, 0.5, para(('Trailer video', 20, STONE, 'Lilita One'), 'ctr'), anchor='ctr', name='TrailerHint-text')
notes(sl, 'Overview. Play the trailer now. It shows the main things you do in the game: building a village, upgrading, '
          'heroes, spells and waves of meme enemies. Let it play through, then move to the next slide.')

# ------------------------------------------------------------------------------------------------ 3. Project overview
sl = new_slide(GREEN_BG, 'Build a village. Survive the brainrot.', 'A free tower defense game for the browser.', section='OVERVIEW')
rows = [('ring', cut('buildings/bld_cannon_lv5.png'), 'What it is', 'Build and upgrade a village, then survive endless waves of meme enemies.'),
        ('ring', cut('enemies/enemy_grunt.png'), 'What it solves', 'A full base-builder with nothing to install and no waiting: upgrades are instant, waves start when you are ready.'),
        ('ring', REPO + '/docs/branding/app_icon.png', 'Who it is for', 'Fans of Clash of Clans and Bloons TD style games and of the Italian Brainrot memes, on desktop, phone or tablet.')]
for i, (_, img, t, d) in enumerate(rows):
    y = 2.0 + i * 1.6
    shape(sl, 0.6, y + 0.1, 1.15, 1.15, geom='ellipse', fill=DARK, alpha=85, line=GOLD, lw=2.25, name='icon-ring')
    pic(sl, img if img.endswith('app_icon.png') is False else cut(img, 300), 0.72, y + 0.2, fit=(0.91, 0.95), valign='center', name='icon')
    text(sl, 1.95, y, 3.3, 1.4, [para((t, 20, 'FFFFFF', 'Lilita One'), after=3), para((d, 13, 'F2EEE4', 'Calibri', True), line=95)], anchor='ctr')
framed(sl, shot('overview_village.png'), 5.55, 2.05, 7.2, name='shot', descr='A Village Hall 20 village on the forest-and-mountains map')
text(sl, 5.55, 6.25, 7.2, 0.35, para(('A fully built Village Hall 20 village', 12, STONE, 'Calibri', True), 'ctr'), anchor='ctr')
notes(sl, 'Overview. Italian Brainrot Tower Defense is a base-builder tower defense, a mix of Clash of Clans style village '
          'building and Bloons TD style endless waves. You mine Bitcoin, build and upgrade defenses, and press Start Wave when '
          'you are ready; every wave is tougher than the last, so the goal is to survive as long as you can. The problem it '
          'solves: a complete base-building game that runs free in any browser, with nothing to install and instant upgrades '
          'instead of build timers. It is for players who like those kinds of games and the Italian Brainrot memes its '
          'characters come from, on desktop, phones and tablets. The picture is a fully built Village Hall 20 village.')

# ------------------------------------------------------------------------------------------------ 4. Requirements and scope
sl = new_slide(GREEN_BG, 'From plan to v0.15.10', 'Every addition came from the team\'s original backlog.', section='SCOPE')
cols = [(0.75, 3.35, 'l'), (4.25, 2.45, 'ctr'), (6.8, 2.75, 'ctr'), (9.65, 3.0, 'ctr')]
head = ['', 'Charter (the plan)', 'First commit (MVP)', 'v0.15.10 (now)']
for (x, w, al), t in zip(cols, head):
    text(sl, x, 1.92, w, 0.4, para((t, 16, GOLD, 'Lilita One'), al), anchor='ctr')
data = [('Village Halls', '5', '10', '20'),
        ('Enemy types', '4', '9', '24'),
        ('Building types', '7', '14', '24'),
        ('Levels per building', '5', '10 for most', '10 (Village Hall 20)'),
        ('Defenses and traps', '4', '9', '11 (10 can merge)'),
        ('Heroes', '0', '0', '3'),
        ('Online accounts', 'Out of scope', 'Yes', 'Yes, one device at a time'),
        ('Automated tests', '9 modules planned', '275', '948')]
for i, row in enumerate(data):
    y = 2.4 + i * 0.555
    shape(sl, 0.55, y, 12.25, 0.47, adj=17000, fill=DARK, alpha=78, line=GOLD if i % 2 == 0 else STONE, lw=1.25, name='row')
    shape(sl, 9.6, y + 0.05, 3.1, 0.37, adj=50000, fill=GOLD, alpha=22, name='hl')
    for j, ((x, w, al), v) in enumerate(zip(cols, row)):
        if j == 0: p_ = para((v, 15, 'FFFFFF', 'Lilita One'), al)
        elif j == 3: p_ = para((v, 15, GOLD, 'Calibri', True), al)
        else: p_ = para((v, 15, 'FFFFFF', 'Calibri', True), al)
        text(sl, x, y, w, 0.47, p_, anchor='ctr')
notes(sl, 'Requirements and scope. The Build Charter was our original requirements document: 5 Village Halls, 4 enemy types, '
          '7 building types, 5 levels each, and no accounts or servers. Brady remembers the plan as 5 Village Halls, 5 enemy '
          'types, 5 upgrade levels and a couple of buildings, which matches the charter. Our first commit was the minimum viable '
          'product, and it already doubled that: 10 Village Halls, 14 building types, 9 enemies, online accounts and 275 '
          'automated tests. Since then the game grew to 20 Village Halls, 24 enemy types, 24 building types, 11 defenses of which '
          '10 can merge, 3 heroes, 29 achievements and 948 tests in 89 files. The team\'s statement is that this growth came from '
          'ideas on the original backlog, delivered release by release. The next slides show what shipped.')

# ------------------------------------------------------------------------------------------------ 5. Build vs enemies
sl = new_slide(PURPLE_BG, 'Build defenses. Stop the brainrot.', '24 enemy types attack. 11 defenses and traps fight back.', section='SCOPE')
text(sl, 0.55, 1.88, 5, 0.35, para(('WHAT ATTACKS', 16, RED, 'Lilita One')), anchor='ctr')
enemies = [('enemies/enemy_grunt.png', 'Tung Tung Tung Sahur', 'The everyday foot soldier'),
           ('enemies/enemy_bomber.png', 'Bombadillo Crocadillo', 'Flies over walls, drops bombs'),
           ('enemies/enemy_babycar.png', 'Da Baby Car', 'Raid boss; bursts into troops'),
           ('enemies/enemy_grimace.png', 'Grimace Golem', 'Goo trail makes troops angrier')]
for i, (img, t, d) in enumerate(enemies):
    x = 0.55 + i * 3.08
    card(sl, x, 2.28, 2.9, 2.0, RED)
    glow(sl, x + 0.45, 2.42, 2.0, 1.05, RED)
    pic(sl, cut(img), x + 0.2, 2.36, fit=(2.5, 1.12), name=t)
    card_text(sl, x + 0.1, 3.52, 2.7, 0.75, t, d, TINT[RED], 16, 12)
text(sl, 0.55, 4.36, 5, 0.35, para(('WHAT DEFENDS', 16, GREEN, 'Lilita One')), anchor='ctr')
blds = [('buildings/bld_cannon_lv5.png', 'Cannon', 'Heavy shots at ground enemies'),
        ('buildings/bld_archer_lv5.png', 'Locklair Tower', 'Fast arrows, ground and air'),
        ('buildings/bld_ksi_lv5.png', 'KSI Tower', 'Ice bottles slow enemies down'),
        ('buildings/bld_catapult_lv5.png', 'The Diddypult', 'Baby-oil pools that slow')]
for i, (img, t, d) in enumerate(blds):
    x = 0.55 + i * 3.08
    card(sl, x, 4.76, 2.9, 1.9, GREEN)
    glow(sl, x + 0.45, 4.9, 2.0, 0.95, GREEN)
    pic(sl, cut(img), x + 0.2, 4.84, fit=(2.5, 1.02), name=t)
    card_text(sl, x + 0.1, 5.9, 2.7, 0.75, t, d, TINT[GREEN], 16, 12)
text(sl, 0.55, 6.74, 11.5, 0.3, para(('Enemy ideas by Brady Messick, with input from Robert  ·  Building ideas by Brady Messick  ·  Art by Brady Messick and Cole Martin', 11, STONE, 'Calibri', True)), anchor='ctr', name='credit')
notes(sl, 'Requirements and scope: what shipped. Waves bring 24 enemy types, from Tung Tung Tung Sahur, the everyday foot '
          'soldier, to flying bombers, the Da Baby Car raid boss and Grimace Golem, whose goo trail makes other troops angrier. '
          'Against them you build 11 defenses and traps, like the Cannon, the Locklair Tower, the KSI Tower that slows enemies, '
          'and the Diddypult. The enemy ideas are Brady\'s, with input from Robert; the building ideas are Brady\'s; the art is '
          'by Brady Messick and Cole Martin.')

# ------------------------------------------------------------------------------------------------ 6. Heroes and spells
sl = new_slide(GREEN_BG, 'Heroes and spells join the fight.', 'Three heroes level up to 20. Six snack spells are brewed at the Fuel Station.', section='SCOPE')
heroes = [('heroes/hero_brisket_attack.png', 'Brisket King', 'Brisket Feast heals him and slams nearby enemies', 'VH 4'),
          ('heroes/hero_queen_attack.png', 'Hatsune Queen', 'Crossbow for ground and air; Encore Cloak', 'VH 8'),
          ('buildings/bld_mageAltar_lv5.png', 'Locklair Mage', 'A statue hero: staff zaps, healing aura, Arcane Aegis', 'VH 10')]
for i, (img, t, d, vh) in enumerate(heroes):
    x = 0.55 + i * 2.95
    card(sl, x, 1.95, 2.78, 4.85, ORANGE)
    glow(sl, x + 0.3, 2.45, 2.18, 2.6, ORANGE)
    pic(sl, cut(img, 800), x + 0.15, 2.35, fit=(2.48, 2.85), name=t)
    tag(sl, x + 0.12, 2.07, 'HERO', ORANGE, 0.82)
    tag(sl, x + 2.78 - 0.94, 2.07, vh, DARK, 0.82)
    card_text(sl, x + 0.1, 5.4, 2.58, 1.35, t, d, TINT[ORANGE], 18, 13)
x0 = 9.45
card(sl, x0, 1.95, 3.35, 4.85, PURPLE)
pic(sl, cut('buildings/bld_fuelStation_lv4.png'), x0 + 0.5, 2.1, fit=(2.35, 1.6), name='Fuel Station')
text(sl, x0 + 0.1, 3.75, 3.15, 0.4, para(('Fuel Station', 18, 'FFFFFF', 'Lilita One'), 'ctr'), anchor='ctr')
spells = [('rage', 'Karuba Coffee'), ('heal', 'Donut'), ('freeze', 'Ice Bag'), ('heat', 'Spicy Tornado'), ('invisibility', 'Chocolate Milk'), ('lightning', 'Energy Drink')]
for i, (k, n) in enumerate(spells):
    cx = x0 + 0.2 + (i % 3) * 1.0; cy = 4.25 + (i // 3) * 1.2
    pic(sl, cut(f'spells/ui_spell_{k}.png', 300), cx, cy, fit=(0.95, 0.7), valign='center', name=n)
    text(sl, cx - 0.05, cy + 0.72, 1.05, 0.4, para((n, 10.5, TINT[PURPLE], 'Calibri', True), 'ctr', line=90), anchor='t')
notes(sl, 'Requirements and scope: what shipped. Three heroes fight beside your defenses and level up to 20: the Brisket King '
          'from Village Hall 4, whose Brisket Feast heals him and slams nearby enemies; the Hatsune Queen from Village Hall 8, '
          'with a crossbow that hits ground and air and her Encore Cloak; and the Locklair Mage from Village Hall 10, a statue '
          'hero who zaps enemies, heals buildings and can make them invincible for a moment. The Fuel Station brews six snack '
          'spells, like Karuba Coffee for rage and the Ice Bag to freeze, which you cast from the hotbar during a wave.')

# ------------------------------------------------------------------------------------------------ 7. Merging
sl = new_slide(PURPLE_BG, 'Two maxed towers. One giant.', '10 defenses can merge, each with a special ability and 5 Mastery tiers.', section='SCOPE')
merged = [('bld_cannon_merged_dl', 'Mega Cannon', 'Rolling Thunder'), ('bld_archer_merged', 'Locklair Citadel', 'Ballista Bolt'),
          ('bld_mortar_merged', 'Litman Triple Mortar', 'Triple Strike'), ('bld_firework_merged_left', 'Missile Silo', 'Sky Net'),
          ('bld_wizard_merged', 'Gandolf the Grand', 'You Shall Not Pass'), ('bld_flock_merged', 'F.L.O.C.K Mothership', 'Triple Zap'),
          ('bld_spear_merged_dl', 'Harpoon Ballista', 'Reel In'), ('bld_ksi_merged', 'KSI Frost Fortress', 'Shatter'),
          ('bld_catapult_merged', 'Diddy Trebuchet', 'Barrel Burst'), ('bld_ra_merged', 'Great Pyramid of Rah', 'Solar Lance')]
for i, (img, t, ab) in enumerate(merged):
    x = 0.55 + (i % 5) * 2.47; y = 1.95 + (i // 5) * 2.4
    card(sl, x, y, 2.3, 2.25, GOLD)
    glow(sl, x + 0.3, y + 0.18, 1.7, 1.15, GOLD)
    pic(sl, cut(f'buildings/{img}.png'), x + 0.2, y + 0.1, fit=(1.9, 1.28), name=t)
    card_text(sl, x + 0.08, y + 1.45, 2.14, 0.78, t, ab, TINT[GOLD], 14, 12)
text(sl, 0.55, 6.78, 11.5, 0.3, para(('Building ideas by Brady Messick  ·  Art by Brady Messick and Cole Martin', 11, STONE, 'Calibri', True)), anchor='ctr', name='credit')
notes(sl, 'Requirements and scope: what shipped. Late in the game two top-level copies of a defense can merge into one giant '
          'building. Ten defenses can merge, and each merged form has its own special ability, like the Mega Cannon\'s Rolling '
          'Thunder or the KSI Frost Fortress, whose chilled enemies shatter. Each merged tower also has five gold Mastery tiers '
          'in the RV Lab. This was one of the backlog ideas delivered in the sixth sprint.')

# ------------------------------------------------------------------------------------------------ 8. Online
sl = new_slide(GREEN_BG, 'Climb the leagues. Visit any village.', 'Accounts, cloud saves for 5 villages, 29 achievements, one device at a time.', section='SCOPE')
framed(sl, shot('leaderboard.png'), 0.6, 2.05, 5.95, name='leaderboard', descr='The leaderboard, one row per village')
framed(sl, shot('playercard_nodate.png'), 6.8, 2.05, 5.95, rim=PURPLE, name='player card', descr='A player card with Visit buttons')
text(sl, 0.6, 5.35, 5.95, 0.3, para(('Leaderboard: every village by furthest wave', 12, STONE, 'Calibri', True), 'ctr'), anchor='ctr')
text(sl, 6.8, 4.65, 5.95, 0.3, para(('Player card: profile, villages, Visit', 12, STONE, 'Calibri', True), 'ctr'), anchor='ctr')
leagues = [('bronze', 'Bronze', 5), ('silver', 'Silver', 20), ('gold', 'Gold', 40), ('crystal', 'Crystal', 70), ('champion', 'Champion', 110), ('warlord', 'WarLord', 160)]
for i, (k, n, w) in enumerate(leagues):
    x = 0.7 + i * 2.05
    pic(sl, cut(f'ui/ui_league_{k}.png', 260), x, 5.85, fit=(0.75, 0.8), valign='center', name=n + ' league')
    text(sl, x + 0.8, 5.88, 1.2, 0.38, para((n, 16, 'FFFFFF', 'Lilita One')), anchor='ctr')
    text(sl, x + 0.8, 6.25, 1.2, 0.33, para((f'wave {w}', 13, GOLD, 'Calibri', True)), anchor='ctr')
notes(sl, 'Requirements and scope: what shipped. The charter had no accounts at all; the first commit already added them. '
          'Players sign up, and each account keeps up to five villages saved online, each with its own achievements, 29 in all. '
          'Your furthest wave puts you in one of six leagues, from Bronze at wave 5 to WarLord at wave 160. The leaderboard '
          'ranks every village, and from a player card you can visit their villages. Since v0.15.4 an account plays on one '
          'device at a time, so two devices can never overwrite the same village. The names in these screenshots are test '
          'accounts on a local copy, not real players.')

# ------------------------------------------------------------------------------------------------ 9. Technology stack
sl = new_slide(GREEN_BG, 'Technology stack', 'Front-end and back-end design by Brady Messick.', section='TECH STACK')
tech = [('JS', 'Phaser 3', 'JavaScript game engine: drawing, scenes, input, camera and sound'),
        ('V', 'Vite + Vitest', 'Dev server and build; automated tests with npm test'),
        ('DB', 'Supabase', 'Accounts, cloud saves, achievements and the leaderboard'),
        ('CI', 'GitHub Actions + Pages', 'Every push to main is tested, built and published')]
for i, (ini, t, d) in enumerate(tech):
    x = 0.55 + i * 3.1
    card(sl, x, 1.95, 2.92, 3.25, GOLD if i == 0 else STONE)
    shape(sl, x + 0.76, 2.15, 1.4, 1.4, geom='ellipse', fill=GOLD, line=DARK, lw=2, name='avatar')
    text(sl, x + 0.76, 2.15, 1.4, 1.4, para((ini, 36, DARK, 'Lilita One'), 'ctr'), anchor='ctr')
    card_text(sl, x + 0.12, 3.7, 2.68, 1.45, t, d, 'F2EEE4', 19, 13)
shape(sl, 0.55, 5.4, 12.25, 1.45, adj=11429, fill=DARK, alpha=78, line=GOLD, lw=2, name='band')
text(sl, 0.85, 5.55, 4.6, 0.4, para(('HOW WE BUILT IT', 20, GOLD, 'Lilita One')))
text(sl, 0.85, 6.0, 4.6, 0.75, para(('Front-end and back-end design by Brady Messick', 15, 'FFFFFF', 'Calibri', True)), anchor='t')
text(sl, 5.65, 5.55, 6.95, 1.2, [para(('Game rules are plain JavaScript modules, tested without a browser.', 14, 'F2EEE4', 'Calibri', True), after=4),
                                  para(('The code was written with an AI assistant (Claude) working under Brady\'s direction.', 14, 'F2EEE4', 'Calibri', True))], anchor='ctr')
notes(sl, 'Technology stack. The game is written in JavaScript with the Phaser 3 game engine. Vite runs the development server '
          'and builds the site, and Vitest runs the automated tests. Supabase holds the accounts, cloud saves, achievements and '
          'leaderboard, protected by row-level security rules, and the game can also run offline. GitHub Actions tests and builds '
          'every push to main and publishes it to GitHub Pages. Brady Messick designed both the front end and the back end. '
          'Following our charter, every game rule is a plain JavaScript module that never touches the engine, so the tests can '
          'check the rules without a browser. The code was written with an AI coding assistant, Claude, under Brady\'s direction.')

# ------------------------------------------------------------------------------------------------ 10. Live demo
sl = new_slide(PURPLE_BG, 'Live demo', 'Played live on the team\'s real account.', section='LIVE DEMO')
steps = ['Open the live site, check the version in the corner, tap to start',
         'Signed in as Kebahon: open What\'s New',
         'Start Game, then Collect All from the mines',
         'Upgrade a building in the new Upgrade window',
         'RV Lab: research a perk for a defense',
         'Fuel Station: brew a spell',
         'Start Wave: speed it up, cast the spell, use a hero ability',
         'Clear the wave: stars and free rebuilds',
         'Pause, then Save and Quit',
         'Leaderboard: open a player\'s profile, visit a village']
for i, st in enumerate(steps):
    y = 1.95 + i * 0.5
    shape(sl, 0.55, y, 6.95, 0.44, adj=30000, fill=DARK, alpha=78, line=GOLD, lw=1.25, name='step')
    shape(sl, 0.62, y + 0.04, 0.36, 0.36, geom='ellipse', fill=GOLD, line=DARK, lw=1, name='stepnum')
    text(sl, 0.62, y + 0.04, 0.36, 0.36, para((str(i + 1), 13, DARK, 'Lilita One'), 'ctr'), anchor='ctr')
    text(sl, 1.12, y, 6.3, 0.44, para((st, 14, 'FFFFFF', 'Calibri', True)), anchor='ctr')
h = framed(sl, shot('battle.png'), 7.85, 2.0, 4.95, name='battle', descr='A wave attacking a Village Hall 9 village')
text(sl, 7.85, 2.0 + h + 0.12, 4.95, 0.3, para(('A wave in progress', 12, STONE, 'Calibri', True), 'ctr'), anchor='ctr')
chip(sl, 7.85, 2.0 + h + 0.6, 4.95, 0.5, 'Backup: Play Offline or a local copy', GOLD, 14)
chip(sl, 7.85, 2.0 + h + 1.25, 4.95, 0.5, 'Backup: recorded clips and screenshots', GOLD, 14)
notes(sl, 'Live demo. We switch to the browser and play on the team\'s real account, Kebahon, on the live site. Follow the '
          'numbered steps: check the version in the bottom-left corner (it should read v0.15.10), open What\'s New, collect, upgrade a building in the '
          'Upgrade window, research a perk in the RV Lab, brew a spell, then start a wave, speed it up and use a spell and a hero '
          'ability. After the wave, show the stars and the free rebuilds, press Save and Quit, and finish on the title screen '
          'with the leaderboard, a player\'s profile and a village visit. If the network or the online service is down, use Play Offline or a local copy, '
          'and fall back to recorded clips. The full script and the backup plan are in the demo checklist.')

# ------------------------------------------------------------------------------------------------ 11. User stories
sl = new_slide(GREEN_BG, 'User stories', 'One per feature group, with acceptance criteria checked by tests.', section='PROCESS')
stories = [('S1-10', 'As a player, I want to sign in and keep several villages.', 'Up to 5 villages per account, each with its own save.'),
           ('S6-02', 'As a player, I want to merge two max-level defenses into a stronger one, so that I have a late-game goal.', 'Merging and Mastery: 75 automated tests.'),
           ('FS-18', 'As a player, I want my account open on only one device at a time, so that two devices never overwrite my village.', 'Newest login wins; the old device cannot save.')]
for i, (cid, st, ac) in enumerate(stories):
    x = 0.55 + i * 3.05
    card(sl, x, 1.95, 2.88, 4.25, PURPLE)
    tag(sl, x + 0.15, 2.1, cid, PURPLE, 0.95)
    text(sl, x + 0.2, 2.6, 2.5, 2.3, para((st, 17, 'FFFFFF', 'Calibri', True), line=100), anchor='t')
    shape(sl, x + 0.15, 5.0, 2.58, 1.05, adj=12000, fill=PURPLE, alpha=22, name='accept')
    text(sl, x + 0.25, 5.03, 2.4, 1.0, [para(('Acceptance', 12, GOLD, 'Lilita One'), after=1), para((ac, 12, TINT[PURPLE], 'Calibri', True), line=95)], anchor='ctr')
x0 = 9.75
card(sl, x0, 1.95, 3.05, 4.25, GOLD)
text(sl, x0, 2.1, 3.05, 1.0, para(('57', 54, GOLD, 'Lilita One'), 'ctr'), anchor='ctr')
text(sl, x0 + 0.15, 3.1, 2.75, 0.6, para(('user stories with acceptance criteria', 14, 'FFFFFF', 'Calibri', True), 'ctr'), anchor='t')
text(sl, x0, 3.85, 3.05, 1.0, para(('123', 54, GOLD, 'Lilita One'), 'ctr'), anchor='ctr')
text(sl, x0 + 0.15, 4.85, 2.75, 0.6, para(('Kanban cards, each with a user story', 14, 'FFFFFF', 'Calibri', True), 'ctr'), anchor='t')
text(sl, 0.55, 6.4, 12.25, 0.35, para(('Reconstructed from the repository; the team planned in Jira.', 13, STONE, 'Calibri', True, True)), anchor='ctr', name='label')
notes(sl, 'Software engineering process: user stories. Every feature group has a user story in the form "As a player, I want '
          'something, so that some benefit", with acceptance criteria taken from the README and checked by named test files. '
          'Here are three: keeping several villages from the first commit, merging defenses from the sixth sprint, and one '
          'device per account from the final sprint. There are 57 stories with acceptance criteria and 123 cards on the board. '
          'To be clear: Nathan planned our priorities and sprints in Jira as business analyst, and that board is not available, '
          'so these stories and the board were reconstructed from the repository after the work shipped.')

# ------------------------------------------------------------------------------------------------ 12. Kanban
sl = new_slide(PURPLE_BG, 'Kanban board', 'Backlog, the final sprint, and one Done column per sprint.', section='PROCESS')
h = framed(sl, A + 'kanban_board.png', 0.6, 2.0, 8.3, name='kanban', descr='The Kanban board, reconstructed from the repository')
text(sl, 0.6, 2.0 + h + 0.12, 8.3, 0.3, para(('Reconstructed from the repository; the team planned in Jira.', 13, STONE, 'Calibri', True, True), 'ctr'), anchor='ctr', name='label')
card(sl, 9.25, 2.0, 3.55, 2.2, GOLD)
text(sl, 9.25, 2.1, 3.55, 0.9, para(('13 columns', 30, GOLD, 'Lilita One'), 'ctr'), anchor='ctr')
text(sl, 9.25, 2.95, 3.55, 0.9, para(('123 cards', 30, 'FFFFFF', 'Lilita One'), 'ctr'), anchor='ctr')
chip(sl, 9.25, 4.45, 3.55, 0.5, 'Backlog: only work not done', RED, 13)
chip(sl, 9.25, 5.1, 3.55, 0.5, 'Final sprint: To Do, Doing, Testing', GOLD, 13)
chip(sl, 9.25, 5.75, 3.55, 0.5, 'Done: Sprint 1 (MVP) to Final', GREEN, 13)
notes(sl, 'Software engineering process: Kanban. The board has a Backlog column with only the work that is not done, the final '
          'sprint\'s To Do, In Progress and Testing columns, and a Done column for every sprint, from Sprint 1, the minimum '
          'viable product, to the final sprint. Every shipped card after the first commit carries a "from original backlog" '
          'tag, which is the team\'s statement. It has 123 cards in 13 columns. The board was reconstructed from the git '
          'history and the team\'s six feature lists; the team planned in Jira, which is not available.')

# ------------------------------------------------------------------------------------------------ 13. Sprints
sl = new_slide(GREEN_BG, 'Nine sprints, one release at a time', 'Each team feature list became the next sprint.', section='PROCESS')
sprints = [('1', 'MVP', 'First commit', 'Playable game, accounts, 275 tests'),
           ('2', 'v0.3-0.4', '', 'RV Lab research, first hero, touch'),
           ('3', 'v0.5', 'List 1', 'Spells, Spear Thrower, rebalance'),
           ('4', 'v0.6', 'List 2', 'KSI Tower, 5 enemies, What\'s New'),
           ('5', 'v0.7', 'List 3', 'Village visits, themed waves'),
           ('6', 'v0.8', 'List 4', 'Second hero, merging, Halls 12-15'),
           ('7', 'v0.9-0.12', 'List 5', 'New map, Halls 16-20, third hero'),
           ('8', 'v0.12.5-0.14', 'List 6', 'Shakes economy, Storage levels'),
           ('F', 'v0.15', 'List 6 + Phase 3', 'Upgrade window, one device, testing')]
step = 12.25 / 9
shape(sl, 0.55 + step / 2, 2.38, step * 8, 0.06, geom='rect', fill=GOLD, name='timeline')
for i, (n, v, lst, d) in enumerate(sprints):
    cx = 0.55 + i * step + step / 2
    shape(sl, cx - 0.33, 2.08, 0.66, 0.66, geom='ellipse', fill=GOLD if n != 'F' else GREEN, line=DARK, lw=1.5, name='sprintnum')
    text(sl, cx - 0.33, 2.08, 0.66, 0.66, para((n, 20, DARK, 'Lilita One'), 'ctr'), anchor='ctr')
    x = 0.55 + i * step + 0.04
    card(sl, x, 3.0, step - 0.08, 2.3, GOLD if n != 'F' else GREEN)
    ps = [para((v, 15, GOLD, 'Lilita One'), 'ctr', after=4)]
    if lst: ps.append(para((lst, 11, STONE, 'Calibri', True), 'ctr', after=6))
    ps.append(para((d, 13, 'FFFFFF', 'Calibri', True), 'ctr', line=95))
    text(sl, x + 0.08, 3.12, step - 0.24, 2.12, ps, anchor='t')
shape(sl, 0.55, 5.5, 12.25, 0.95, adj=17000, fill=DARK, alpha=78, line=GOLD, lw=2, name='band')
text(sl, 0.8, 5.5, 2.6, 0.95, para(('EACH SPRINT', 18, GOLD, 'Lilita One')), anchor='ctr')
loop = ['The team plays and gives feedback', 'Brady writes it up as a feature list', 'Each item is built and tested', 'Released from main']
for j, t in enumerate(loop):
    x = 3.05 + j * 2.45
    chip(sl, x, 5.72, 2.2, 0.52, t, GOLD if j < 3 else GREEN, 12)
    if j < 3: shape(sl, x + 2.22, 5.88, 0.2, 0.2, geom='triangle', fill=GOLD, name='arrow').find('.//' + qn('a:xfrm')).set('rot', '5400000')
text(sl, 0.55, 6.6, 12.25, 0.35, para(('Reconstructed from the repository; the team planned its sprints in Jira.', 13, STONE, 'Calibri', True, True)), anchor='ctr', name='label')
notes(sl, 'Software engineering process: sprints. We grouped the history into nine sprints. Sprint 1 is the first commit, the '
          'minimum viable product. After that, Brady gathered the team\'s feedback into six written feature lists, and each '
          'list became the work of the next sprint: spells and the Spear Thrower, then the KSI Tower and new enemies, village '
          'visits, the second hero and merging, the new map and Village Halls up to 20, and the Shakes economy. The final sprint '
          'is v0.15: the new upgrade and merge windows, one device per account, and the Phase 3 testing, cleanup and '
          'documentation. The sprint grouping was reconstructed from the repository; the team planned its sprints in Jira.')

# ------------------------------------------------------------------------------------------------ 14. Final sprint
sl = new_slide(PURPLE_BG, 'Final sprint: polish and proof', 'v0.15.0 to v0.15.10: new windows, safer saves, then testing and docs.', section='PROCESS')
shots3 = [('upgrade_window.png', 'Upgrade window: see the next level first'), ('merge_window.png', 'Merge window: the giant before you pay'), ('info_panel.png', 'Info panel in the same style')]
xs = [0.6, 4.75, 8.9]
for (f, cap), x in zip(shots3, xs):
    p_ = shot(f)
    ar = aspect(p_)
    w = min(3.85, 2.75 * ar)
    xx = x + (3.85 - w) / 2
    framed(sl, p_, xx, 2.0, w, rim=GOLD, name=cap, descr=cap)
    text(sl, x, 4.88, 3.85, 0.35, para((cap, 13, 'FFFFFF', 'Calibri', True), 'ctr'), anchor='ctr')
shape(sl, 0.55, 5.4, 12.25, 1.45, adj=11429, fill=DARK, alpha=78, line=GOLD, lw=2, name='band')
text(sl, 0.85, 5.52, 3.4, 0.4, para(('ALSO SHIPPED', 20, GOLD, 'Lilita One')))
text(sl, 0.85, 5.95, 3.6, 0.8, para(('Brady\'s requests after the code freeze, plus fixes found in testing', 13, STONE, 'Calibri', True)), anchor='t')
text(sl, 4.6, 5.47, 8.0, 1.36, [para(('One device at a time per account  ·  Unreadable saves kept safe  ·  Edit Mode in one row', 13, 'FFFFFF', 'Calibri', True), after=3),
                               para(('Buy buttons show what you can afford  ·  30% more Shakes  ·  Storage-full alerts', 13, 'FFFFFF', 'Calibri', True), after=3),
                               para(('Enemy abilities in How to Play  ·  New startup jingle, hero sound and ability icons', 13, 'FFFFFF', 'Calibri', True), after=3),
                               para(('Phase 3: full test run, cleanup, README, report, deck and trailer', 13, GOLD, 'Calibri', True))], anchor='ctr')
notes(sl, 'Software engineering process: the final sprint. The final sprint started with v0.15.0, which added the Upgrade '
          'window that shows the next level before you buy, the Merge window, per-village achievements and Collect All. After '
          'the code freeze Brady asked for a short list of changes, shipped as v0.15.4: one device at a time per account, buy '
          'buttons that show whether you can afford them, the Info panel in the upgrade window\'s style, and the Edit Mode '
          'controls in one row. Our Phase 3 testing then found that an unreadable save could be replaced without a warning; '
          'v0.15.5 fixes that and closes a gap in the one-device rule. Brady\'s last requests followed as small patches: '
          'v0.15.6 gives Shake Collectors and Shake Storages 30% more; v0.15.7 tells you when a storage is full as you '
          'collect and fixes an owner\'s name shown twice on visits; v0.15.8 adds every special enemy\'s ability to How to '
          'Play, a new startup jingle, a new Encore Cloak sound for the Hatsune Queen and a whole first village name for long '
          'usernames; v0.15.9 brings new ability icons '
          'for enemies and heroes, and v0.15.10 shows over the Locklair Mage when his Arcane Aegis is ready. '
          'The rest of the sprint is testing, cleanup, the README, the report, this deck and the trailer.')

# ------------------------------------------------------------------------------------------------ 15. Version control
sl = new_slide(GREEN_BG, 'Version control: trunk-based', 'Small commits straight to main; every release deployed from main.', section='PROCESS')
tiles = [('71', 'Commits', 'All on one branch, main, the trunk'),
         ('54', 'Release commits', 'Each starts with its version, "vX.Y.Z: ..."'),
         ('55', 'Changelog versions', 'From the first commit to v0.15.10'),
         ('1', 'Branch', 'No long-lived feature branches; every push tested and deployed')]
for i, (num, t, d) in enumerate(tiles):
    x = 0.55 + i * 3.1
    card(sl, x, 1.95, 2.92, 4.85, GOLD if i != 3 else GREEN)
    shape(sl, x + 0.36, 2.25, 2.2, 2.2, geom='ellipse', fill=GOLD, alpha=22, name='glow')
    text(sl, x, 2.25, 2.92, 2.2, para((num, 66, GOLD, 'Lilita One'), 'ctr'), anchor='ctr')
    text(sl, x + 0.12, 4.65, 2.68, 0.55, para((t, 22, 'FFFFFF', 'Lilita One'), 'ctr'), anchor='ctr')
    text(sl, x + 0.22, 5.25, 2.48, 1.4, para((d, 14, 'F2EEE4', 'Calibri', True), 'ctr'), anchor='t')
notes(sl, 'Software engineering process: version control. We used trunk-based development: one Git repository on GitHub with '
          'a single branch, main, and small, releasable commits made straight to it instead of long-lived feature branches. '
          'Each release is a version commit whose message starts with its version; 54 of the 71 commits are releases, and the '
          'changelog records 55 versions. Every push to main runs the tests, builds the site and publishes it, so main is always '
          'what players see. All commits were made from one GitHub account, Brady\'s, so the commit count shows the project\'s '
          'history, not each member\'s share of the work.')

# ------------------------------------------------------------------------------------------------ 16. Testing
sl = new_slide(PURPLE_BG, 'Testing', '89 test files and 948 automated tests, all passing at v0.15.10.', section='PROCESS')
card(sl, 0.55, 1.95, 7.6, 4.85, GOLD)
text(sl, 0.8, 2.05, 7.1, 0.45, para(('Automated tests', 20, GOLD, 'Lilita One')), anchor='ctr')
cd = CategoryChartData()
cd.categories = ['First commit (MVP)', 'Code freeze (v0.15.3)', 'v0.15.6', 'v0.15.10']
cd.add_series('Tests', (275, 910, 930, 948))
gf = sl.s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, E(0.8), E(2.55), E(7.1), E(4.1), cd)
gf.name = 'tests chart'
ch = gf.chart
ch.has_legend = False
ch.has_title = False
pl = ch.plots[0]
pl.gap_width = 70
pl.has_data_labels = True
dl = pl.data_labels
dl.number_format = '#,##0'; dl.number_format_is_linked = False
dl.position = XL_LABEL_POSITION.OUTSIDE_END
dl.font.size = Pt(20); dl.font.bold = True; dl.font.color.rgb = RGBColor.from_string(GOLD); dl.font.name = 'Calibri'
ser = pl.series[0]
ser.format.fill.solid(); ser.format.fill.fore_color.rgb = RGBColor.from_string(GOLD)
ser.format.line.color.rgb = RGBColor.from_string(DARK)
va = ch.value_axis
va.visible = False; va.has_major_gridlines = False; va.maximum_scale = 1100; va.minimum_scale = 0
ca = ch.category_axis
ca.tick_labels.font.size = Pt(13); ca.tick_labels.font.bold = True; ca.tick_labels.font.color.rgb = RGBColor.from_string('FFFFFF'); ca.tick_labels.font.name = 'Calibri'
ca.format.line.color.rgb = RGBColor.from_string(STONE)
ca.has_major_gridlines = False
card(sl, 8.45, 1.95, 4.35, 2.15, GREEN)
text(sl, 8.6, 2.05, 4.05, 0.75, para(('130', 40, GOLD, 'Lilita One'), 'ctr'), anchor='ctr')
text(sl, 8.6, 2.8, 4.05, 1.2, [para(('manual checklist cases on the live site and a real phone', 14, 'FFFFFF', 'Calibri', True), 'ctr', after=3),
                               para(('To be run by the team', 14, GOLD, 'Calibri', True), 'ctr')], anchor='t')
chip(sl, 8.45, 4.35, 4.35, 0.62, 'Agent-run browser walkthroughs of the main workflows', PURPLE, 13)
chip(sl, 8.45, 5.1, 4.35, 0.62, 'Edge cases: bad input, corrupt saves, phone sizes', PURPLE, 13)
chip(sl, 8.45, 5.85, 4.35, 0.62, 'Bugs found in testing fixed in v0.15.5 to v0.15.8', GREEN, 13)
notes(sl, 'Software engineering process: testing. The automated suite grew from 275 tests in 33 files at the first commit to '
          '948 tests in 89 files at v0.15.10, and all of them pass; the tests run on every push before the site is published. In '
          'Phase 3 an AI agent also walked through the main workflows in a browser against a local test copy, and tried edge '
          'cases like invalid sign-up input, corrupt saves, window sizes and phone width. Those runs are agent-run, not the '
          'team\'s. They found an unreadable-save problem and a gap in the one-device rule, both fixed in v0.15.5, and two village-name problems, fixed in v0.15.7 and v0.15.8. The manual '
          'checklist has 130 cases on the live site, with the real account and a real phone; it is written for Nathan and the '
          'team to run, and it has not been run yet.')

# ------------------------------------------------------------------------------------------------ 17-20. Team
team = [('BM', 'Brady Messick', 'Creator: concept and design', None,
         ['Created the game: the concept and the design',
          'Front-end and back-end design',
          'Building ideas, and enemy ideas with input from Robert',
          'Gathered the team\'s feedback into six feature lists, one per sprint',
          'Directed the AI-assisted development']),
        ('R', 'Robert', 'Gameplay ideas, playtesting and balancing',
         'My main role was helping playtest the game, coming up with gameplay ideas and characters and helping with balancing. '
         'I helped come up with ideas that would make the game fun for players. I also put in time testing the game and making sure it played well.', None),
        ('CM', 'Cole Martin', 'Game art, sound effects, UI/UX',
         'I was in charge of the UI/UX for this project. This included designing the aesthetics and gameplay of the game. I designed '
         'and developed numerous aesthetic and 3D items in Nano Banana and GPT Image 2.5. I made sure that all of the items including '
         'the towers, characters and enemies were appropriate for and adhered to the Italian Brainrot theme, and that there was an '
         'overall uniform aesthetic. Furthermore, I analysed how these items would work within the game and how the player would '
         'engage with them. I aimed to design a game that was not only visually appealing but was also clear and fun to play and '
         'furthermore had aesthetics in line with our project theme.', None),
        ('ND', 'Nathan DiCarlo', 'Testing and business analysis',
         'The main thing I did was to test the game to make sure that no huge errors came up. I was also a business analyst, using '
         'Jira to help make a priority list of what needed to be done and to make a plan for each of our sprints.', None)]
team_notes = [
    'Team. Brady Messick is the creator of the game: the concept and the design. He designed both the front end and the back end, '
    'came up with the building ideas and the enemy ideas, with input from Robert, gathered the team\'s feedback into the six '
    'feature lists that drove the sprints, and directed the AI-assisted development.',
    'Team. Robert\'s role is gameplay ideas, playtesting and balancing. In his words, he helped come up with gameplay ideas and '
    'characters that make the game fun, put time into testing it, and helped balance it.',
    'Team. Cole Martin handled the game art, sound effects and UI/UX. He designed the look of the towers, characters and enemies '
    'to fit the Italian Brainrot theme with one uniform style, and thought about how players would use them.',
    'Team. Nathan DiCarlo tested the game to catch major errors, and as the team\'s business analyst he kept the priority list '
    'and the sprint plans in Jira.']
rims = [GOLD, ORANGE, PURPLE, GREEN]
for k, ((ini, name, role, par_, bullets), tn) in enumerate(zip(team, team_notes)):
    sl = new_slide(GREEN_BG if k % 2 == 0 else PURPLE_BG, name, role + '.', section='TEAM')
    card(sl, 0.55, 1.95, 3.9, 4.85, rims[k])
    shape(sl, 1.4, 2.3, 2.2, 2.2, geom='ellipse', fill=GOLD, line=DARK, lw=2, name='avatar')
    text(sl, 1.4, 2.3, 2.2, 2.2, para((ini, 60, DARK, 'Lilita One'), 'ctr'), anchor='ctr')
    card_text(sl, 0.7, 4.8, 3.6, 1.8, name, role, TINT.get(rims[k], 'F2EEE4'), 26, 16)
    shape(sl, 4.7, 1.95, 8.1, 4.85, adj=6400, fill=DARK, alpha=78, line=GOLD, lw=2, name='band')
    if par_:
        size = 17 if len(par_) > 500 else 22
        text(sl, 5.05, 2.1, 7.4, 0.5, para(('IN THEIR OWN WORDS', 18, GOLD, 'Lilita One')), anchor='ctr')
        text(sl, 5.05, 2.7, 7.4, 3.95, para(('\u201c' + par_ + '\u201d', size, 'FFFFFF', 'Calibri', False), line=105), anchor='t')
    else:
        text(sl, 5.05, 2.1, 7.4, 0.5, para(('WHAT HE DID', 18, GOLD, 'Lilita One')), anchor='ctr')
        for j, b in enumerate(bullets):
            y = 2.8 + j * 0.76
            shape(sl, 5.1, y + 0.12, 0.3, 0.3, geom='ellipse', fill=GOLD, line=DARK, lw=1, name='dot')
            text(sl, 5.6, y, 6.95, 0.56, para((b, 19, 'FFFFFF', 'Calibri', True)), anchor='ctr')
    notes(sl, tn)

# ------------------------------------------------------------------------------------------------ 21. Challenges
sl = new_slide(GREEN_BG, 'Challenges', 'What the repository shows.', section='LESSONS')
chal = [(cut('enemies/enemy_breaker.png'), 'New features, new bugs', 'Version 0.8.0 needed twelve quick patches after it shipped'),
        (cut('ui/ui_stat_damage.png', 300), 'Balancing', 'Walls and newer systems are still first guesses, tuned by hand'),
        (cut('ui/ui_merge_gear.png', 300), 'Reviewing AI work', 'A second AI tool\'s changes were reviewed and reworked before v0.15.0'),
        (cut('ui/ui_start_button.png', 400), 'Browsers and sound', 'The startup jingle changed three releases in a row to handle blocked sound')]
for i, (img, t, d) in enumerate(chal):
    x = 0.55 + i * 3.1
    card(sl, x, 1.95, 2.92, 4.85, RED if i == 0 else STONE)
    glow(sl, x + 0.36, 2.25, 2.2, 2.2, RED)
    pic(sl, img, x + 0.56, 2.45, fit=(1.8, 1.8), valign='center', name=t)
    text(sl, x + 0.12, 4.65, 2.68, 0.6, para((t, 20, 'FFFFFF', 'Lilita One'), 'ctr'), anchor='ctr')
    text(sl, x + 0.2, 5.3, 2.52, 1.4, para((d, 14, 'F2EEE4', 'Calibri', True), 'ctr'), anchor='t')
notes(sl, 'Challenges and lessons learned. The repository shows the challenges we hit. New features kept bringing new bugs: '
          'version 0.8.0 needed twelve quick patches. Balancing was hard: the README still lists the balance '
          'of walls and the newer systems as first guesses, and the numbers were tuned by hand. Work prepared with a second AI '
          'tool, Codex, had to be reviewed and partly reworked before it shipped in v0.15.0. The startup jingle changed in three '
          'releases in a row while we worked out how browsers block sound after a refresh. And Phase 3 testing found a '
          'data-safety bug that earlier releases had missed: an unreadable save could be replaced without a warning.')

# ------------------------------------------------------------------------------------------------ 22. Lessons learned
sl = new_slide(PURPLE_BG, 'Lessons learned', 'In Brady\'s words.', section='LESSONS')
lessons = ['AI gets far more done, but good communication and planning before you start matter most.',
           'Use several AI agents and tools in sync to write prompts, make assets and review each other\'s work.',
           'Every new feature brings regressions: software engineering is planning, building and maintaining.',
           'Balancing a game is a huge part of making it, and very hard to do by yourself.',
           'Prompt agents clearly: good context, examples and a project charter, or the product falls apart.',
           'Project structure, documentation and version control let you try changes and roll them back.']
for i, l in enumerate(lessons):
    y = 1.95 + i * 0.8
    shape(sl, 0.55, y, 12.25, 0.68, adj=17073, fill=DARK, alpha=78, line=GOLD, lw=1.5, name='row')
    shape(sl, 0.65, y + 0.07, 0.54, 0.54, geom='ellipse', fill=GOLD, line=DARK, lw=1.25, name='num')
    text(sl, 0.65, y + 0.07, 0.54, 0.54, para((str(i + 1), 18, DARK, 'Lilita One'), 'ctr'), anchor='ctr')
    text(sl, 1.4, y, 11.25, 0.68, para((l, 17, 'FFFFFF', 'Calibri', True)), anchor='ctr')
notes(sl, 'Challenges and lessons learned, in Brady\'s words. First, AI lets you get much more done, but the most valuable part '
          'of a software project is good communication and good planning before you start: knowing what the project is and what '
          'needs to get done. Second, he learned to use multiple agents for separate jobs to manage context, to use plugins for '
          'specific tasks like making the trailer, and to have Codex, Claude and ChatGPT image generation create and improve '
          'prompts and assets and review each other\'s changes. Third, as we learned in class, every new feature makes the '
          'product regress, so you end up fixing many more bugs, which makes scaling hard to predict; software engineering is '
          'about planning, implementing and maintaining software over time. Fourth, balancing is a huge part of making games '
          'and very hard to do alone. Fifth, be specific and clear when prompting: keep good context, give examples, and have a '
          'project charter for the agent to reference, or the project falls apart. Sixth, project structure, documentation and '
          'version control matter: version control let him try changes and revert them, and documentation tells other '
          'developers and users what is going on.')

# ------------------------------------------------------------------------------------------------ 23. Future improvements
sl = new_slide(GREEN_BG, 'Future improvements', 'Straight from the backlog.', section='FUTURE')
fut = [(cut('buildings/bld_townHall_lv5.png'), 'Late-game goals', 'Lives or a free retry, milestone rewards, more to spend Shakes on'),
       (cut('enemies/enemy_tank.png'), 'Playtest the balance', 'Walls and newer systems are still first guesses'),
       (cut('buildings/bld_rvlab_lv5.png'), 'One source of numbers', 'Bring the balance sheet back; no hidden values in code'),
       (cut(REPO + '/docs/branding/app_icon.png', 400), 'Run the checklist', 'Live site, real phone, two devices for the one-device rule')]
for i, (img, t, d) in enumerate(fut):
    x = 0.55 + i * 3.1
    card(sl, x, 1.95, 2.92, 4.85, BLUE)
    glow(sl, x + 0.36, 2.35, 2.2, 2.4, BLUE)
    tag(sl, x + 0.12, 2.07, 'BACKLOG', BLUE, 1.1)
    pic(sl, img, x + 0.36, 2.5, fit=(2.2, 2.0), valign='center', name=t)
    text(sl, x + 0.12, 4.7, 2.68, 0.6, para((t, 20, 'FFFFFF', 'Lilita One'), 'ctr'), anchor='ctr')
    text(sl, x + 0.2, 5.35, 2.52, 1.35, para((d, 14, TINT[BLUE], 'Calibri', True), 'ctr'), anchor='t')
notes(sl, 'Future improvements. These come straight from the Backlog column and the final sprint plan. First, late-game goals: '
          'whether Retry stays free or a run gets lives, milestone rewards, and something to spend Shakes on once every research '
          'tree is full. Second, structured playtesting of the balance, since wall and newer-system numbers are still first '
          'guesses. Third, one source of truth for balance numbers instead of hand edits. Fourth, the team runs the manual '
          'checklist on the live site, a real phone and two devices. Smaller items: renaming internal code names to match what '
          'players see, and letting older versions read the newest save format.')

# ------------------------------------------------------------------------------------------------ 24. Play Now
sl = new_slide(27, layout='Title', number=False)
src27 = OLD[26]
for sh in src27.shapes:
    if sh.name.startswith('bg-enemy') or sh.name in ('ctaband-758', 'disclaimer-762'):
        sl.s.shapes._spTree.append(clone_el(src27, sh._element, sl))
qs = 3.75
qx, qy = (13.333 - qs) / 2, 0.42
shape(sl, qx - 0.12, qy - 0.12, qs + 0.24, qs + 0.24, adj=8000, fill='FFFFFF', line=GOLD, lw=3, shadow=True, name='qrframe')
pic(sl, A + 'qr.png', qx, qy, qs, qs, name='QR code', descr='QR code for https://bmessick102.github.io/BrainRot-Tower-Defense/')
for sh in src27.shapes:
    if sh.name in ('cta-759', 'link-760', 'platforms-761'):
        el = clone_el(src27, sh._element, sl); sl.s.shapes._spTree.append(el)
        t = el.findall('.//' + qn('a:t'))
        if sh.name == 'cta-759': t[0].text = 'Play Now'
        if sh.name == 'platforms-761': t[0].text = 'Sign up for a free account to play. Desktop, phones and tablets.'
notes(sl, 'Play now. Scan the QR code or open bmessick102.github.io/BrainRot-Tower-Defense in any browser, on a computer, '
          'phone or tablet. Players sign up for a free account to play. Thank you for watching; we are happy to take questions.')

# ------------------------------------------------------------------------------------------------ drop the old slides
sldIdLst = prs.slides._sldIdLst
for sldId in list(sldIdLst)[:len(OLD)]:
    prs.part.drop_rel(sldId.rId)
    sldIdLst.remove(sldId)
prs.core_properties.title = 'Italian Brainrot Tower Defense'
prs.core_properties.subject = 'CSC 3070 Software Engineering final presentation'
prs.save(OUT)
print('saved', OUT, len(prs.slides), 'slides', os.path.getsize(OUT) // 1024, 'KB')
