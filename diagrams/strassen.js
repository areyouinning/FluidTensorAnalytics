/* Multiplying two 2 × 2 matrices with eight products (schoolbook) or seven (Strassen, 1969).
   Strassen's products:
     M1 = (a11 + a22)(b11 + b22)   M2 = (a21 + a22) b11   M3 = a11 (b12 − b22)   M4 = a22 (b21 − b11)
     M5 = (a11 + a12) b22          M6 = (a21 − a11)(b11 + b12)                   M7 = (a12 − a22)(b21 + b22)
     C11 = M1 + M4 − M5 + M7   C12 = M3 + M5   C21 = M2 + M4   C22 = M1 − M2 + M3 + M6
   The entries can themselves be blocks, so the trick nests: n = 2^k takes 7^k block products instead of 8^k,
   which is n^log₂7 ≈ n^2.807 instead of n³. */
import { svg, el, clear, label, controls, slider, button, picker, readouts, rng } from './kit.js';

const BLUE = 'var(--blue)', ORANGE = 'var(--orange)', GREEN = 'var(--green)', INK = 'var(--ink)', SOFT = 'var(--ink-soft)', LINE = 'var(--line)', SUNK = 'var(--sunk)';

export function strassen(a, b) {
  const [[a11, a12], [a21, a22]] = a, [[b11, b12], [b21, b22]] = b;
  const M = [(a11 + a22) * (b11 + b22), (a21 + a22) * b11, a11 * (b12 - b22), a22 * (b21 - b11), (a11 + a12) * b22, (a21 - a11) * (b11 + b12), (a12 - a22) * (b21 + b22)];
  return { M, C: [[M[0] + M[3] - M[4] + M[6], M[2] + M[4]], [M[1] + M[3], M[0] - M[1] + M[2] + M[5]]] };
}
export function schoolbook(a, b) {
  const P = [a[0][0] * b[0][0], a[0][1] * b[1][0], a[0][0] * b[0][1], a[0][1] * b[1][1], a[1][0] * b[0][0], a[1][1] * b[1][0], a[1][0] * b[0][1], a[1][1] * b[1][1]];
  return { P, C: [[P[0] + P[1], P[2] + P[3]], [P[4] + P[5], P[6] + P[7]]] };
}

export default function (fig) {
  const W = 380, H = 330;
  const s = svg(fig, W, H, 'Two 2 by 2 matrices multiplied with the schoolbook method or with Strassen’s seven products, giving the same answer.');
  const g = el('g', {}, s);
  const box = controls(fig), box2 = controls(fig);
  const [mulR, bigR, saveR] = readouts(fig, ['Products, 2 × 2', 'Products, n = 2^k', 'Saving']);
  let R = rng(7), A, B, mode = 1, k = 10;
  const roll = () => { const v = () => 1 + Math.floor(R() * 9); A = [[v(), v()], [v(), v()]]; B = [[v(), v()], [v(), v()]]; };
  function mat(x, y, m, name, col) {
    label(g, x + 34, y - 8, name, { size: 13, w: 700, fill: col });
    el('rect', { x, y, width: 68, height: 56, rx: 6, fill: SUNK, stroke: LINE }, g);
    m.forEach((row, i) => row.forEach((v, j) => label(g, x + 17 + j * 34, y + 23 + i * 26, String(v), { size: 15, w: 600 })));
  }
  function draw() {
    clear(g);
    mat(14, 24, A, 'A', BLUE); label(g, 96, 56, '×', { size: 18 }); mat(108, 24, B, 'B', ORANGE);
    const sch = schoolbook(A, B), st = strassen(A, B), C = mode ? st.C : sch.C;
    label(g, 192, 56, '=', { size: 18 }); mat(206, 24, C, 'C = AB', GREEN);
    const same = JSON.stringify(st.C) === JSON.stringify(sch.C);
    label(g, 290, 52, same ? '✓ same as' : '✗', { a: 'start', size: 11, fill: GREEN, w: 600 });
    label(g, 290, 66, same ? 'schoolbook' : '', { a: 'start', size: 11, fill: GREEN, w: 600 });
    const rows = mode ? [
      ['M1 = (a11 + a22)(b11 + b22)', st.M[0]], ['M2 = (a21 + a22) b11', st.M[1]], ['M3 = a11 (b12 − b22)', st.M[2]], ['M4 = a22 (b21 − b11)', st.M[3]],
      ['M5 = (a11 + a12) b22', st.M[4]], ['M6 = (a21 − a11)(b11 + b12)', st.M[5]], ['M7 = (a12 − a22)(b21 + b22)', st.M[6]]
    ] : [
      ['a11·b11', sch.P[0]], ['a12·b21', sch.P[1]], ['a11·b12', sch.P[2]], ['a12·b22', sch.P[3]],
      ['a21·b11', sch.P[4]], ['a22·b21', sch.P[5]], ['a21·b12', sch.P[6]], ['a22·b22', sch.P[7]]
    ];
    rows.forEach(([t, v], i) => {
      const y = 112 + i * 21;
      el('rect', { x: 14, y: y - 15, width: 22, height: 19, rx: 4, fill: mode ? ORANGE : BLUE, opacity: .85 }, g);
      label(g, 25, y, String(i + 1), { size: 11, w: 700, fill: 'var(--on-accent)' });
      label(g, 44, y, t, { a: 'start', size: 12.5, cls: 'mono' });
      label(g, 366, y, '= ' + v, { a: 'end', size: 12.5, w: 600 });
    });
    const ry = 112 + rows.length * 21 + 8;
    label(g, 14, ry, mode ? 'C11 = M1 + M4 − M5 + M7   C12 = M3 + M5' : 'C11 = 1 + 2   C12 = 3 + 4', { a: 'start', size: 11.5, cls: 'soft' });
    label(g, 14, ry + 17, mode ? 'C21 = M2 + M4   C22 = M1 − M2 + M3 + M6' : 'C21 = 5 + 6   C22 = 7 + 8', { a: 'start', size: 11.5, cls: 'soft' });
    mulR.textContent = mode ? '7' : '8';
    const n = 2 ** k, ratio = (8 / 7) ** k;
    bigR.textContent = (mode ? 7 ** k : 8 ** k).toLocaleString();
    saveR.textContent = mode ? ratio.toFixed(1) + '× fewer' : 'none';
  }
  picker(box, ['Schoolbook: 8', 'Strassen: 7'], mode, j => { mode = j; draw(); });
  button(box, 'New numbers', () => { roll(); draw(); });
  slider(box2, 'Nest it k times, n = 2^k: k ', 1, 14, 1, k, v => String(v), v => { k = v; draw(); });
  roll(); draw();
}
