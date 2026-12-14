/* Lucas numbers from powers of φ. With φ = (1 + √5)/2 and ψ = −1/φ, the Lucas number Lₙ = φⁿ + ψⁿ exactly:
   2, 1, 3, 4, 7, 11, 18, 29, 47, 76, 123, … For even n, ψⁿ = +1/φⁿ is added; for odd n, 1/φⁿ is taken away,
   and the decimals cancel to leave a whole number. The Fibonacci numbers come the same way, Fₙ = (φⁿ − ψⁿ)/√5. */
import { svg, el, clear, label, controls, slider, readouts } from './kit.js';

const PHI = (1 + Math.sqrt(5)) / 2;
export default function (fig) {
  const s = svg(fig, 380, 150, 'Powers of the golden ratio and its reciprocal adding to a whole Lucas number.');
  const g = el('g', {}, s);
  const box = controls(fig);
  const [lR, fR] = readouts(fig, ['Lucas number Lₙ', 'Fibonacci number Fₙ']);
  let n = 7;
  function draw() {
    clear(g);
    const a = PHI ** n, b = (-1 / PHI) ** n, L = Math.round(a + b), F = Math.round((a - b) / Math.sqrt(5));
    label(g, 20, 34, 'φ' + sup(n) + ' =', { a: 'start', size: 15, w: 600 }); label(g, 360, 34, a.toFixed(10), { a: 'end', size: 15, cls: 'mono' });
    label(g, 20, 66, (n % 2 ? '−' : '+') + ' (1/φ)' + sup(n) + ' =', { a: 'start', size: 15, w: 600 }); label(g, 360, 66, Math.abs(b).toFixed(10), { a: 'end', size: 15, cls: 'mono' });
    el('line', { x1: 200, y1: 80, x2: 360, y2: 80, stroke: 'var(--ink)', 'stroke-width': 1.5 }, g);
    label(g, 20, 110, 'L' + sub(n) + ' =', { a: 'start', size: 17, w: 700, fill: 'var(--orange)' }); label(g, 360, 110, (a + b).toFixed(10), { a: 'end', size: 17, w: 700, fill: 'var(--orange)', cls: 'mono' });
    label(g, 190, 140, n % 2 ? 'odd n: the small part is taken away' : 'even n: the small part is added', { size: 11, cls: 'soft' });
    lR.textContent = String(L); fR.textContent = String(F);
  }
  const sup = k => String(k).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''), sub = k => String(k).split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('');
  slider(box, 'n ', 0, 20, 1, n, v => String(v), v => { n = v; draw(); });
  draw();
}
