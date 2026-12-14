/* Why some shrinkings of the grid win: a circle around a grid point can pass through many other grid points.
   The points (x, y) with x² + y² = m are the grid points at distance √m. Their number r₂(m) is 4·∏(e + 1) over
   the primes p ≡ 1 (mod 4) dividing m to the power e, provided every prime ≡ 3 (mod 4) divides m to an even power
   (Fermat, Jacobi). Multiplying in more primes like 5, 13, 17, 29 multiplies the count. Shrink the grid by √m and
   every one of those points is exactly 1 from the centre. Counted here by brute force, not by the formula. */
import { svg, el, clear, label, controls, picker, readouts } from './kit.js';

const BLUE = 'var(--blue)', ORANGE = 'var(--orange)', INK = 'var(--ink)', SOFT = 'var(--ink-soft)', LINE = 'var(--line)';
const MS = [[1, '1'], [5, '5'], [25, '5²'], [65, '5·13'], [325, '5²·13'], [1105, '5·13·17'], [5525, '5²·13·17'], [32045, '5·13·17·29']];

export function onCircle(m) {   // every integer point with x² + y² = m
  const out = [], r = Math.floor(Math.sqrt(m));
  for (let x = -r; x <= r; x++) { const y2 = m - x * x, y = Math.round(Math.sqrt(y2)); if (y * y === y2) { out.push([x, y]); if (y) out.push([x, -y]); } }
  return out;
}

export default function (fig) {
  const W = 380, H = 380, CX = W / 2, CY = H / 2, R = 160;
  const s = svg(fig, W, H, 'A circle centred on a grid point, with the grid points that lie exactly on it marked.');
  const g = el('g', {}, s);
  const box = controls(fig);
  const [mR, cR] = readouts(fig, ['Squared radius m', 'Grid points on the circle']);
  function draw(j) {
    clear(g);
    const [m, f] = MS[j], r = Math.sqrt(m), sc = R / r, pts = onCircle(m);
    if (r <= 26) {   // the grid itself, when its dots are still visible
      const lim = Math.ceil(r) + 1;
      for (let x = -lim; x <= lim; x++) for (let y = -lim; y <= lim; y++) {
        const px = CX + x * sc, py = CY - y * sc;
        if (px > 4 && px < W - 4 && py > 4 && py < H - 4) el('circle', { cx: px, cy: py, r: Math.max(.8, Math.min(2.2, sc / 6)), fill: SOFT, opacity: .55 }, g);
      }
    }
    el('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: BLUE, 'stroke-width': 2 }, g);
    for (const [x, y] of pts) {
      el('line', { x1: CX, y1: CY, x2: CX + x * sc, y2: CY - y * sc, stroke: ORANGE, 'stroke-width': 1, opacity: .45 }, g);
      el('circle', { cx: CX + x * sc, cy: CY - y * sc, r: 4.5, fill: ORANGE, stroke: INK, 'stroke-width': 1 }, g);
    }
    el('circle', { cx: CX, cy: CY, r: 4.5, fill: INK }, g);
    mR.textContent = m.toLocaleString() + ' = ' + f;
    cR.textContent = String(pts.length);
  }
  picker(box, MS.map(x => 'm = ' + x[1]), 4, draw);
  draw(4);
}
