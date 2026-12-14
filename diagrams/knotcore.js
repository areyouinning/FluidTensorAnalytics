/* The Celtic knot engine shared by the knot page and the One Cord puzzle.
   A W × H knot lives on the box 0..2W × 0..2H. Primary dots sit where both coordinates are even, secondary dots
   where both are odd; every point with x + y odd is a crossing. The cord runs diagonally from crossing to
   crossing. At each crossing it crosses ('X') or is turned by a break: 'A' runs through the crossing's two
   primary dots, 'B' through its two secondary dots. The frame is a ring of 'A' breaks. Over and under
   alternate along every cord: the run going NW–SE is on top wherever x is even. Cords are found with a
   union–find over crossing arms. */
import { el } from './kit.js';

export const COLS = ['var(--blue)', 'var(--orange)', 'var(--green)', 'var(--purple)', 'var(--gold, #d6a43a)', 'var(--red, #e0565b)'];
const DIRS = { NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1] };
const OPP = { NE: 'SW', SW: 'NE', NW: 'SE', SE: 'NW' };
export const key = (x, y) => x + ',' + y;

export function model(W, H, brk) {
  const inside = (x, y) => x >= 0 && y >= 0 && x <= 2 * W && y <= 2 * H;
  const onFrame = (x, y) => x === 0 || y === 0 || x === 2 * W || y === 2 * H;
  const state = (x, y) => onFrame(x, y) ? 'A' : (brk.get(key(x, y)) || 'X');
  const horiz = (x, y, st) => (x % 2 === 1) === (st === 'A');
  function arms(x, y) {
    const st = state(x, y), h = horiz(x, y, st);
    const ps = st === 'X' ? [['NE', 'SW'], ['NW', 'SE']] : h ? [['NE', 'NW'], ['SE', 'SW']] : [['NE', 'SE'], ['NW', 'SW']];
    return ps.filter(([a, b]) => [a, b].every(d => inside(x + DIRS[d][0], y + DIRS[d][1])));
  }
  const crossings = [], interior = [];
  for (let y = 0; y <= 2 * H; y++) for (let x = 0; x <= 2 * W; x++) if ((x + y) % 2 === 1) { crossings.push([x, y]); if (!onFrame(x, y)) interior.push([x, y]); }
  const parent = new Map(), find = a => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
  const add = a => { if (!parent.has(a)) parent.set(a, a); }, join = (a, b) => { add(a); add(b); parent.set(find(a), find(b)); };
  for (const [x, y] of crossings) for (const [a, b] of arms(x, y)) {
    join(key(x, y) + a, key(x, y) + b);
    for (const d of [a, b]) join(key(x, y) + d, key(x + DIRS[d][0], y + DIRS[d][1]) + OPP[d]);
  }
  const roots = new Map(); for (const a of parent.keys()) { const r = find(a); if (!roots.has(r)) roots.set(r, roots.size); }
  const cordOf = a => roots.get(find(a));
  const nX = interior.filter(([x, y]) => state(x, y) === 'X').length;
  return { W, H, crossings, interior, state, horiz, arms, onFrame, cords: roots.size, cordOf, nX };
}

/* draw the knot into an SVG group fitted to an S × S box; returns the mapping, for tap handling */
export function render(g, m, S, opts = {}) {
  const { W, H } = m, sc = Math.min((S - 30) / (2 * W), (S - 30) / (2 * H)), ox = (S - 2 * W * sc) / 2, oy = (S - 2 * H * sc) / 2;
  const P = (x, y) => [ox + x * sc, oy + y * sc];
  if (opts.grid) {
    for (let y = 0; y <= 2 * H; y++) for (let x = 0; x <= 2 * W; x++) {
      if ((x + y) % 2) continue;
      const [px, py] = P(x, y), primary = x % 2 === 0;
      el('circle', { cx: px, cy: py, r: primary ? 3 : 2, fill: primary ? 'var(--ink)' : 'var(--ink-soft)', opacity: .6 }, g);
    }
    for (let k = -2 * H; k <= 2 * W; k += 2) {
      const a = P(Math.max(0, k), Math.max(0, -k)), b = P(Math.min(2 * W, 2 * H + k), Math.min(2 * H, 2 * W - k));
      el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'var(--line)', 'stroke-dasharray': '2 4' }, g);
    }
    for (let k = 0; k <= 2 * W + 2 * H; k += 2) {
      const pts = []; for (let x = 0; x <= 2 * W; x++) { const y = k - x; if (y >= 0 && y <= 2 * H) pts.push(P(x, y)); }
      if (pts.length > 1) el('line', { x1: pts[0][0], y1: pts[0][1], x2: pts[pts.length - 1][0], y2: pts[pts.length - 1][1], stroke: 'var(--line)', 'stroke-dasharray': '2 4' }, g);
    }
  }
  for (const [x, y] of m.crossings) {
    const st = m.state(x, y); if (st === 'X') continue;
    const fr = m.onFrame(x, y), h = m.horiz(x, y, st), [a, b] = h ? [P(x - 1, y), P(x + 1, y)] : [P(x, y - 1), P(x, y + 1)];
    if (opts.grid || fr) el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: fr ? 'var(--line)' : 'var(--ink)', 'stroke-width': fr ? 1 : 2.5, 'stroke-linecap': 'round', opacity: fr ? .8 : .7 }, g);
  }
  const band = Math.max(5, sc * .42), under = [], over = [];
  const mid = (x, y, d) => P(x + DIRS[d][0] / 2, y + DIRS[d][1] / 2);
  for (const [x, y] of m.crossings) {
    const st = m.state(x, y), c = P(x, y);
    for (const [a, b] of m.arms(x, y)) {
      const m1 = mid(x, y, a), m2 = mid(x, y, b), col = opts.mono ? 'var(--blue)' : COLS[m.cordOf(key(x, y) + a) % COLS.length];
      let d;
      if (st === 'X') d = 'M' + m1.join(' ') + 'L' + m2.join(' ');
      else { const k = .55, c1 = [m1[0] + (c[0] - m1[0]) * k, m1[1] + (c[1] - m1[1]) * k], c2 = [m2[0] + (c[0] - m2[0]) * k, m2[1] + (c[1] - m2[1]) * k]; d = 'M' + m1.join(' ') + 'C' + c1.join(' ') + ' ' + c2.join(' ') + ' ' + m2.join(' '); }
      const isOver = st !== 'X' || ((a === 'NW' || a === 'SE') === (x % 2 === 0));
      (isOver ? over : under).push({ d, col });
    }
  }
  for (const list of [under, over]) for (const { d, col } of list) {
    el('path', { d, fill: 'none', stroke: 'var(--panel)', 'stroke-width': band + 5, 'stroke-linecap': 'butt' }, g);
    el('path', { d, fill: 'none', stroke: col, 'stroke-width': band, 'stroke-linecap': 'round' }, g);
  }
  // the interior crossing nearest a tap, in this drawing's coordinates
  function hit(vx, vy) {
    let best = null, bd = 1e9;
    for (const [x, y] of m.interior) { const [px, py] = P(x, y), dd = Math.hypot(px - vx, py - vy); if (dd < bd) { bd = dd; best = [x, y]; } }
    return bd <= sc * .8 ? best : null;
  }
  return { hit, P, sc };
}
export const NEXT = { X: 'A', A: 'B', B: 'X' };
