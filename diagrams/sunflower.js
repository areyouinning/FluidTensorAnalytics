/* Phyllotaxis: seeds placed one at a time, each turned by a fixed angle from the last and pushed out so every
   seed gets the same area (Vogel's model, 1979: seed k at angle k·θ and radius c·√k). At the golden angle,
   360°/φ² ≈ 137.508°, the seeds pack evenly and the eye picks out spirals in neighbouring Fibonacci numbers.
   A tenth of a degree either way and the seeds line up into straight arms with gaps between. The readout gives
   the simple fractions of a turn the angle is close to: the denominators are how many arms you see. */
import { svg, el, clear, controls, slider, picker, readouts } from './kit.js';

const PHI = (1 + Math.sqrt(5)) / 2, GOLD = 360 / (PHI * PHI);
const PRESETS = [['137.3°', 137.3], ['Golden 137.508°', GOLD], ['137.6°', 137.6], ['Lucas 99.502°', 360 / (1 + PHI * PHI)], ['90°', 90]];
export function convergents(x, maxQ) {   // continued-fraction approximations p/q of x, q ≤ maxQ
  const out = []; let h0 = 0, h1 = 1, k0 = 1, k1 = 0, r = x;
  for (let i = 0; i < 12; i++) { const a = Math.floor(r), h = a * h1 + h0, k = a * k1 + k0; if (k > maxQ) break; out.push([h, k]); h0 = h1; h1 = h; k0 = k1; k1 = k; if (Math.abs(r - a) < 1e-12) break; r = 1 / (r - a); }
  return out;
}

export default function (fig) {
  const W = 360, H = 360, CX = W / 2, CY = H / 2;
  const s = svg(fig, W, H, 'Seeds placed in a spiral, each turned by the chosen angle from the one before.');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig);
  const [fR, armR] = readouts(fig, ['Fraction of a turn', 'Closest simple fractions']);
  let ang = GOLD, N = 600, sl;
  function draw() {
    clear(g);
    const c = (W / 2 - 10) / Math.sqrt(N), r0 = Math.max(1.6, c * .48);
    for (let k = 1; k <= N; k++) {
      const a = k * ang * Math.PI / 180, r = c * Math.sqrt(k);
      el('circle', { cx: CX + r * Math.cos(a), cy: CY + r * Math.sin(a), r: r0 * (0.7 + 0.3 * Math.min(1, k / 60)), fill: k % 21 === 0 ? 'var(--orange)' : k % 34 === 0 ? 'var(--blue)' : 'var(--green)', opacity: .9 }, g);
    }
    const f = ang / 360;
    fR.textContent = f.toFixed(5);
    armR.textContent = convergents(f, 150).slice(1).slice(-4).map(([p, q]) => p + '/' + q).join(', ');
  }
  sl = slider(box, 'Angle ', 90, 180, .001, ang, v => v.toFixed(3) + '°', v => { ang = v; draw(); });
  picker(box2, PRESETS.map(p => p[0]), 1, j => { ang = PRESETS[j][1]; sl.value = ang; sl.dispatchEvent(new Event('input')); });
  slider(box, 'Seeds ', 50, 1500, 10, N, v => String(v), v => { N = v; draw(); });
  draw();
}
