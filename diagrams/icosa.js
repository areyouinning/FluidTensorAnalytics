/* Three golden rectangles at right angles make an icosahedron. Take rectangles of sides 1 and φ in the three
   coordinate planes, centred together: their 12 corners, (0, ±1, ±φ) and its cyclic shifts, are exactly the
   vertices of a regular icosahedron, and each of its 30 edges has length 2. The Dive In orbs morph between this
   solid and its dual, the dodecahedron, whose 20 vertices include the cube (±1, ±1, ±1) and the cyclic shifts of
   (0, ±1/φ, ±φ). Drag to turn it. */
import { svg, el, clear, controls, button, readouts, calm } from './kit.js';

const PHI = (1 + Math.sqrt(5)) / 2;
export const ICO = (() => { const v = []; for (const a of [-1, 1]) for (const b of [-PHI, PHI]) v.push([0, a, b], [a, b, 0], [b, 0, a]); return v; })();
export const ICO_EDGES = (() => { const e = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const d = Math.hypot(...ICO[i].map((x, k) => x - ICO[j][k])); if (Math.abs(d - 2) < 1e-9) e.push([i, j]); } return e; })();

export default function (fig) {
  const S = 340, s = svg(fig, S, S, 'An icosahedron built from three golden rectangles at right angles, turning slowly.');
  const g = el('g', {}, s);
  const box = controls(fig);
  const [eR] = readouts(fig, ['Edges, every one 2 long']);
  let ry = .6, rx = .35, showRect = true, showSolid = true, raf = 0, drag = null;
  const RECTS = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(([a, b]) => [[-1, -PHI], [1, -PHI], [1, PHI], [-1, PHI]].map(([u, w]) => { const p = [0, 0, 0]; p[a] = u; p[b] = w; return p; }));
  const COL = ['var(--blue)', 'var(--orange)', 'var(--green)'];
  function proj(p) { const [x, y, z] = p, c = Math.cos(ry), sn = Math.sin(ry), x1 = c * x + sn * z, z1 = -sn * x + c * z, c2 = Math.cos(rx), s2 = Math.sin(rx), y2 = c2 * y - s2 * z1, z2 = s2 * y + c2 * z1, k = S * .22 * (4.5 / (4.5 + z2)); return [S / 2 + x1 * k, S / 2 - y2 * k, z2]; }
  function draw() {
    clear(g);
    if (showRect) RECTS.forEach((r, i) => { const q = r.map(proj); el('polygon', { points: q.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '), fill: COL[i], 'fill-opacity': .22, stroke: COL[i], 'stroke-width': 2 }, g); });
    if (showSolid) { const q = ICO.map(proj); for (const [i, j] of ICO_EDGES) el('line', { x1: q[i][0], y1: q[i][1], x2: q[j][0], y2: q[j][1], stroke: 'var(--ink)', 'stroke-width': 1.6, opacity: (q[i][2] + q[j][2]) / 2 > 0 ? .3 : .9 }, g);
      q.forEach(p => el('circle', { cx: p[0], cy: p[1], r: 3.5, fill: 'var(--ink)' }, g)); }
    eR.textContent = String(ICO_EDGES.length);
  }
  function spin() { raf = 0; if (!drag) ry += .006; draw(); if (!calm()) raf = requestAnimationFrame(spin); }
  s.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; s.setPointerCapture(e.pointerId); });
  s.addEventListener('pointermove', e => { if (!drag) return; ry += (e.clientX - drag[0]) * .01; rx += (e.clientY - drag[1]) * .01; drag = [e.clientX, e.clientY]; draw(); });
  s.addEventListener('pointerup', () => { drag = null; });
  s.style.touchAction = 'none';
  button(box, 'Rectangles on or off', () => { showRect = !showRect; draw(); });
  button(box, 'Icosahedron on or off', () => { showSolid = !showSolid; draw(); });
  draw(); if (!calm()) raf = requestAnimationFrame(spin);
}
