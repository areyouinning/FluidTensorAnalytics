/* The golden rectangle from a square, and the spiral of squares inside it.
   Step 1: a square of side 1. Step 2: from the midpoint of its base, swing the diagonal down to the base line;
   it reaches (1 + √5)/2 = φ from the left corner, giving a φ × 1 rectangle. The added piece is φ − 1 = 1/φ by 1,
   itself golden. Then keep cutting a square off the golden rectangle that is left: each leftover is golden again,
   1/φ the size, and quarter circles drawn in the squares make the golden spiral, a logarithmic spiral that grows
   by φ every quarter turn. */
import { svg, el, clear, label, controls, slider, readouts } from './kit.js';

const PHI = (1 + Math.sqrt(5)) / 2;
export default function (fig) {
  const s = svg(fig, 380, 260, 'A square swung out into a golden rectangle, then cut into ever smaller squares with a spiral running through them.');
  const g = el('g', {}, s);
  const box = controls(fig);
  const [rR, sR] = readouts(fig, ['Long side ÷ short side', 'This step']);
  let step = 1;
  const U = 210, X0 = (380 - PHI * U) / 2, Y0 = 20;   // a unit square is U pixels
  const P = (x, y) => [X0 + x * U, Y0 + y * U];
  function draw() {
    clear(g);
    const line = (a, b, st = {}) => { const p = P(...a), q = P(...b); el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: st.c || 'var(--ink)', 'stroke-width': st.w || 2, 'stroke-dasharray': st.d || '' }, g); };
    const rect = (x, y, w, h, c, o) => { const p = P(x, y); el('rect', { x: p[0], y: p[1], width: w * U, height: h * U, fill: c, opacity: o, stroke: 'var(--ink)', 'stroke-width': 1.5 }, g); };
    rect(0, 0, 1, 1, 'var(--blue)', .18);
    if (step >= 2) {
      line([.5, 1], [1, 0], { c: 'var(--orange)', d: '5 4' });
      const c = P(.5, 1), r = Math.sqrt(1.25) * U; el('path', { d: `M${P(1, 0).join(' ')}A${r} ${r} 0 0 1 ${P(PHI, 1).join(' ')}`, fill: 'none', stroke: 'var(--orange)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, g);
      el('circle', { cx: c[0], cy: c[1], r: 4, fill: 'var(--orange)' }, g);
    }
    if (step >= 3) rect(1, 0, PHI - 1, 1, 'var(--gold, #d6a43a)', .25);
    // cutting squares off what is left: the leftover rectangle turns a quarter each time
    let x = 1, y = 0, w = PHI - 1, h = 1, d = '', cuts = Math.max(0, step - 3);
    let arc = `M${P(0, 1).join(' ')}A${U} ${U} 0 0 1 ${P(1, 0).join(' ')}`;
    for (let k = 0; k < cuts; k++) {
      const sq = Math.min(w, h), dir = k % 4;
      let sx, sy, a0, a1;
      if (dir === 0) { sx = x; sy = y; a0 = [x, y]; a1 = [x + sq, y + sq]; x = x; y = y + sq; h -= sq; }            // top square of a tall piece
      else if (dir === 1) { sx = x + w - sq; sy = y; a0 = [x + w, y]; a1 = [x + w - sq, y + sq]; w -= sq; }      // right square
      else if (dir === 2) { sx = x; sy = y + h - sq; a0 = [x + sq, y + h]; a1 = [x, y + h - sq]; h -= sq; }     // bottom square
      else { sx = x; sy = y; a0 = [x, y + sq]; a1 = [x + sq, y]; x += sq; w -= sq; }                            // left square
      rect(sx, sy, sq, sq, ['var(--green)', 'var(--purple)', 'var(--blue)', 'var(--orange)'][k % 4], .16);
      arc += `A${sq * U} ${sq * U} 0 0 1 ${P(...a1).join(' ')}`;
    }
    if (step >= 4) el('path', { d: arc, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.5 }, g);
    label(g, ...P(.5, 1).map((v, i) => v + (i ? 18 : 0)), '1', { size: 13 });
    rR.textContent = step < 2 ? '1' : PHI.toFixed(5) + '…';
    sR.textContent = step <= 4 ? ['', 'A square', 'Swing the diagonal down', 'The strip is golden too', 'Cut a square off'][step] : cuts + ' squares cut';
  }
  slider(box, 'Step ', 1, 11, 1, step, v => String(v), v => { step = v; draw(); });
  draw();
}
