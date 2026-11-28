// Waiting messages ("Connecting…", "Opening…", "Loading village…", "Saving…"): their dots step . -> .. -> ... -> .
// every DOT_MS, so players can see the game is still working (v0.15.4 on the login screen; v0.15.5 everywhere).
// One helper for every such text: animateDots(scene, text) once, and from then on whatever that text shows animates
// whenever it is a waiting message (it ends in "…" or "..."), and stops the moment it shows anything else.
// The word stays put: while animating, the text keeps the left edge the full "Word..." has at its anchor, so only the
// dots change. The timer is the scene's (it ends with the scene) and also ends when the text is destroyed.

export const DOT_MS = 400;

/** The word of a waiting message that ends in an ellipsis ("Connecting…" -> "Connecting"), else null. */
export function waitingWord(text) {
  const m = /^([\s\S]*?)(?:…|\.\.\.)$/.exec(typeof text === 'string' ? text : '');
  return m && m[1] ? m[1] : null;
}

/** What a waiting message shows at step n (1, 2, 3, then 1 again): "Word.", "Word..", "Word...". */
export function dotFrame(word, n) {
  return word + '.'.repeat(((Math.max(1, n) - 1) % 3) + 1);
}

/**
 * Animate `t`'s waiting messages (a Phaser Text, or anything with the same setText / setOrigin / setX / width / once).
 * Safe to call more than once on the same text (later calls change nothing). Returns `t`.
 */
export function animateDots(scene, t) {
  if (!t) return t;
  if (t.waitingDots) return t; // already set up (its setText animates from now on)
  const plain = t.setText; // the text's own setText (Phaser's), used for every frame
  const show = (s) => plain.call(t, s);
  const st = { timer: null, word: null, n: 0, x: 0, originX: 0.5, originY: 0.5 };
  const stopTimer = () => { if (st.timer) { st.timer.remove(); st.timer = null; } };
  const step = () => {
    if (st.word === null || !t.active) return;
    st.n = (st.n % 3) + 1;
    show(dotFrame(st.word, st.n));
  };
  const stop = () => {
    stopTimer();
    if (st.word === null) return;
    st.word = null;
    if (t.active) t.setOrigin(st.originX, st.originY).setX(st.x); // back to its own anchor
  };
  const start = (word) => {
    st.word = word;
    st.x = t.x; st.originX = t.originX; st.originY = t.originY;
    show(`${word}...`);
    t.setOrigin(0, st.originY).setX(st.x - t.width * st.originX);
    st.n = 0;
    step();
    st.timer = scene.time.addEvent({ delay: DOT_MS, loop: true, callback: step });
  };
  t.setText = (value) => {
    const word = waitingWord(value);
    if (word !== null && word === st.word) return t; // the same message again: keep stepping
    stop();
    if (word !== null) start(word);
    else show(value);
    return t;
  };
  t.waitingDots = { stop };
  t.once('destroy', stopTimer);
  t.setText(t.text);
  return t;
}
