// Guide bubbles that fit their text (v0.16.0, design doc section 2). Every guide bubble (the first-village tutorial,
// the Fuel Station, RV Lab and Village Bell guides, first-time tips) lays its text out at the bubble's width, grows
// the bubble to fit the text, the progress line and the buttons (placed under the text), and only if it still
// doesn't fit at the tallest size steps the font down. The yellow "Guide:" notes inside the RV Lab and Fuel Station
// windows use the same font step-down (pickFontSize). Pure: the scene passes a measure(size) that sets the real text's
// size and returns its height; tests pass approxTextHeight.

/** The bubble, in the guide container's coordinates (the bubble's top edge at BUBBLE.y). */
export const GUIDE_BUBBLE = {
  x: 124, y: 4, w: 486,     // the speech bubble
  textX: 146, textY: 18,    // the text's top left
  textW: 440,               // the text wraps at this width
  lineSpacing: 4,
  minH: 152, maxH: 300,     // the bubble grows between these
  progressGap: 8, progressH: 22, progressMinY: 70, // "Collect Bitcoin ... 0 / 1,000" under the text
  buttonH: 40, buttonGap: 10, bottomPad: 12, // Next / Skip under the text
  noButtonPad: 14,
  margin: 8                 // the guide area is the bubble plus this (the portrait stands on its bottom)
};

/** Font sizes tried in order: the tutorial's, then the tips' and the follow-up guides'. */
export const TUTORIAL_SIZES = [18, 16, 15, 14];
export const GUIDE_SIZES = [16, 14, 13];

/**
 * Lay a guide out: try each font size in `sizes` until text + progress + buttons fit in maxH (the last size is used
 * if none does; `fits` says whether it did). Returns { size, textH, bubbleH (minH..maxH), progressY, buttonY (the
 * buttons' center), areaH (the whole guide area: bubble + margin), fits }.
 */
export function layoutGuide({ measure, sizes = TUTORIAL_SIZES, progress = false, buttons = true }) {
  const B = GUIDE_BUBBLE;
  let out = null;
  for (const size of sizes) {
    const textH = measure(size);
    const progressY = Math.max(B.progressMinY, B.textY + textH + B.progressGap);
    const contentBottom = progress ? progressY + B.progressH : B.textY + textH;
    const need = (buttons ? contentBottom + B.buttonGap + B.buttonH + B.bottomPad : contentBottom + B.noButtonPad) - B.y;
    const bubbleH = Math.max(B.minH, Math.min(B.maxH, Math.ceil(need)));
    // Buttons sit under the text, or at the bubble's bottom when the bubble is at its smallest.
    const buttonY = Math.max(contentBottom + B.buttonGap + B.buttonH / 2, B.y + bubbleH - B.bottomPad - B.buttonH / 2);
    out = { size, textH, bubbleH, progressY, buttonY, areaH: bubbleH + B.margin, fits: need <= B.maxH };
    if (out.fits) return out;
  }
  return out;
}

/** The first size in `sizes` whose text is at most `maxH` tall (else the last): the in-window "Guide:" notes. */
export function pickFontSize(measure, sizes, maxH) {
  for (const size of sizes) if (measure(size) <= maxH) return size;
  return sizes[sizes.length - 1];
}

/**
 * The yellow "Guide:" notes in the windows (at most three lines, over the window's info row): their wrap width (the
 * windows' info-row width less the note's padding: AbilityWindow's 590 - 24, FuelStationWindow's 492 - 24), the sizes
 * tried and the tallest they may be.
 */
export const LAB_NOTE = { wrapW: 566, sizes: [15, 14, 13, 12, 11], maxH: 58 };
export const FUEL_NOTE = { wrapW: 468, sizes: [14, 13, 12, 11, 10], maxH: 52 };

// ---------- a text-metrics approximation (for tests; the game measures real text) ----------
// Widths of the bold body font (Trebuchet MS bold) per character, in ems, rounded up a little so the
// approximation errs on the long side.
const NARROW = new Set([...'iljtfrI.,;:!\'|()[]']);
const WIDE = new Set([...'mwMW@%']);
function charWidth(c) {
  if (c === ' ') return 0.32;
  if (NARROW.has(c)) return 0.36;
  if (WIDE.has(c)) return 0.9;
  if (c >= 'A' && c <= 'Z') return 0.66;
  if (c >= '0' && c <= '9') return 0.6;
  return 0.58;
}

/** Approximate width in px of `text` at font `size`. */
export function approxTextWidth(text, size) {
  let w = 0;
  for (const c of text) w += charWidth(c);
  return w * size;
}

/** Approximate line count of `text` word-wrapped at `width` px (font `size`), as Phaser wraps it (by words). */
export function approxLines(text, width, size) {
  let lines = 0;
  for (const para of String(text).split('\n')) {
    let line = '';
    lines++;
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && approxTextWidth(next, size) > width) { lines++; line = word; } else line = next;
    }
  }
  return lines;
}

/** Approximate height in px of the wrapped text (line height ~1.2 em plus the line spacing). */
export function approxTextHeight(text, width, size, lineSpacing = GUIDE_BUBBLE.lineSpacing) {
  const n = approxLines(text, width, size);
  return n * Math.ceil(size * 1.2) + (n - 1) * lineSpacing;
}
