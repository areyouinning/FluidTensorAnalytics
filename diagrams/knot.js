/* Celtic knotwork from a dot grid and break lines.
   Coordinates: a W × H knot (in units) lives on the box 0..2W × 0..2H. Primary dots sit where both coordinates
   are even, secondary dots where both are odd. Every point with x + y odd is a crossing, halfway between two
   primary dots one way and two secondary dots the other. The path runs diagonally from crossing to crossing.
   At each crossing the path either crosses (over one way, under the other) or is turned by a break: a short
   line joining the two dots on either side, which the path bends around without crossing. The outer frame is
   a ring of breaks. Over and under alternate along every strand: the strand running down-right is on top
   wherever x is even. Strands are traced with a union–find over crossing arms, and each closed loop gets
   its own colour, so you can count the cords. */
import { svg, el, clear, label, controls, slider, button, picker, readouts, rng } from './kit.js';

const COLS = ['var(--blue)', 'var(--orange)', 'var(--green)', 'var(--purple)', 'var(--gold, #d6a43a)', 'var(--red, #e0565b)'];
const DIRS = { NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1] };
const OPP = { NE: 'SW', SW: 'NE', NW: 'SE', SE: 'NW' };
// which arms a crossing joins, by state. 'X' crosses; 'A' breaks along the line through its primary dots,
// 'B' along the line through its secondary dots. A break line is horizontal or vertical depending on where
// the crossing sits, so the pairs are worked out per crossing.
function pairs(state, horizontalBreak) {
  if (state === 'X') return [['NE', 'SW'], ['NW', 'SE']];
  return horizontalBreak ? [['NE', 'NW'], ['SE', 'SW']] : [['NE', 'SE'], ['NW', 'SW']];
}

export default function (fig) {
  const S = 360;
  const s = svg(fig, S, S, 'A Celtic knot drawn over a grid of dots. Tap between two dots to add or remove a break; the path re-weaves around it.');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig), box3 = controls(fig);
  const [loopR, crossR] = readouts(fig, ['Separate cords', 'Crossings']);
  let W = 3, H = 3, brk = new Map(), showGrid = true, R = rng(5);
  const key = (x, y) => x + ',' + y;
  const inside = (x, y) => x >= 0 && y >= 0 && x <= 2 * W && y <= 2 * H;
  const isCross = (x, y) => (x + y) % 2 === 1 && inside(x, y);
  const onFrame = (x, y) => x === 0 || y === 0 || x === 2 * W || y === 2 * H;
  // a crossing's break line runs horizontal when its primary dots are left and right of it (x odd, y even)
  // and the chosen break is 'A', or its secondary dots are left and right (x even, y odd) and the break is 'B'
  function state(x, y) {
    if (onFrame(x, y)) return (y === 0 || y === 2 * H) ? 'A' : 'A';   // the frame: breaks along the edge, through primary dots
    return brk.get(key(x, y)) || 'X';
  }
  const horiz = (x, y, st) => (x % 2 === 1) === (st === 'A');   // x odd: primary dots left/right
  function arms(x, y) {   // the joined arm pairs, dropping arms that would leave the box
    const st = state(x, y), ps = pairs(st, horiz(x, y, st));
    return ps.filter(([a, b]) => [a, b].every(d => inside(x + DIRS[d][0], y + DIRS[d][1])));
  }
  let sc = 1, ox = 0, oy = 0;
  const P = (x, y) => [ox + x * sc, oy + y * sc];
  function draw() {
    clear(g);
    sc = Math.min((S - 30) / (2 * W), (S - 30) / (2 * H)); ox = (S - 2 * W * sc) / 2; oy = (S - 2 * H * sc) / 2;
    // union–find over arms, to colour each closed cord
    const parent = new Map(), find = a => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
    const add = a => { if (!parent.has(a)) parent.set(a, a); }, join = (a, b) => { add(a); add(b); parent.set(find(a), find(b)); };
    const crossings = [];
    for (let y = 0; y <= 2 * H; y++) for (let x = 0; x <= 2 * W; x++) if (isCross(x, y)) crossings.push([x, y]);
    let nX = 0;
    for (const [x, y] of crossings) {
      for (const [a, b] of arms(x, y)) {
        join(key(x, y) + a, key(x, y) + b);
        for (const d of [a, b]) join(key(x, y) + d, key(x + DIRS[d][0], y + DIRS[d][1]) + OPP[d]);   // the segment to the neighbour
      }
      if (state(x, y) === 'X' && !onFrame(x, y)) nX++;
    }
    const roots = new Map(); for (const a of parent.keys()) { const r = find(a); if (!roots.has(r)) roots.set(r, roots.size); }
    const colOf = a => COLS[roots.get(find(a)) % COLS.length];
    // the grid
    if (showGrid) {
      for (let y = 0; y <= 2 * H; y++) for (let x = 0; x <= 2 * W; x++) {
        if ((x + y) % 2) continue;
        const [px, py] = P(x, y), primary = x % 2 === 0;
        el('circle', { cx: px, cy: py, r: primary ? 3 : 2, fill: primary ? 'var(--ink)' : 'var(--ink-soft)', opacity: .6 }, g);
      }
      for (let k = -2 * H; k <= 2 * W; k += 2) {   // the diagonal guide lines the path follows
        const a = P(Math.max(0, k), Math.max(0, -k)), b = P(Math.min(2 * W, 2 * H + k), Math.min(2 * H, 2 * W - k));
        el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'var(--line)', 'stroke-dasharray': '2 4' }, g);
      }
      for (let k = 0; k <= 2 * W + 2 * H; k += 2) {
        const pts = []; for (let x = 0; x <= 2 * W; x++) { const y = k - x; if (y >= 0 && y <= 2 * H) pts.push(P(x, y)); }
        if (pts.length > 1) el('line', { x1: pts[0][0], y1: pts[0][1], x2: pts[pts.length - 1][0], y2: pts[pts.length - 1][1], stroke: 'var(--line)', 'stroke-dasharray': '2 4' }, g);
      }
    }
    // break lines
    for (const [x, y] of crossings) {
      const st = state(x, y); if (st === 'X') continue;
      const h = horiz(x, y, st), [a, b] = h ? [P(x - 1, y), P(x + 1, y)] : [P(x, y - 1), P(x, y + 1)];
      if (showGrid || onFrame(x, y)) el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: onFrame(x, y) ? 'var(--line)' : 'var(--ink)', 'stroke-width': onFrame(x, y) ? 1 : 2.5, 'stroke-linecap': 'round', opacity: onFrame(x, y) ? .8 : .7 }, g);
    }
    // the cord: each crossing draws its two pieces, from the midpoints of its arms
    const band = Math.max(5, sc * .42), under = [], over = [];
    const mid = (x, y, d) => P(x + DIRS[d][0] / 2, y + DIRS[d][1] / 2);
    for (const [x, y] of crossings) {
      const st = state(x, y), c = P(x, y);
      for (const [a, b] of arms(x, y)) {
        const m1 = mid(x, y, a), m2 = mid(x, y, b), col = colOf(key(x, y) + a);
        let d;
        if (st === 'X') d = 'M' + m1.join(' ') + 'L' + m2.join(' ');
        else {   // bend around the break: leave along the arm, curve, come back along the other arm
          const k = .55, c1 = [m1[0] + (c[0] - m1[0]) * k, m1[1] + (c[1] - m1[1]) * k], c2 = [m2[0] + (c[0] - m2[0]) * k, m2[1] + (c[1] - m2[1]) * k];
          d = 'M' + m1.join(' ') + 'C' + c1.join(' ') + ' ' + c2.join(' ') + ' ' + m2.join(' ');
        }
        // over and under: the strand running NW–SE is on top where x is even
        const isOver = st !== 'X' || ((a === 'NW' || a === 'SE') === (x % 2 === 0));
        (isOver ? over : under).push({ d, col });
      }
    }
    for (const list of [under, over]) for (const { d, col } of list) {
      el('path', { d, fill: 'none', stroke: 'var(--panel)', 'stroke-width': band + 5, 'stroke-linecap': 'butt' }, g);
      el('path', { d, fill: 'none', stroke: col, 'stroke-width': band, 'stroke-linecap': 'round' }, g);
    }
    loopR.textContent = String(roots.size);
    crossR.textContent = String(nX);
  }
  // tap between dots to cycle a crossing: crossing → break one way → break the other way → crossing
  s.addEventListener('click', e => {
    const r = s.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * S, vy = (e.clientY - r.top) / r.height * S;
    const gx = Math.round((vx - ox) / sc), gy = Math.round((vy - oy) / sc);
    let best = null, bd = 1e9;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = gx + dx, y = gy + dy; if (!isCross(x, y) || onFrame(x, y)) continue;
      const [px, py] = P(x, y), dd = Math.hypot(px - vx, py - vy); if (dd < bd) { bd = dd; best = [x, y]; }
    }
    if (!best || bd > sc * .8) return;
    const k = key(best[0], best[1]), cur = brk.get(k) || 'X';
    const next = { X: 'A', A: 'B', B: 'X' }[cur];
    if (next === 'X') brk.delete(k); else brk.set(k, next);
    draw();
  });
  const PRESETS = [
    ['Plain', () => {}],
    ['Rings', () => { for (let y = 1; y < 2 * H; y++) for (let x = 1; x < 2 * W; x++) if ((x + y) % 2 && x % 2 === 0 && y % 4 === 1) brk.set(key(x, y), 'A'); }],
    ['Cross', () => { for (let y = 1; y < 2 * H; y++) for (let x = 1; x < 2 * W; x++) if ((x + y) % 2 && (x === W || y === H)) brk.set(key(x, y), x === W ? (x % 2 ? 'B' : 'A') : (x % 2 ? 'A' : 'B')); }],
    ['Random', () => { for (let y = 1; y < 2 * H; y++) for (let x = 1; x < 2 * W; x++) if ((x + y) % 2 && R() < .22) brk.set(key(x, y), R() < .5 ? 'A' : 'B'); }]
  ];
  let preset = 0;
  const apply = () => { brk = new Map(); PRESETS[preset][1](); draw(); };
  slider(box, 'Width ', 1, 7, 1, W, v => v + ' units', v => { W = v; apply(); });
  slider(box, 'Height ', 1, 7, 1, H, v => v + ' units', v => { H = v; apply(); });
  picker(box2, PRESETS.map(p => p[0]), 0, j => { preset = j; apply(); });
  button(box3, 'Show or hide the grid', () => { showGrid = !showGrid; draw(); });
  button(box3, 'Clear breaks', () => { brk = new Map(); draw(); });
  apply();
}
