/* Where the exponent stands: the most unit pairs among n points grows like n to some power between 1 and 4/3.
   Marked: Erdős's conjecture (no fixed power above 1, written 1 + o(1)); the exponent from the human-digested
   version of OpenAI's proof, 1 + 6.24·10⁻³⁸ (Alon et al., arXiv 2605.20695, eq. 2.2); Sawin's explicit 1.014114
   (arXiv 2605.20579); the upper bound 4/3 (Spencer, Szemerédi and Trotter, 1984). A magnifier slider zooms in
   on 1 by powers of ten, so the 10⁻³⁸ gain can be found. */
import { svg, el, clear, label, controls, slider, readouts } from './kit.js';

const BLUE = 'var(--blue)', ORANGE = 'var(--orange)', GREEN = 'var(--green)', PURPLE = 'var(--purple)', INK = 'var(--ink)', SOFT = 'var(--ink-soft)', LINE = 'var(--line)';
// gains above 1, as mantissa · 10^exp so the tiny one survives floating point
const MARKS = [
  { t: 'Erdős’s guess: no fixed gain', m: 0, e: 0, c: SOFT },
  { t: 'OpenAI’s proof, digested: 1 + 6.24·10⁻³⁸', m: 6.24, e: -38, c: ORANGE },
  { t: 'Sawin: 1.014', m: 1.4114, e: -2, c: GREEN },
  { t: 'Upper bound: 4/3', m: 3.3333, e: -1, c: PURPLE }
];

export default function (fig) {
  const s = svg(fig, 380, 200, 'A number line from 1 to 4/3 marking the known exponents for the unit distance problem, with a magnifier near 1.');
  const g = el('g', {}, s);
  const box = controls(fig);
  const [wR] = readouts(fig, ['The line now spans']);
  let z = 0;
  const X0 = 26, X1 = 354, Y = 92;
  function draw() {
    clear(g);
    // window [1, 1 + W], W = (1/3)·10^-z; a gain g sits at (g / W) of the way along
    el('line', { x1: X0, y1: Y, x2: X1, y2: Y, stroke: INK, 'stroke-width': 2 }, g);
    label(g, X0, Y + 22, '1', { size: 12, w: 700 });
    label(g, X1, Y + 22, z ? '1 + ⅓·10⁻' + z : '4/3', { size: 12, w: 700 });
    MARKS.forEach((k, i) => {
      if (k.m === 0) { el('circle', { cx: X0, cy: Y, r: 6, fill: k.c }, g); label(g, X0 + 2, Y - 54, k.t, { a: 'start', size: 11, fill: k.c, w: 600 }); el('line', { x1: X0, y1: Y - 50, x2: X0, y2: Y - 8, stroke: k.c }, g); return; }
      const frac = k.m / 3.3333 * 10 ** (k.e + 1 + z);   // gain / W
      const up = i % 2 === 0, ty = up ? Y - 30 : Y + 52;
      if (frac > 1.0001) {   // off the right end: point to it
        label(g, X1, ty, k.t + ' →', { a: 'end', size: 11, fill: k.c, w: 600 });
        return;
      }
      const x = X0 + frac * (X1 - X0);
      el('line', { x1: x, y1: Y, x2: x, y2: up ? Y - 24 : Y + 38, stroke: k.c }, g);
      el('circle', { cx: x, cy: Y, r: 6, fill: k.c }, g);
      label(g, Math.min(X1, Math.max(X0, x)), ty, k.t, { a: x > 250 ? 'end' : x < 120 ? 'start' : 'middle', size: 11, fill: k.c, w: 600 });
    });
    label(g, 190, 190, 'the power p in “n points can have about nᵖ unit pairs”', { size: 10.5, cls: 'soft' });
    wR.textContent = z ? '1 to 1 + ⅓·10^−' + z : '1 to 4/3';
  }
  slider(box, 'Magnify near 1 by 10^', 0, 37, 1, z, v => String(v), v => { z = v; draw(); });
  draw();
}
