// The spell domes (v0.16.0, design doc section 11): every lasting spell zone is a glassy half-dome in the spell's
// color over its radius. It rises from flat over DOME.riseS, its fill pulses +/- DOME.pulse every DOME.pulseS, and it
// sinks and fades over its last DOME.sinkS; Energy Drink (no zone) flashes one for DOME.flashS. Pure numbers and
// shapes here (tested in tests/effectColors.test.js); src/objects/SpellFx.js draws them.

export const DOME = {
  riseS: 0.35,      // rises from flat
  sinkS: 0.6,       // sinks and fades at the end
  pulseS: 1.2,      // one fill pulse
  fill: 0.18,       // fill alpha
  pulse: 0.04,      // +/- on the fill
  heightShare: 0.85, // dome height over the ground ellipse's half-width (a half-sphere seen from the iso camera's ~30 degrees)
  shells: [0.75, 0.5, 0.25], // the 3 inner shells' heights: stacked, so the glass is deepest low and fades upward
  flashS: 0.5       // Energy Drink's dome flash
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - (1 - t) ** 3;

/**
 * A zone's dome at `age` seconds after it landed with `left` seconds to go: rise (0 flat .. 1 full height), alpha
 * (the whole dome's opacity) and fill (the glass fill's alpha, pulsing).
 */
export function domeAnim(age, left) {
  let rise = easeOut(clamp01(age / DOME.riseS));
  const sink = clamp01(left / DOME.sinkS);
  rise *= sink;
  const fill = DOME.fill + DOME.pulse * Math.sin((2 * Math.PI * age) / DOME.pulseS);
  return { rise, alpha: sink, fill };
}

/** Energy Drink's flash at `age` seconds: up fast, then fading out by DOME.flashS. */
export function domeFlashAnim(age) {
  const rise = easeOut(clamp01(age / 0.15));
  const alpha = age < 0.2 ? 1 : clamp01(1 - (age - 0.2) / (DOME.flashS - 0.2));
  return { rise, alpha, fill: DOME.fill + DOME.pulse, done: age >= DOME.flashS };
}

/**
 * The dome's outline points (screen px) over the ground ellipse (cx, cy, rx, ry), `h` px tall: the upper arc from
 * the left rim over the top to the right rim, then (with `front`) back along the near half of the ground ellipse,
 * which closes the silhouette for filling.
 */
export function domePoints(cx, cy, rx, ry, h, { steps = 28, front = true, from = Math.PI, to = 0 } = {}) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    pts.push({ x: cx + rx * Math.cos(a), y: cy - h * Math.sin(a) });
  }
  if (front) {
    for (let i = 1; i < steps; i++) {
      const a = (Math.PI * i) / steps;
      pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
    }
  }
  return pts;
}
