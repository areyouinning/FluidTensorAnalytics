/* A maze that is also a Celtic knot. The maze is a grid of W × H cells; the walls between cells are break lines
   on the knot's primary dot grid (each cell edge passes through exactly one crossing), and an open doorway is a
   crossing left as a crossing. A perfect maze, with exactly one route between any two cells, is made by the
   recursive backtracker; its walls form a single tree joined to the frame, and the cord that runs around a
   tree closes up as one loop, so every perfect maze is a one-cord knot. Walk the firefly from the top-left
   cell to the star: arrow keys, or tap a neighbouring cell. The knot engine is knotcore.js. */
import { svg, el, clear, controls, button, picker, readouts, rng } from './kit.js';
import { model, render, key } from './knotcore.js';

export function makeMaze(W, H, R) {   // { open: Set of "x,y,h|v" doorways, brk: Map of wall breaks }
  const open = new Set(), seen = new Set(['0,0']), st = [[0, 0]];
  while (st.length) {
    const [x, y] = st[st.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !seen.has(a + ',' + b));
    if (!nb.length) { st.pop(); continue; }
    const [a, b] = nb[Math.floor(R() * nb.length)]; seen.add(a + ',' + b);
    open.add(Math.min(x, a) + ',' + Math.min(y, b) + ',' + (a !== x ? 'h' : 'v')); st.push([a, b]);
  }
  const brk = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < W - 1 && !open.has(x + ',' + y + ',h')) brk.set(key(2 * x + 2, 2 * y + 1), 'A');
    if (y < H - 1 && !open.has(x + ',' + y + ',v')) brk.set(key(2 * x + 1, 2 * y + 2), 'A');
  }
  return { open, brk };
}
function canGo(open, x, y, dx, dy) { return dx ? open.has(Math.min(x, x + dx) + ',' + y + ',h') : open.has(x + ',' + Math.min(y, y + dy) + ',v'); }
function shortest(open, W, H) {
  const d = new Map([['0,0', 0]]), q = [[0, 0]];
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= W || b >= H || d.has(a + ',' + b) || !canGo(open, x, y, dx, dy)) continue; d.set(a + ',' + b, d.get(x + ',' + y) + 1); q.push([a, b]); } }
  return d.get((W - 1) + ',' + (H - 1));
}

export default function (fig) {
  const S = 360;
  const s = svg(fig, S, S, 'A maze drawn as a Celtic knot. Move the firefly from the top-left cell to the star.');
  s.setAttribute('tabindex', '0');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig);
  const [movR, bestR, cordR] = readouts(fig, ['Moves', 'Shortest route', 'Cords in the knot']);
  const SIZES = [[5, 5], [8, 8], [11, 11]];
  let W = 5, H = 5, seed = 1, mz, pos, trail, moves, cordMode = 1, best, view;
  function fresh() { mz = makeMaze(W, H, rng(seed * 7919)); pos = [0, 0]; trail = [[0, 0]]; moves = 0; best = shortest(mz.open, W, H); draw(); }
  function draw() {
    clear(g);
    const m = model(W, H, mz.brk), cg = el('g', { opacity: [0, .4, 1][cordMode] }, g);
    view = render(cg, m, S, { grid: false });
    const { P, sc } = view, C = (x, y) => P(2 * x + 1, 2 * y + 1);
    // walls: the breaks, drawn bold
    let d = '';
    for (const [k] of mz.brk) { const [x, y] = k.split(',').map(Number), [a, b] = x % 2 ? [P(x - 1, y), P(x + 1, y)] : [P(x, y - 1), P(x, y + 1)]; d += 'M' + a.join(' ') + 'L' + b.join(' '); }
    const f0 = P(0, 0), f1 = P(2 * W, 2 * H);
    d += 'M' + f0.join(' ') + 'H' + f1[0] + 'V' + f1[1] + 'H' + f0[0] + 'Z';
    el('path', { d, fill: 'none', stroke: 'var(--ink)', 'stroke-width': Math.max(2.5, sc * .14), 'stroke-linecap': 'round' }, g);
    // the route walked so far, the goal and the firefly
    el('path', { d: trail.map((c, i) => (i ? 'L' : 'M') + C(c[0], c[1]).join(' ')).join(''), fill: 'none', stroke: 'var(--gold, #d6a43a)', 'stroke-width': Math.max(3, sc * .22), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .8 }, g);
    const gl = C(W - 1, H - 1); el('path', { d: star(gl[0], gl[1], sc * .55), fill: 'var(--gold, #d6a43a)' }, g);
    const me = C(pos[0], pos[1]); el('circle', { cx: me[0], cy: me[1], r: sc * .42, fill: 'var(--orange)', stroke: 'var(--ink)', 'stroke-width': 1.5 }, g);
    const won = pos[0] === W - 1 && pos[1] === H - 1;
    movR.textContent = won ? moves + (moves === best ? ', the shortest!' : ', home!') : String(moves);
    bestR.textContent = won ? String(best) : '?';
    cordR.textContent = String(m.cords);
  }
  function star(x, y, r) { let p = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; p += (k ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return p + 'Z'; }
  function move(dx, dy) {
    const [x, y] = pos, a = x + dx, b = y + dy;
    if (a < 0 || b < 0 || a >= W || b >= H || !canGo(mz.open, x, y, dx, dy)) return;
    pos = [a, b]; moves++;
    const prev = trail[trail.length - 2]; if (prev && prev[0] === a && prev[1] === b) trail.pop(); else trail.push([a, b]);   // walking back rubs out the trail
    draw();
  }
  s.addEventListener('keydown', e => { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (m) { e.preventDefault(); move(m[0], m[1]); } });
  s.addEventListener('click', e => {
    s.focus({ preventScroll: true });
    const r = s.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * S, vy = (e.clientY - r.top) / r.height * S;
    const me = view.P(2 * pos[0] + 1, 2 * pos[1] + 1), dx = vx - me[0], dy = vy - me[1];
    if (Math.hypot(dx, dy) < view.sc * .5) return;
    Math.abs(dx) > Math.abs(dy) ? move(Math.sign(dx), 0) : move(0, Math.sign(dy));   // a tap steps toward it, one cell
  });
  picker(box, ['Small', 'Medium', 'Large'], 0, j => { [W, H] = SIZES[j]; fresh(); });
  button(box, 'New maze', () => { seed++; fresh(); });
  picker(box2, ['Cord hidden', 'Cord faint', 'Cord bold'], cordMode, j => { cordMode = j; draw(); });
  fresh();
}
