// Builds the Final Project Report (Word + PDF) from iBTD_Final_Report.md in this folder.
//
// Usage (from the repository root):
//   NODE_PATH=<folder whose node_modules has the `docx` package> node docs/phase3/report/build-report.js [--no-pdf]
// The `docx` package (docx-js) is not a dependency of the game, so it is loaded from NODE_PATH. During Phase 3 it was
// the session scratchpad: NODE_PATH=C:/Users/messi/AppData/Local/Temp/claude/67ec2a9ba669a396/8834e69e-dae0-4284-a556-399d84ebd125/scratchpad/node_modules
// (or run `npm install docx` in any folder and point NODE_PATH at its node_modules).
//
// Output: submission/iBTD_Final_Report.docx and submission/iBTD_Final_Report.pdf (submission/ is git-ignored).
// The PDF step runs only on Windows with Microsoft Word installed: Word opens the freshly built file read-only,
// fills in the table of contents, saves the .docx into submission/ and exports the PDF. With --no-pdf (or without
// Word) the raw .docx is written to submission/ instead; Word then asks to update its table of contents on opening.
//
// The Markdown is a small subset: ## / ### / #### headings, paragraphs, "- " bullets, "> " notes, pipe tables,
// **bold**, *italic*, `code`, and HTML-comment markers (see the comment at the top of the .md file). An image marker on
// the title page (before the "toc" marker) draws that picture, the team logo, centered on a navy card with a gold border.

// The repository's package.json says "type": "module", so this file is an ES module; createRequire keeps NODE_PATH working.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, HeadingLevel, Footer, PageNumber, TableLayoutType, TableOfContents, ImageRun, PageBreak,
  LevelFormat, PageOrientation, SectionType
} = require('docx');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..', '..');
const SRC = path.join(HERE, 'iBTD_Final_Report.md');
const OUT_DIR = path.join(ROOT, 'submission');
const OUT_DOCX = path.join(OUT_DIR, 'iBTD_Final_Report.docx');
const OUT_PDF = path.join(OUT_DIR, 'iBTD_Final_Report.pdf');

// Same palette as the feature lists (docs/phase3/feature-lists/*.docx).
const FONT = 'Arial';
const MONO = 'Consolas';
const NAVY = '1F3A5F';
const GOLD = 'C9962B';
const GREY = '5A6472';
const TEXT = '222222';
const BODY = 22;          // 11 pt
const SMALL = 18;         // 9 pt (tables)
const PAGE_W = 12240, PAGE_H = 15840, MARGIN = 1440;   // US Letter, 1 in margins
const PORTRAIT_W = PAGE_W - 2 * MARGIN;                // 9360
const LANDSCAPE_W = PAGE_H - 2 * MARGIN;               // 12960
const DOC_TITLE = 'Italian Brainrot Tower Defense: Final Project Report';

// ---------- inline text ----------
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;
  let last = 0, m;
  const plain = t => new TextRun({ text: t, font: FONT, ...base });
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(plain(text.slice(last, m.index)));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), font: FONT, ...base, bold: true }));
    else if (t.startsWith('`')) out.push(new TextRun({ text: t.slice(1, -1), ...base, font: MONO }));
    else out.push(new TextRun({ text: t.slice(1, -1), font: FONT, ...base, italics: true }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(plain(text.slice(last)));
  return out;
}

// ---------- blocks ----------
const border = { style: BorderStyle.SINGLE, size: 4, color: 'C8CED6' };
const borders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };

function cell(text, width, { header = false, fill, bold } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: header ? NAVY : (fill || 'FFFFFF') },
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: [new Paragraph({
      spacing: { before: 0, after: 0, line: 252 },
      children: runs(text, { size: SMALL, color: header ? 'FFFFFF' : TEXT, bold: header || bold || undefined })
    })]
  });
}

function table(rows, weights, totalWidth) {
  const n = rows[0].length;
  const w = weights && weights.length === n ? weights : Array(n).fill(1);
  const sum = w.reduce((a, b) => a + b, 0);
  const widths = w.map(x => Math.floor(totalWidth * x / sum));
  widths[n - 1] += totalWidth - widths.reduce((a, b) => a + b, 0);
  const [header, ...body] = rows;
  const trs = [new TableRow({ tableHeader: true, cantSplit: true, children: header.map((h, i) => cell(h, widths[i], { header: true })) })];
  body.forEach((r, ri) => {
    const isTotal = /^\*\*.*\*\*$/.test(r[0]);
    trs.push(new TableRow({
      cantSplit: true,
      children: r.map((c, i) => cell(c, widths[i], { fill: isTotal ? 'EEF2F7' : (ri % 2 ? 'F7F9FB' : 'FFFFFF') }))
    }));
  });
  return new Table({ width: { size: totalWidth, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, borders, rows: trs });
}

const caption = text => new Paragraph({
  spacing: { before: 80, after: 240 },
  children: runs(text, { size: SMALL, color: GREY, italics: true })
});

const note = text => new Paragraph({
  spacing: { before: 60, after: 200, line: 276 },
  shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'EEF2F7' },
  border: { left: { style: BorderStyle.SINGLE, size: 24, color: GOLD, space: 8 } },
  indent: { left: 160, right: 160 },
  children: runs(text, { size: 20, color: TEXT })
});

const body = text => new Paragraph({ spacing: { after: 140, line: 276 }, children: runs(text, { size: BODY, color: TEXT }) });
const bullet = text => new Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { after: 80, line: 264 }, children: runs(text, { size: BODY, color: TEXT }) });

function imageRun(file, inches, alt) {
  const buf = fs.readFileSync(file);
  // PNG size from the IHDR chunk.
  const pw = buf.readUInt32BE(16), ph = buf.readUInt32BE(20);
  const wpx = Math.round(inches * 96), hpx = Math.round(wpx * ph / pw);
  return new ImageRun({ type: 'png', data: buf, transformation: { width: wpx, height: hpx },
    altText: { title: alt.title, description: alt.description, name: alt.name } });
}

function image(file, inches) {
  return new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 0, after: 60 }, keepNext: true,
    children: [imageRun(file, inches, { title: 'Kanban board', description: 'Kanban board reconstructed from the repository', name: 'kanban' })]
  });
}

// The team logo has white lettering with black outlines, so on the white title page it sits on a dark card
// (a one-cell table with a navy fill and a gold border), centered.
function logoCard(file, inches) {
  const pad = 140;                                     // twips around the picture
  const w = Math.round(inches * 1440) + 2 * pad;
  const gold = { style: BorderStyle.SINGLE, size: 18, color: GOLD };
  return new Table({
    alignment: AlignmentType.CENTER, width: { size: w, type: WidthType.DXA }, columnWidths: [w], layout: TableLayoutType.FIXED,
    borders: { top: gold, bottom: gold, left: gold, right: gold, insideHorizontal: gold, insideVertical: gold },
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({
      width: { size: w, type: WidthType.DXA },
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: NAVY },
      margins: { top: pad, bottom: pad, left: pad, right: pad },
      children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 },
        children: [imageRun(file, inches, { title: 'Tung Tung Tung Team logo', description: 'Tung Tung Tung Team logo', name: 'team-logo' })] })]
    })] })]
  });
}

// ---------- title page ----------
function titlePage(lines) {
  const out = [new Paragraph({ spacing: { before: 1440, after: 0 }, children: [] })];
  for (const line of lines) {
    const img = line.match(/^<!--\s*image\s*:\s*(.*?)\s*-->$/);
    if (img) {
      const [file, inches] = img[1].split('|').map(s => s.trim());
      out.push(new Paragraph({ spacing: { before: 0, after: 200 }, children: [] }));
      out.push(logoCard(path.resolve(HERE, file), Number(inches) || 1.6));
      out.push(new Paragraph({ spacing: { before: 0, after: 160 }, children: [] }));
      continue;
    }
    if (line.startsWith('# ')) {
      out.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { after: 480 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: GOLD, space: 12 } },
        children: [new TextRun({ text: line.slice(2), font: FONT, size: 52, bold: true, color: NAVY })]
      }));
      continue;
    }
    const m = line.match(/^\*\*(.+?)\*\*\s*(.*)$/);
    if (!m) continue;
    const [, label, rest] = m;
    const big = !rest;       // a whole bold line (course, professor, creator)
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: big ? 160 : 120 },
      children: big
        ? [new TextRun({ text: label, font: FONT, size: label.startsWith('Created') ? 28 : 26, bold: true, color: label.startsWith('Created') ? GOLD : NAVY })]
        : [new TextRun({ text: label + ' ', font: FONT, size: 24, bold: true, color: NAVY }), new TextRun({ text: rest, font: FONT, size: 24, color: TEXT })]
    }));
  }
  return out;
}

// ---------- parse the Markdown into sections ----------
function build() {
  const text = fs.readFileSync(SRC, 'utf8').replace(/^<!--[\s\S]*?-->\s*/, '');   // drop the file's own header comment
  const lines = text.split(/\r?\n/);
  const sections = [];
  let cur = { orientation: 'portrait', children: [] };
  const width = () => (cur.orientation === 'landscape' ? LANDSCAPE_W : PORTRAIT_W);
  let pendingWidths = null;
  let inTitle = true;
  let breakBeforeHeading = false;
  const titleLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const marker = line.match(/^<!--\s*(\w[\w-]*)\s*:?\s*(.*?)\s*-->$/);
    if (inTitle) {
      if (marker && marker[1] === 'toc') {
        inTitle = false;
        cur.children.push(...titlePage(titleLines));
        cur.children.push(new Paragraph({ children: [new PageBreak()] }));
        cur.children.push(new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Contents', font: FONT, size: 32, bold: true, color: NAVY })] }));
        cur.children.push(new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-1' }));
      } else if (line.trim()) titleLines.push(line);
      continue;
    }
    if (!line.trim()) continue;
    if (marker) {
      const [, kind, arg] = marker;
      // A page break before a ## heading becomes that heading's "page break before" (no empty page when the page
      // above is exactly full); anywhere else it is a page-break paragraph.
      if (kind === 'pagebreak') {
        const next = lines.slice(i + 1).find(l => l.trim());
        if (next && next.startsWith('## ')) breakBeforeHeading = true;
        else cur.children.push(new Paragraph({ children: [new PageBreak()] }));
      }
      else if (kind === 'widths') pendingWidths = arg.split(',').map(Number);
      else if (kind === 'caption') cur.children.push(caption(arg));
      else if (kind === 'image') {
        const [file, inches] = arg.split('|').map(s => s.trim());
        cur.children.push(image(path.resolve(HERE, file), Number(inches) || 6.5));
      } else if (kind === 'landscape' || kind === 'portrait') {
        sections.push(cur);
        cur = { orientation: kind, children: [] };
      }
      continue;
    }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        if (!/^\|\s*-/.test(lines[i])) rows.push(lines[i].trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim()));
        i++;
      }
      i--;
      cur.children.push(table(rows, pendingWidths, width()));
      pendingWidths = null;
      continue;
    }
    if (line.startsWith('#### ')) { cur.children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runs(line.slice(5)) })); continue; }
    if (line.startsWith('### ')) { cur.children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(line.slice(4)) })); continue; }
    if (line.startsWith('## ')) {
      cur.children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: breakBeforeHeading || undefined, children: runs(line.slice(3)) }));
      breakBeforeHeading = false;
      continue;
    }
    if (line.startsWith('> ')) { cur.children.push(note(line.slice(2))); continue; }
    if (line.startsWith('- ')) { cur.children.push(bullet(line.slice(2))); continue; }
    cur.children.push(body(line));
  }
  sections.push(cur);
  return sections.filter(s => s.children.length);
}

function footer() {
  return new Footer({ children: [new Paragraph({
    alignment: AlignmentType.RIGHT,
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: 'D9DEE5', space: 6 } },
    children: [
      new TextRun({ text: `${DOC_TITLE}  ·  Page `, font: FONT, size: 16, color: GREY }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: GREY })
    ]
  })] });
}

async function main() {
  const parsed = build();
  const emptyFooter = new Footer({ children: [new Paragraph({ children: [] })] });
  const doc = new Document({
    creator: 'Brady Messick',
    title: DOC_TITLE,
    description: 'CSC 3070 Software Engineering final project report',
    styles: {
      default: { document: { run: { font: FONT, size: BODY, color: TEXT } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 34, bold: true, color: NAVY },
          paragraph: { spacing: { before: 120, after: 200 }, keepNext: true, keepLines: true, outlineLevel: 0,
            border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GOLD, space: 6 } } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 26, bold: true, color: NAVY },
          paragraph: { spacing: { before: 300, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 23, bold: true, color: GREY },
          paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
        { id: 'TOC1', name: 'toc 1', basedOn: 'Normal', next: 'Normal',
          run: { font: FONT, size: 24, color: NAVY },
          paragraph: { spacing: { before: 60, after: 100 } } }
      ]
    },
    numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022',
      alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] }] },
    sections: parsed.map((s, idx) => ({
      properties: {
        type: idx === 0 ? undefined : SectionType.NEXT_PAGE,
        titlePage: idx === 0,
        page: {
          size: { width: PAGE_W, height: PAGE_H, orientation: s.orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
          margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN }
        }
      },
      footers: idx === 0 ? { default: footer(), first: emptyFooter } : { default: footer() },
      children: s.children
    }))
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const raw = path.join(os.tmpdir(), `ibtd-report-${process.pid}.docx`);
  fs.writeFileSync(raw, await Packer.toBuffer(doc));

  if (process.argv.includes('--no-pdf') || process.platform !== 'win32') {
    fs.copyFileSync(raw, OUT_DOCX);
    fs.unlinkSync(raw);
    console.log('wrote', OUT_DOCX, '(table of contents not filled in; no PDF)');
    return;
  }
  // Word: open the raw file read-only, fill in the TOC, save the .docx into submission/, export the PDF.
  const ps = `
$ErrorActionPreference = 'Stop'
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open([string]'${raw}', $false, $true)
  foreach ($t in $doc.TablesOfContents) { $t.Update() }
  $doc.Fields.Update() | Out-Null
  $doc.SaveAs2([string]'${OUT_DOCX}', 16)
  $doc.ExportAsFixedFormat([string]'${OUT_PDF}', 17)
  $doc.Close($false)
} finally { $word.Quit() }
`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' });
  fs.unlinkSync(raw);
  console.log('wrote', OUT_DOCX);
  console.log('wrote', OUT_PDF);
}

main().catch(e => { console.error(e); process.exit(1); });
