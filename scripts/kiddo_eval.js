/* Kiddo's Games evaluator. Plays each game as a simulated child, through the same rules code the
   page runs (the <script id="core"> block), with reaction time, lapses, aim wobble and wrong turns.

   For each game and child it reports:
     curve   P(win | d) at d = 0, 0.1 ... 1, from N rounds each
     d*      where that curve crosses 80%
     adapt   R children each playing 40 rounds from a fresh dial; win rate over rounds 11-40,
             and the share of children whose own rate over those rounds is within 70-90%
   The dial can only hold 80% if P(win | 0) is above 0.8 and P(win | 1) below it; the report flags
   a game where either end fails.

   node scripts/kiddo_eval.js [game ...] [--n 60] [--reps 40] [--kids precocious5,young4,big8] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), OUTDIR = path.join(__dirname, 'kiddo-eval');
globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'kg-core.js'), 'utf8'), { filename: 'kg-core.js' });
const KG = globalThis.KG;
/* every kg-*.html page registers one game under KG.games; map id -> file by loading each core */
const FILES = {};
for (const f of fs.readdirSync(ROOT).filter(f => /^kg-.*\.html$/.test(f))) { const before = new Set(Object.keys(KG.games)); const m = fs.readFileSync(path.join(ROOT, f), 'utf8').match(/<script id="core">([\s\S]*?)<\/script>/); if (!m) continue; vm.runInThisContext(m[1], { filename: f }); Object.keys(KG.games).filter(k => !before.has(k)).forEach(k => { FILES[k] = f; }); }

const args = process.argv.slice(2), opt = { n: 60, reps: 40, kids: 'precocious5,young4,big8', rounds: 40 };
const games = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else games.push(args[i]); }
if (!games.length) games.push(...Object.keys(FILES).filter(g => fs.existsSync(path.join(ROOT, FILES[g]))));

function load(id) { return;
  const html = fs.readFileSync(path.join(ROOT, FILES[id]), 'utf8');
  const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
  if (!m) throw new Error(id + ': no core block');
  vm.runInThisContext(m[1], { filename: FILES[id] });
}
function play(id, d, seed, kid) {
  const g = KG.games[id], sim = g.make(d, seed), rng = KG.rng(seed ^ 0x5bd1e995);
  const ctl = g.controller ? g.controller(kid, rng) : KG.kidController(kid, rng, g.kid);
  const r = KG.runRound(sim, ctl, g.maxT || 400);
  return { won: r.won, t: r.t, sim };
}
function curve(id, kid, n) {
  const out = [];
  for (let i = 0; i <= 10; i++) { const d = i / 10; let w = 0, t = 0;
    for (let k = 0; k < n; k++) { const r = play(id, d, 1000 + k * 7919 + i * 104729, kid); w += r.won; t += r.t; }
    out.push({ d, p: w / n, t: t / n }); }
  return out;
}
function cross(c) {
  if (c[0].p < KG.TARGET) return 0; if (c[c.length - 1].p >= KG.TARGET) return 1;
  for (let i = 1; i < c.length; i++) if (c[i].p < KG.TARGET) { const a = c[i - 1], b = c[i]; return a.d + (a.p - KG.TARGET) / (a.p - b.p) * (b.d - a.d); }
  return 1;
}
function adapt(id, kid, reps, rounds) {
  let w = 0, n = 0, inBand = 0, finals = [];
  for (let r = 0; r < reps; r++) {
    const dial = KG.newDial(); let mw = 0, mn = 0;
    for (let k = 0; k < rounds; k++) {
      const won = play(id, dial.d, 77 + r * 1013 + k * 31337, kid).won;
      KG.updateDial(dial, won);
      if (k >= 10) { w += won; n++; mw += won; mn++; }
    }
    const pr = mw / mn; if (pr >= 0.7 && pr <= 0.9) inBand++; finals.push(dial.d);
  }
  finals.sort((a, b) => a - b);
  return { rate: w / n, band: inBand / reps, dMed: finals[finals.length >> 1] };
}

const lines = [], csv = ['game,kid,d,p_win,mean_seconds'];
const t0 = Date.now();
for (const id of games) {
  load(id);
  lines.push('\n## ' + id);
  for (const kname of opt.kids.split(',')) {
    const kid = KG.KIDS[kname], c = curve(id, kid, +opt.n), ds = cross(c), a = adapt(id, kid, +opt.reps, +opt.rounds);
    c.forEach(x => csv.push([id, kname, x.d.toFixed(1), x.p.toFixed(3), x.t.toFixed(1)].join(',')));
    const ends = (c[0].p > KG.TARGET ? '' : ' EASY-END-TOO-HARD') + (c[10].p < KG.TARGET ? '' : ' HARD-END-TOO-EASY');
    lines.push(`${kid.name.padEnd(24)} P(win|d)= ${c.map(x => Math.round(x.p * 100).toString().padStart(3)).join(' ')}   d*=${ds.toFixed(2)}  adaptive=${(a.rate * 100).toFixed(1)}%  in70-90=${Math.round(a.band * 100)}%  dial~${a.dMed.toFixed(2)}  round~${Math.round(c[Math.min(10, Math.round(ds * 10))].t)}s${ends}`);
    console.log(id, lines[lines.length - 1]);
  }
}
const report = '# Kiddo\'s Games evaluation\n\nRun ' + new Date().toISOString() + ', ' + opt.n + ' rounds per point, ' + opt.reps + ' adaptive children x ' + opt.rounds + ' rounds.\n' +
  'Columns of P(win|d) are d = 0.0 ... 1.0. adaptive = win rate over rounds 11-' + opt.rounds + ' with the live dial.\n' + lines.join('\n') + '\n';
fs.mkdirSync(OUTDIR, { recursive: true }); fs.writeFileSync(path.join(OUTDIR, 'report-' + games.join('-') + '.md'), report);
fs.writeFileSync(path.join(OUTDIR, 'curves-' + games.join('-') + '.csv'), csv.join('\n') + '\n');
console.log('done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
