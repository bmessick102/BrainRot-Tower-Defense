"""Make the repository copy of the deck: slide 2 keeps the poster frame as a still picture plus a caption, and the embedded
video (and its animation timing) is removed, so the file stays under GitHub's 100 MB limit.
Usage: python docs/presentation/build/make_repo_copy.py <deck with video> <output pptx>"""
import sys
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
src, dst = sys.argv[1], sys.argv[2]
p = Presentation(src)
print('slide size', p.slide_width, p.slide_height)
s = p.slides[1]
m = [x for x in s.shapes if x.name == 'Trailer video'][0]
el = m._element
nvPr = el.find('.//' + qn('p:nvPr'))
rids = []
for ch in list(nvPr):
    for n in ch.iter():
        for k, v in n.attrib.items():
            if k in (qn('r:link'), qn('r:embed')): rids.append(v)
    nvPr.remove(ch)
cNvPr = el.find('.//' + qn('p:cNvPr'))
for ch in list(cNvPr): cNvPr.remove(ch)
cNvPr.set('name', 'Trailer poster')
for rid in set(rids): s.part.drop_rel(rid)
tb = s.shapes.add_textbox(Emu(1816456), Emu(6524244), Emu(8558784), Emu(300000))
tb.name = 'TrailerCaption'
tf = tb.text_frame; tf.word_wrap = True
para = tf.paragraphs[0]; para.alignment = PP_ALIGN.CENTER
r = para.add_run(); r.text = 'Trailer: iBTD_Trailer.mp4 (played from the presentation copy)'
r.font.size = Pt(12); r.font.italic = True
from pptx.dml.color import RGBColor
r.font.color.rgb = RGBColor(0xFF,0xFF,0xFF)
t = s._element.find(qn('p:timing'))
if t is not None: s._element.remove(t)
p.save(dst)
