/* The record for ω, the matrix multiplication exponent, year by year. Values are upper bounds (ω < value).
   From the literature as commonly cited: Strassen 1969 log₂7; Pan 1978; Bini–Capovani–Romani–Lotti 1979;
   Schönhage 1981; Coppersmith–Winograd 1981 and 1990; Strassen 1986 (laser method); Stothers 2010;
   Vassilevska Williams 2012; Le Gall 2014; Alman–Vassilevska Williams 2020; Duan–Wu–Zhou 2022;
   Vassilevska Williams–Xu–Xu–Zhou 2023; Alman–Duan–Vassilevska Williams–Xu–Xu–Zhou 2024; and 2.371177 in 2026,
   as cited by Pass (arXiv 2610.28627) and Li (arXiv 2611.04175). OpenAI, October 2026: ω < 2.258, then ω ≤ 9/4.
   Also drawn: the Ambainis–Filmus–Le Gall (2015) limit of 2.3078 for broad generalizations of the laser method on
   the Coppersmith–Winograd tensors, and OpenAI's unreviewed November 2026 claim that 9/4 is exact. */
import { svg, el, clear, label, controls, slider, readouts } from './kit.js';

const BLUE = 'var(--blue)', ORANGE = 'var(--orange)', GREEN = 'var(--green)', PURPLE = 'var(--purple)', INK = 'var(--ink)', SOFT = 'var(--ink-soft)', LINE = 'var(--line)';
export const RECORDS = [
  [1965, 3, 'schoolbook: n³'],
  [1969, 2.8074, 'Strassen'],
  [1978, 2.796, 'Pan'],
  [1979, 2.7799, 'Bini, Capovani, Romani and Lotti'],
  [1981, 2.522, 'Schönhage'],
  [1981.5, 2.496, 'Coppersmith and Winograd'],
  [1986, 2.479, 'Strassen (the laser method)'],
  [1990, 2.3755, 'Coppersmith and Winograd'],
  [2010, 2.3737, 'Stothers'],
  [2012, 2.3728642, 'Vassilevska Williams'],
  [2014, 2.3728639, 'Le Gall'],
  [2020, 2.3728596, 'Alman and Vassilevska Williams'],
  [2022, 2.371866, 'Duan, Wu and Zhou'],
  [2023, 2.371552, 'Vassilevska Williams, Xu, Xu and Zhou'],
  [2024, 2.371339, 'Alman, Duan, Vassilevska Williams, Xu, Xu and Zhou'],
  [2026, 2.371177, 'the last laser-method record'],
  [2026.6, 2.258, 'OpenAI'],
  [2026.8, 2.25, 'OpenAI: ω ≤ 9/4']
];

export default function (fig) {
  const W = 380, H = 270;
  const s = svg(fig, W, H, 'A step chart of the best known bound on the matrix multiplication exponent from 1969 to 2026, falling from 3 toward 2.25, with lines at 2, 2.25 and 2.3078.');
  const g = el('g', {}, s);
  const box = controls(fig);
  const [rR, whoR] = readouts(fig, ['Best bound', 'Set by']);
  let yr = 2026.8;
  const X0 = 44, X1 = 366, Y0 = 232, Y1 = 14, T0 = 1965, T1 = 2027, V0 = 2, V1 = 3.02;
  const X = t => X0 + (t - T0) / (T1 - T0) * (X1 - X0), Y = v => Y0 - (v - V0) / (V1 - V0) * (Y0 - Y1);
  function draw() {
    clear(g);
    [2, 2.25, 2.5, 2.75, 3].forEach(v => { el('line', { x1: X0, y1: Y(v), x2: X1, y2: Y(v), stroke: LINE }, g); label(g, X0 - 6, Y(v) + 4, String(v), { a: 'end', size: 10, cls: 'soft' }); });
    [1970, 1980, 1990, 2000, 2010, 2020].forEach(t => label(g, X(t), Y0 + 15, String(t), { size: 10, cls: 'soft' }));
    el('line', { x1: X0, y1: Y(2), x2: X1, y2: Y(2), stroke: INK, 'stroke-width': 2 }, g);
    label(g, X0 + 6, Y(2) - 5, 'ω = 2: the hoped-for floor', { a: 'start', size: 10.5, w: 600 });
    el('line', { x1: X0, y1: Y(2.3078), x2: X1, y2: Y(2.3078), stroke: SOFT, 'stroke-dasharray': '2 3' }, g);
    label(g, X0 + 6, Y(2.3078) - 5, 'limit of the old method on its usual tensors (2.3078)', { a: 'start', size: 9.5, cls: 'soft' });
    el('line', { x1: X0, y1: Y(2.25), x2: X1, y2: Y(2.25), stroke: PURPLE, 'stroke-dasharray': '6 4', 'stroke-width': 1.5 }, g);
    label(g, X0 + 6, Y(2.25) + 13, 'claimed exact value, 9/4 (OpenAI, Nov 2026, unreviewed)', { a: 'start', size: 9.5, fill: PURPLE, w: 600 });
    // the staircase up to the chosen year
    const shown = RECORDS.filter(r => r[0] <= yr);
    let d = '';
    shown.forEach((r, i) => { d += (i ? 'H' + X(r[0]).toFixed(1) + 'V' : 'M' + X(r[0]).toFixed(1) + ' ') + Y(r[1]).toFixed(1); });
    d += 'H' + X(Math.max(yr, shown[shown.length - 1][0])).toFixed(1);
    el('path', { d, fill: 'none', stroke: BLUE, 'stroke-width': 2.5 }, g);
    shown.forEach((r, i) => el('circle', { cx: X(r[0]), cy: Y(r[1]), r: i === shown.length - 1 ? 5 : 3, fill: r[2].startsWith('OpenAI') ? ORANGE : BLUE, stroke: INK, 'stroke-width': i === shown.length - 1 ? 1.5 : 0 }, g));
    const last = shown[shown.length - 1];
    rR.textContent = 'ω ' + (last[0] === 1965 ? '≤ 3' : (last[1] === 2.25 ? '≤ ' : '< ') + last[1]) + '  (' + Math.floor(last[0]) + ')';
    whoR.textContent = last[2];
  }
  slider(box, 'Year ', 1965, 2026.8, .1, yr, v => String(Math.floor(v)), v => { yr = v; draw(); });
  draw();
}
