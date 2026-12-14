/* Celtic knotwork from a dot grid and break lines: tap between dots to cycle a crossing through
   crossing → break one way → break the other way. The engine (grid, weaving, cord counting) is knotcore.js. */
import { svg, el, clear, controls, slider, button, picker, readouts, rng } from './kit.js';
import { model, render, key, NEXT } from './knotcore.js';

export default function (fig) {
  const S = 360;
  const s = svg(fig, S, S, 'A Celtic knot drawn over a grid of dots. Tap between two dots to add or remove a break; the path re-weaves around it.');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig), box3 = controls(fig);
  const [loopR, crossR] = readouts(fig, ['Separate cords', 'Crossings']);
  let W = 3, H = 3, brk = new Map(), showGrid = true, R = rng(5), view = null;
  function draw() {
    clear(g);
    const m = model(W, H, brk);
    view = render(g, m, S, { grid: showGrid });
    loopR.textContent = String(m.cords);
    crossR.textContent = String(m.nX);
  }
  s.addEventListener('click', e => {
    const r = s.getBoundingClientRect(), c = view.hit((e.clientX - r.left) / r.width * S, (e.clientY - r.top) / r.height * S);
    if (!c) return;
    const k = key(c[0], c[1]), next = NEXT[brk.get(k) || 'X'];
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
