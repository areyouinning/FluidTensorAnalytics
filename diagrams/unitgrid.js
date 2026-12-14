/* Erdős's grid construction for the unit distance problem, counted exactly.
   Take a k × k patch of a lattice: the square grid (points x + iy) or the triangular grid (points a + bω, with
   ω = e^{iπ/3}). Two lattice points differ by an integer vector whose squared length is a whole number m
   (dx² + dy² on the square grid, da² + da·db + db² on the triangular one). Shrink the grid so that √m becomes 1,
   and every pair at that squared distance is a unit pair. This counts, for every m, how many pairs of the patch
   sit at squared distance m, picks the m with the most, and draws them. Counting is exact integer arithmetic. */
import { svg, el, clear, label, controls, slider, picker, readouts } from './kit.js';

const BLUE = 'var(--blue)', INK = 'var(--ink)', SOFT = 'var(--ink-soft)', ORANGE = 'var(--orange)';
const R3 = Math.sqrt(3) / 2;

export function bestScale(k, tri) {   // { m, pairs, vecs } for the squared length with the most pairs in a k × k patch
  const tally = new Map();
  for (let da = -(k - 1); da < k; da++) for (let db = 0; db < k; db++) {
    if (db === 0 && da <= 0) continue;                                   // each unordered pair once: half the vectors
    const m = tri ? da * da + da * db + db * db : da * da + db * db;
    const mult = (k - Math.abs(da)) * (k - db);
    tally.set(m, (tally.get(m) || 0) + mult);
  }
  let m = 1, pairs = 0;
  for (const [mm, c] of tally) if (c > pairs || (c === pairs && mm < m)) { m = mm; pairs = c; }
  return { m, pairs, neighbours: tally.get(1) || 0 };
}

export default function (fig) {
  const W = 380, H = 380;
  const s = svg(fig, W, H, 'A grid of points with every pair at the chosen unit distance joined by a line.');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig);
  const [nR, pR, sR, perR, mR] = readouts(fig, ['Points', 'Unit pairs', 'With spacing 1', 'Pairs per point', 'Unit length']);
  let k = 8, tri = false;
  function pos(a, b, sc) { return tri ? [(a + b / 2) * sc, b * R3 * sc] : [a * sc, b * sc]; }
  function draw() {
    clear(g);
    const best = bestScale(k, tri), unit = Math.sqrt(best.m);
    // fit the patch into the frame
    const span = tri ? [(k - 1) * 1.5, (k - 1) * R3] : [k - 1, k - 1];
    const sc = Math.min((W - 40) / Math.max(1, span[0]), (H - 40) / Math.max(1, span[1]));
    const ox = (W - span[0] * sc) / 2, oy = (H - span[1] * sc) / 2;
    const P = (a, b) => { const [x, y] = pos(a, b, sc); return [ox + x, H - oy - y]; };
    // the unit pairs: every lattice vector of squared length m, from every point where it stays in the patch
    const vecs = [];
    for (let da = -(k - 1); da < k; da++) for (let db = 0; db < k; db++) {
      if (db === 0 && da <= 0) continue;
      if ((tri ? da * da + da * db + db * db : da * da + db * db) === best.m) vecs.push([da, db]);
    }
    let d = '';
    for (const [da, db] of vecs) for (let a = Math.max(0, -da); a < Math.min(k, k - da); a++) for (let b = 0; b + db < k; b++) {
      const [x1, y1] = P(a, b), [x2, y2] = P(a + da, b + db);
      d += 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1);
    }
    el('path', { d, stroke: BLUE, 'stroke-width': k > 14 ? .6 : 1, opacity: .55, fill: 'none' }, g);
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const [x, y] = P(a, b); el('circle', { cx: x, cy: y, r: k > 14 ? 2 : 3, fill: INK }, g); }
    // one highlighted pair, so the unit length is visible
    if (vecs.length) {
      const [da, db] = vecs[0], a0 = Math.max(0, -da), [x1, y1] = P(a0, 0), [x2, y2] = P(a0 + da, db);
      el('line', { x1, y1, x2, y2, stroke: ORANGE, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    }
    const n = k * k;
    nR.textContent = n.toLocaleString();
    pR.textContent = best.pairs.toLocaleString();
    sR.textContent = best.neighbours.toLocaleString();
    perR.textContent = (best.pairs / n).toFixed(2);
    mR.textContent = best.m === 1 ? '1 step' : '√' + best.m + ' steps';
  }
  slider(box, 'Grid side k ', 2, 20, 1, k, v => v + ' × ' + v, v => { k = v; draw(); });
  picker(box2, ['Square grid', 'Triangular grid'], 0, j => { tri = j === 1; draw(); });
  draw();
}
