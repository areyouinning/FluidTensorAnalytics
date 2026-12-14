/* The One Cord puzzle: change as few crossings as you can until the whole knot is a single cord.
   Each level starts from a knot of several cords. Tap between dots to cycle a crossing (crossing → break one
   way → break the other way); a "change" is any crossing left different from how the level began, however
   many taps it took. Par is the fewest changes that work, found by exhaustive search when the levels were
   made (every set of par changes was tried, and none smaller works). The knot engine is knotcore.js. */
import { svg, el, clear, controls, button, picker, readouts } from './kit.js';
import { model, render, key, NEXT } from './knotcore.js';

export const LEVELS = [{"W":2,"H":2,"par":1,"brk":[]},{"W":4,"H":2,"par":1,"brk":[]},{"W":3,"H":3,"par":2,"brk":[]},{"W":4,"H":3,"par":2,"brk":[["2,1","B"],["6,1","B"],["3,2","B"],["4,3","B"],["6,3","A"],["7,4","A"],["2,5","A"]]},{"W":3,"H":4,"par":2,"brk":[["2,1","A"],["4,1","A"],["5,2","B"]]},{"W":4,"H":4,"par":2,"brk":[["2,1","B"],["6,1","B"],["7,2","A"],["6,3","A"],["1,4","A"],["4,5","B"],["5,6","B"],["7,6","B"],["2,7","A"],["6,7","B"]]},{"W":4,"H":4,"par":3,"brk":[["4,1","B"],["1,2","A"],["3,2","B"],["7,2","A"],["2,3","A"],["1,4","A"],["7,4","A"],["4,5","A"],["1,6","B"],["2,7","B"]]},{"W":5,"H":4,"par":3,"brk":[["4,1","A"],["3,2","A"],["7,2","A"],["1,4","B"],["9,4","A"],["6,5","B"],["8,5","A"],["1,6","A"],["5,6","B"],["9,6","B"],["2,7","A"],["4,7","A"],["8,7","A"]]}];

export default function (fig) {
  const S = 360;
  const s = svg(fig, S, S, 'A Celtic knot puzzle. Tap between dots to change crossings until the knot is one single cord.');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig);
  const [cordR, chR, msgR] = readouts(fig, ['Cords', 'Changes (par)', 'Status']);
  let L = 0, start, brk, view = null, best = {};
  try { best = JSON.parse(localStorage.getItem('fta.onecord') || '{}'); } catch (e) {}
  const changes = () => { let n = 0; const ks = new Set([...start.keys(), ...brk.keys()]); for (const k of ks) if ((start.get(k) || 'X') !== (brk.get(k) || 'X')) n++; return n; };
  function load(i) { L = i; start = new Map(LEVELS[i].brk); brk = new Map(start); draw(); }
  function draw() {
    clear(g);
    const lv = LEVELS[L], m = model(lv.W, lv.H, brk), n = changes(), won = m.cords === 1;
    view = render(g, m, S, { grid: true });
    cordR.textContent = String(m.cords);
    chR.textContent = n + ' (' + lv.par + ')';
    if (won && (best[L] == null || n < best[L])) { best[L] = n; try { localStorage.setItem('fta.onecord', JSON.stringify(best)); } catch (e) {} }
    msgR.textContent = won ? (n <= lv.par ? 'One cord, at par!' : 'One cord. Par is ' + lv.par + ': try again?') : 'Join the ' + m.cords + ' cords into one';
    pick && levelButtons.forEach((b, j) => { b.textContent = (j + 1) + (best[j] != null ? (best[j] <= LEVELS[j].par ? ' ★' : ' ✓') : ''); });
  }
  s.addEventListener('click', e => {
    const r = s.getBoundingClientRect(), c = view.hit((e.clientX - r.left) / r.width * S, (e.clientY - r.top) / r.height * S);
    if (!c) return;
    const k = key(c[0], c[1]), next = NEXT[brk.get(k) || 'X'];
    if (next === 'X') brk.delete(k); else brk.set(k, next);
    draw();
  });
  let levelButtons = [];
  const pick = picker(box, LEVELS.map((_, j) => String(j + 1)), 0, j => load(j));
  levelButtons = [...box.querySelectorAll('button')];
  button(box2, 'Start this level again', () => load(L));
  load(0);
}
