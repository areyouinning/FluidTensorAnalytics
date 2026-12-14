/* Kiddo's Games core: no DOM, so node can run it. Shared by all six games and the evaluator.

   The difficulty dial d runs 0 (very easy) to 1 (hard). After every round it moves by a weighted
   staircase (Kaernbach 1991): a win nudges d up by s*(1-T), a loss drops it by s*T. Those balance
   only where the win rate is T, so with T = 0.8 a child settles where he wins four rounds in five.
   That holds for any child, provided the easy end is easy enough for him and the hard end too hard;
   the evaluator checks both ends for each game. */
(function (G) {
  var KG = G.KG = G.KG || {};
  KG.TARGET = 0.8;

  KG.clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  KG.lerp = function (a, b, t) { return a + (b - a) * t; };
  /* mulberry32: same seed, same round, so a replay or a test sees the same world */
  KG.rng = function (seed) {
    var a = seed >>> 0;
    var r = function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = function (lo, hi) { return lo + (hi - lo) * r(); };
    r.int = function (n) { return Math.floor(r() * n); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    r.gauss = function () { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    return r;
  };

  /* the staircase. Steps start big so a new player finds his level in a handful of rounds, then settle. */
  KG.newDial = function () { return { d: 0.25, n: 0, wins: 0, last: [] }; };
  KG.stepSize = function (n) { return Math.max(0.1, 0.4 * Math.pow(0.85, n)); };
  KG.updateDial = function (dial, won) {
    var s = KG.stepSize(dial.n);
    dial.d = KG.clamp(dial.d + (won ? s * (1 - KG.TARGET) : -s * KG.TARGET), 0, 1);
    dial.n++; if (won) dial.wins++;
    dial.last.push(won ? 1 : 0); if (dial.last.length > 20) dial.last.shift();
    return dial;
  };
  KG.level = function (d) { return 1 + Math.round(d * 9); }; /* what the child sees: level 1 to 10 */

  /* fixed-step driver used by pages and the evaluator alike */
  KG.DT = 1 / 60;
  KG.runRound = function (sim, controller, maxSeconds) {
    var t = 0, lim = maxSeconds || 400;
    while (!sim.done && t < lim) { sim.step(KG.DT, controller(sim, t)); t += KG.DT; }
    return { won: !!sim.won, t: t };
  };

  /* ---- the child model, for the evaluator (pages never use it) ----
     A precocious five-year-old: reacts in about a third of a second, re-decides only that often,
     sometimes looks away for most of a second, aims and times with a visible wobble, and takes a
     wrong turn now and then. Two neighbours bracket him so the dial is shown to work for others too. */
  KG.KIDS = {
    precocious5: { name: 'precocious 5-year-old', react: 0.36, reactSd: 0.09, lapseRate: 0.07, lapse: [0.4, 1.1], aim: 0.05, timing: 0.11, mistake: 0.12, lead: 0.35, steerSd: 0.35 },
    young4:      { name: 'younger 4-year-old',    react: 0.55, reactSd: 0.14, lapseRate: 0.12, lapse: [0.5, 1.6], aim: 0.08, timing: 0.17, mistake: 0.22, lead: 0.15, steerSd: 0.5 },
    big8:        { name: '8-year-old',            react: 0.27, reactSd: 0.06, lapseRate: 0.03, lapse: [0.3, 0.7], aim: 0.03, timing: 0.07, mistake: 0.06, lead: 0.6,  steerSd: 0.22 }
  };
  /* wraps a decide(sim, kid, rng) function in reaction time and lapses; returns a controller */
  KG.kidController = function (kid, rng, decide) {
    var next = 0, held = {}, lapseEnd = -1;
    return function (sim, t) {
      if (t < lapseEnd) return held;
      if (t >= next) {
        if (rng() < kid.lapseRate * kid.react) { lapseEnd = t + rng.range(kid.lapse[0], kid.lapse[1]); held = Object.assign({}, held, { tap: null, jump: false, fire: false }); return held; }
        held = decide(sim, kid, rng, t) || {};
        next = t + Math.max(0.12, kid.react + kid.reactSd * rng.gauss());
      } else if (held.tap || held.fire) { held = Object.assign({}, held, { tap: null, fire: false }); } /* a tap is one frame */
      return held;
    };
  };

  KG.games = KG.games || {};
  if (typeof module !== 'undefined' && module.exports) module.exports = KG;
})(typeof window !== 'undefined' ? window : globalThis);
