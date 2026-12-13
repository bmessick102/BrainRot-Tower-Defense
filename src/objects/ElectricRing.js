// A blue electric outline around an icon (v0.20, Brady: Overdrive's icon on the profile). A soft glow ring and a jagged
// arc that re-crackles a dozen times a second, with a few sparks jumping off it. Purely a look: one Graphics and one
// timer, both gone when the Graphics is destroyed (its window closes).
const COLOR = 0x4fc3ff, CORE = 0xd8f4ff;

/** Draw the ring centered at (x, y), radius r, into `parent` (a container or Modal). Returns the Graphics. */
export function addElectricRing(scene, parent, x, y, r) {
  const g = scene.add.graphics();
  if (parent && parent.add) parent.add(g);
  const draw = () => {
    if (!g.scene) return;
    g.clear();
    g.lineStyle(7, COLOR, 0.18).strokeCircle(x, y, r + 1);
    g.lineStyle(3, COLOR, 0.45).strokeCircle(x, y, r);
    const n = 22, pts = [];
    const spin = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = spin + (i / n) * Math.PI * 2, d = r + (Math.random() - 0.5) * 5;
      pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
    }
    g.lineStyle(2, CORE, 0.95).strokePoints(pts, true);
    for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2, len = 3 + Math.random() * 5;
      const x1 = x + Math.cos(a) * r, y1 = y + Math.sin(a) * r;
      g.lineStyle(1.5, COLOR, 0.9).lineBetween(x1, y1, x1 + Math.cos(a + 0.6) * len, y1 + Math.sin(a + 0.6) * len);
    }
  };
  draw();
  const timer = scene.time.addEvent({ delay: 80, loop: true, callback: draw });
  g.once('destroy', () => timer.remove());
  return g;
}
