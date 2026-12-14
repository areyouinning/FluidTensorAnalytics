/* A kaleidoscope painter. Every stroke is copied by a symmetry group:
     Rosette  the dihedral group of order 2n about the centre: n turns, and with mirrors on, n reflections
     Squares  wallpaper group p4m: the square lattice, with the 8 symmetries of a square about every lattice point
     Hexagons wallpaper group p6m: the triangular lattice, with the 12 symmetries of a hexagon about every lattice point
   p6m is the symmetry of the classic six-fold Islamic patterns; p4m of the eight-fold ones. Strokes are stored
   once, in canvas coordinates; each frame draws every image of each new segment, and a full redraw happens
   only on undo, clear or a change of group. */
import { controls, slider, button, picker, readouts } from './kit.js';

const PAL = ['#1f2a44', '#f4efe2', '#1f7a5a', '#2bb3b1', '#2f6bd6', '#d6a43a', '#c8553d'];   // the old zillij glazes, plus a red
export function group(mode, n, mirror, a, W, H) {   // a list of affine maps [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f
  const cx = W / 2, cy = H / 2, out = [];
  const rot = t => [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t)], ref = t => [Math.cos(2 * t), Math.sin(2 * t), Math.sin(2 * t), -Math.cos(2 * t)];
  const point = k => { const L = []; for (let i = 0; i < k; i++) { L.push(rot(2 * Math.PI * i / k)); if (mirror || mode) L.push(ref(Math.PI * i / k)); } return L; };
  if (mode === 0) { for (const m of point(n)) out.push([m[0], m[1], m[2], m[3], cx - m[0] * cx - m[2] * cy, cy - m[1] * cx - m[3] * cy]); return out; }
  const k = mode === 1 ? 4 : 6, v1 = [a, 0], v2 = mode === 1 ? [0, a] : [a / 2, a * Math.sqrt(3) / 2], pts = point(k), R = Math.ceil(Math.hypot(W, H) / a) + 2;
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
    const ox = cx + i * v1[0] + j * v2[0], oy = cy + i * v1[1] + j * v2[1];
    if (ox < -a || oy < -a || ox > W + a || oy > H + a) continue;
    for (const m of pts) out.push([m[0], m[1], m[2], m[3], ox - m[0] * cx - m[2] * cy, oy - m[1] * cx - m[3] * cy]);   // rotate or reflect about the centre, then move to a lattice point
  }
  return out;
}

export default function (fig) {
  const cv = document.createElement('canvas'), cap = fig.querySelector('figcaption');
  cv.className = 'd'; cv.style.cssText = 'width:100%;aspect-ratio:1;touch-action:none;border-radius:12px;background:#f4efe2;cursor:crosshair;display:block';
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A drawing surface. Every line you draw is repeated by the chosen symmetry.');
  fig.insertBefore(cv, cap);
  const box = controls(fig), box2 = controls(fig), box3 = controls(fig), box4 = controls(fig);
  const [cR] = readouts(fig, ['Copies of every stroke']);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, mode = 2, n = 8, mirror = true, col = 0, width = 4, grid = true, strokes = [], cur = null, G = [];
  function size() {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, devicePixelRatio || 1); const old = W; W = r.width; H = r.width; cv.width = W * dpr; cv.height = H * dpr;
    if (!seeded) { seeded = true; const a = Math.max(60, W / 5), c = [W / 2, H / 2];
      strokes = [{ c: 4, w: 5, p: [[c[0] + a * .12, c[1] + a * .05], [c[0] + a * .3, c[1] + a * .2], [c[0] + a * .45, c[1] + a * .02]] }, { c: 5, w: 3, p: [[c[0] + a * .2, c[1] + a * .35], [c[0] + a * .38, c[1] + a * .32]] }]; }
    else if (old && old !== W) strokes.forEach(st => { st.p = st.p.map(q => [q[0] * W / old, q[1] * W / old]); });   // keep the drawing when the page is resized
    regroup();
  }
  function regroup() { G = group(mode, n, mirror, Math.max(60, W / 5), W, H); cR.textContent = mode ? G.length + ' (' + (mode === 1 ? 8 : 12) + ' per tile)' : String(G.length); redraw(); }
  function seg(s, a, b) {
    ctx.strokeStyle = PAL[s.c]; ctx.lineWidth = s.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    for (const m of G) { ctx.moveTo(m[0] * a[0] + m[2] * a[1] + m[4], m[1] * a[0] + m[3] * a[1] + m[5]); ctx.lineTo(m[0] * b[0] + m[2] * b[1] + m[4], m[1] * b[0] + m[3] * b[1] + m[5]); }
    ctx.stroke();
  }
  function guides() {   // the mirror lines of the group, faintly
    if (!grid) return;
    ctx.save(); ctx.strokeStyle = 'rgba(31,42,68,.16)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath();
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H), a = Math.max(60, W / 5);
    const family = (t, gap) => { const ux = Math.cos(t), uy = Math.sin(t); for (let k = -Math.ceil(R / gap); k <= Math.ceil(R / gap); k++) { const px = cx - uy * k * gap, py = cy + ux * k * gap; ctx.moveTo(px - ux * R, py - uy * R); ctx.lineTo(px + ux * R, py + uy * R); } };
    if (mode === 0) { const m = mirror ? 2 * n : n; for (let i = 0; i < m; i++) { const t = 2 * Math.PI * i / m; ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(t), cy + R * Math.sin(t)); } }
    else if (mode === 1) { family(0, a / 2); family(Math.PI / 2, a / 2); family(Math.PI / 4, a / Math.SQRT2); family(-Math.PI / 4, a / Math.SQRT2); }
    else { for (const t of [0, Math.PI / 3, 2 * Math.PI / 3]) family(t, a * Math.sqrt(3) / 2); for (const t of [Math.PI / 6, Math.PI / 2, 5 * Math.PI / 6]) family(t, a / 2); }
    ctx.stroke(); ctx.restore();
  }
  function redraw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#f4efe2'; ctx.fillRect(0, 0, W, H); guides();
    for (const s of strokes) for (let i = 1; i < s.p.length; i++) seg(s, s.p[i - 1], s.p[i]);
  }
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); cur = { c: col, w: width, p: [at(e)] }; strokes.push(cur); seg(cur, cur.p[0], [cur.p[0][0] + .01, cur.p[0][1]]); });
  cv.addEventListener('pointermove', e => { if (!cur) return; const p = at(e), q = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) return; cur.p.push(p); seg(cur, q, p); });
  const end = () => { cur = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  picker(box, ['Rosette', 'Square tiles', 'Hexagon tiles'], mode, j => { mode = j; regroup(); });
  slider(box2, 'Rosette turns ', 3, 16, 1, n, v => String(v), v => { n = v; if (mode === 0) regroup(); });
  button(box2, 'Mirrors on or off', () => { mirror = !mirror; if (mode === 0) regroup(); });
  const sw = PAL.map((c, j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.setAttribute('aria-label', 'Colour ' + (j + 1)); b.style.cssText = 'min-width:44px;background:' + c + ';border:2px solid var(--line)'; b.addEventListener('click', () => { col = j; sw.forEach((x, k) => x.setAttribute('aria-pressed', k === j)); }); box3.appendChild(b); return b; });
  sw[0].setAttribute('aria-pressed', true);
  slider(box4, 'Line width ', 1, 16, 1, width, v => String(v), v => { width = v; });
  button(box4, 'Undo', () => { strokes.pop(); redraw(); });
  button(box4, 'Clear', () => { strokes = []; redraw(); });
  button(box4, 'Guide lines', () => { grid = !grid; redraw(); });
  button(box4, 'Save picture', () => { const a = document.createElement('a'); a.download = 'kaleidoscope.png'; a.href = cv.toDataURL('image/png'); a.click(); });
  new ResizeObserver(size).observe(cv);
  // a first stroke or two, so the page opens with a pattern rather than a blank wall: made at the first real size
  let seeded = false;

}
