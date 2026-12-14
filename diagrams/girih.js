/* Islamic star patterns from a tiling, by the "polygons in contact" method (E. H. Hankin, 1925).
   Lay down a tiling of regular polygons. From the midpoint of every edge send two rays into each tile it
   borders, each making the contact angle θ with the edge. In a regular polygon, the ray leaving one edge
   toward a corner meets the ray leaving the next edge at a point on the line from that corner to the
   centre: with half-side h and interior angle α, that point is h·sin θ / sin(θ + α/2) from the corner
   (law of sines). Joining these points in every tile draws the pattern. Change θ and the same tiling
   gives star after star; hide the tiling and only the pattern is left. */
import { svg, el, clear, controls, slider, picker, button, readouts } from './kit.js';

const TILINGS = [
  ['Squares', 'squares: 4.4.4.4'],
  ['Hexagons', 'hexagons: 6.6.6'],
  ['Triangles', 'triangles: 3.3.3.3.3.3'],
  ['Octagons + squares', 'octagons and squares: 4.8.8'],
  ['Hexagons + triangles', 'hexagons and triangles: 3.6.3.6']
];
function reg(cx, cy, n, R, rot) { const p = []; for (let k = 0; k < n; k++) { const a = rot + k * 2 * Math.PI / n; p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } return p; }
export function tiles(kind, s, W, H) {   // regular polygons of side s covering the box [0,W]×[0,H] (with a margin)
  const out = [], M = 2 * s;
  const keep = p => p.some(([x, y]) => x > -M && x < W + M && y > -M && y < H + M);
  if (kind === 0) for (let x = -s; x < W + s; x += s) for (let y = -s; y < H + s; y += s) out.push([[x, y], [x + s, y], [x + s, y + s], [x, y + s]]);
  if (kind === 1) { const R = s, dx = 1.5 * s, dy = Math.sqrt(3) * s; for (let i = -1; i * dx < W + 2 * s; i++) for (let j = -1; j * dy < H + 2 * s; j++) out.push(reg(i * dx, j * dy + (i % 2 ? dy / 2 : 0), 6, R, 0)); }
  if (kind === 2) { const h = s * Math.sqrt(3) / 2; for (let j = -1; j * h < H + s; j++) for (let i = -2; i * s / 2 < W + s; i++) { const x = i * s / 2, y = j * h, up = (i + j) % 2 === 0; out.push(up ? [[x, y + h], [x + s / 2, y], [x + s, y + h]] : [[x, y], [x + s, y], [x + s / 2, y + h]]); } }
  if (kind === 3) { const a = s * (1 + Math.SQRT2), R8 = s / (2 * Math.sin(Math.PI / 8)); for (let i = -1; i * a < W + a; i++) for (let j = -1; j * a < H + a; j++) { out.push(reg(i * a, j * a, 8, R8, Math.PI / 8)); out.push(reg(i * a + a / 2, j * a + a / 2, 4, s / Math.SQRT2, 0)); } }
  if (kind === 4) {   // hexagons of side s on a triangular lattice of spacing 2s; each gap is a triangle whose corners are shared hexagon corners
    const v1 = [2 * s, 0], v2 = [s, Math.sqrt(3) * s];
    for (let j = -2; j * v2[1] < H + 3 * s; j++) for (let i = -2 - Math.ceil(j / 2); (i + j / 2) * 2 * s < W + 3 * s; i++) {
      const c = [i * v1[0] + j * v2[0], i * v1[1] + j * v2[1]];
      out.push(reg(c[0], c[1], 6, s, Math.PI / 6));
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c1 = [c[0] + v1[0], c[1] + v1[1]], c2 = [c[0] + v2[0], c[1] + v2[1]], c3 = [c1[0] + v2[0], c1[1] + v2[1]];
      out.push([mid(c, c1), mid(c1, c2), mid(c2, c)]);
      out.push([mid(c1, c3), mid(c3, c2), mid(c2, c1)]);
    }
  }
  return out.filter(keep);
}
export function contact(poly, theta) {   // the pattern segments inside one regular polygon, for contact angle theta (radians)
  const n = poly.length, cx = poly.reduce((a, p) => a + p[0], 0) / n, cy = poly.reduce((a, p) => a + p[1], 0) / n;
  const alpha = Math.PI - 2 * Math.PI / n, segs = [];
  for (let k = 0; k < n; k++) {
    const A = poly[k], V = poly[(k + 1) % n], B = poly[(k + 2) % n];
    const h = Math.hypot(V[0] - A[0], V[1] - A[1]) / 2, m1 = [(A[0] + V[0]) / 2, (A[1] + V[1]) / 2], m2 = [(V[0] + B[0]) / 2, (V[1] + B[1]) / 2];
    const dv = Math.hypot(cx - V[0], cy - V[1]), t = Math.min(dv, h * Math.sin(theta) / Math.sin(theta + alpha / 2));
    const P = [V[0] + (cx - V[0]) / dv * t, V[1] + (cy - V[1]) / dv * t];
    segs.push([m1, P], [P, m2]);
  }
  return segs;
}

export default function (fig) {
  const W = 360, H = 360;
  const s = svg(fig, W, H, 'A star pattern drawn on a tiling of regular polygons. The contact angle changes which stars appear.');
  const g = el('g', {}, s);
  el('clipPath', { id: 'girih-clip' }, s).appendChild(el('rect', { x: 0, y: 0, width: W, height: H, rx: 8 }));
  g.setAttribute('clip-path', 'url(#girih-clip)');
  const box = controls(fig), box2 = controls(fig);
  const [tR, aR] = readouts(fig, ['Tiling', 'Contact angle']);
  let kind = 1, deg = 60, showTiles = true;
  function draw() {
    clear(g);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'var(--sunk)' }, g);
    const side = [62, 52, 70, 44, 40][kind], ts = tiles(kind, side, W, H), th = deg * Math.PI / 180;
    if (showTiles) for (const p of ts) el('polygon', { points: p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 1, opacity: .45 }, g);
    let d = '';
    for (const p of ts) for (const [a, b] of contact(p, th)) d += 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
    el('path', { d, fill: 'none', stroke: 'var(--panel)', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('path', { d, fill: 'none', stroke: 'var(--orange)', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    tR.textContent = TILINGS[kind][1];
    aR.textContent = deg + '°';
  }
  picker(box, TILINGS.map(t => t[0]), kind, j => { kind = j; draw(); });
  slider(box2, 'Contact angle θ ', 15, 85, 1, deg, v => v + '°', v => { deg = v; draw(); });
  button(box2, 'Show or hide the tiling', () => { showTiles = !showTiles; draw(); });
  draw();
}
