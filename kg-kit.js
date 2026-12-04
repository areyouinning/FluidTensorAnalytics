/* Kiddo's Games kit: the frame every game shares. Start card, heads-up line, touch controls,
   fixed-step loop, the difficulty dial in localStorage, sounds and confetti.
   A game calls KG.boot({...}) with a make(d, seed) that returns a sim and a draw() that paints it. */
(function () {
  var KG = window.KG;

  /* ---------- pictures, not words ---------- */
  var ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.5V20h12v-9.5" fill="currentColor" opacity=".9"/><rect x="10" y="14" width="4" height="6" rx="1" fill="#FFF8EC"/></svg>',
    speak: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="#F0442E"/><ellipse cx="8.5" cy="8.5" rx="2" ry="1.3" fill="#fff" opacity=".6"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z" fill="#FFC21A" stroke="#E08A00" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8.5" fill="#fff" stroke="#0E1B2B" stroke-width="2.4"/><path d="M12 8v5l3 2" fill="none" stroke="#0E1B2B" stroke-width="2.4" stroke-linecap="round"/><rect x="10" y="1.5" width="4" height="3" rx="1" fill="#0E1B2B"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 21V3" stroke="#0E1B2B" stroke-width="2.6" stroke-linecap="round"/><path d="M6 4h12l-3 4 3 4H6z" fill="#22B45E"/></svg>',
    trophy: '<svg viewBox="0 0 24 24"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#FFC21A"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4" fill="none" stroke="#E08A00" stroke-width="2"/><rect x="10.5" y="12" width="3" height="5" fill="#E08A00"/><rect x="7" y="17" width="10" height="4" rx="1.5" fill="#8B5CF6"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 5 4 15h16z" fill="#0E1B2B" stroke="#0E1B2B" stroke-width="2" stroke-linejoin="round"/></svg>',
    jump: '<svg viewBox="0 0 24 24"><path d="M12 3 5 11h4v8h6v-8h4z" fill="#0E1B2B" stroke="#0E1B2B" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };
  KG.ICON = ICON;
  function rot(svg, deg) { return svg.replace('<svg ', '<svg style="transform:rotate(' + deg + 'deg)" '); }

  /* ---------- sound: tiny synths, no files ---------- */
  var ac = null, muted = false;
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f0, f1, dur, type, vol, delay) {
    var a = audio(); if (!a || muted) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, hp) {
    var a = audio(); if (!a || muted) return;
    var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 800; s.buffer = b; g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  }
  var NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  KG.sfx = {
    pop: function () { tone(500, 1100, 0.09, 'sine', 0.22); },
    coin: function (k) { var f = NOTES[(k || 0) % NOTES.length]; tone(f, f, 0.08, 'square', 0.06); tone(f * 1.5, f * 1.5, 0.14, 'square', 0.06, 0.06); },
    jump: function () { tone(300, 720, 0.16, 'triangle', 0.18); },
    bump: function () { tone(220, 70, 0.25, 'sawtooth', 0.12); noise(0.12, 0.08, 300); },
    whoosh: function () { noise(0.25, 0.12, 1500); },
    splash: function () { noise(0.3, 0.2, 600); tone(900, 300, 0.12, 'sine', 0.1); },
    boost: function () { tone(200, 900, 0.35, 'sawtooth', 0.08); },
    tick: function () { tone(1400, 1400, 0.03, 'square', 0.04); },
    star: function () { [0, 2, 4, 5].forEach(function (k, i) { tone(NOTES[k] * 2, NOTES[k] * 2, 0.12, 'triangle', 0.12, i * 0.06); }); },
    win: function () { [0, 2, 4, 5, 4, 5].forEach(function (k, i) { tone(NOTES[k], NOTES[k], 0.18, 'square', 0.07, i * 0.11); tone(NOTES[k] / 2, NOTES[k] / 2, 0.18, 'triangle', 0.1, i * 0.11); }); },
    lose: function () { [3, 2, 1, 0].forEach(function (k, i) { tone(NOTES[k] * 0.75, NOTES[k] * 0.74, 0.22, 'triangle', 0.12, i * 0.16); }); },
    dice: function () { for (var i = 0; i < 6; i++) tone(900 + i * 60, 600, 0.03, 'square', 0.04, i * 0.05); }
  };
  KG.play = function (name, arg) { if (KG.sfx[name]) KG.sfx[name](arg); };

  /* say it out loud: Paul reads pictures, not sentences yet */
  /* River, the recorded ElevenLabs voice (/fta-voice.js plays /audio/river/), when the line is in
     the bank; FTAVoice itself falls back to the device voice for a line it cannot play whole. */
  if (!window.FTAVoice && document.head) { var vs = document.createElement('script'); vs.src = '/fta-voice.js'; document.head.appendChild(vs); }
  KG.say = function (text, queue) {
    if (muted) return;
    if (window.FTAVoice) { window.FTAVoice.say(text, { queue: !!queue }); return; }
    if (!window.speechSynthesis) return;
    try { if (!queue) speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.15; speechSynthesis.speak(u); } catch (e) {}
  };

  /* ---------- the dial, remembered per game ---------- */
  function loadDial(id) { try { var s = JSON.parse(localStorage.getItem('kg:' + id)); if (s && typeof s.d === 'number') return s; } catch (e) {} return KG.newDial(); }
  function saveDial(id, dial) { try { localStorage.setItem('kg:' + id, JSON.stringify(dial)); } catch (e) {} }
  KG.loadDial = loadDial;
  function lvlDots(d, cls, bumped) { var L = KG.level(d), o = ''; for (var i = 1; i <= 10; i++) o += '<i class="' + (i <= L ? 'on' : '') + (bumped && i === L ? ' new' : '') + '"></i>'; return '<div class="' + cls + '" aria-label="Level ' + L + ' of 10">' + o + '</div>'; }

  /* ---------- confetti ---------- */
  function confetti(stage) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'); c.className = 'kg-confetti'; stage.appendChild(c);
    var W = c.width = stage.clientWidth, H = c.height = stage.clientHeight, x = c.getContext('2d');
    var cols = ['#FFC21A', '#FF4F9A', '#2F7BFF', '#22B45E', '#8B5CF6', '#FF7A1A'], P = [];
    for (var i = 0; i < 160; i++) P.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, r: Math.random() * 6, s: 6 + Math.random() * 8, c: cols[i % 6], w: Math.random() * 10 });
    var t0 = performance.now();
    (function f(now) {
      var t = (now - t0) / 1000; x.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += 0.15;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(Math.cos(p.w + t * 8), 1); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (t < 3.5) requestAnimationFrame(f); else c.remove();
    })(t0);
  }
  KG.confetti = confetti;

  /* ---------- input: keyboard, touch pads, pointer ---------- */
  function makeInput(stage, mode) {
    var keys = {}, st = { dir: null, x: 0, y: 0, steer: 0, jump: false, tap: null, fire: false, press: null, pressN: 0 }, order = [];   /* press: the last direction pressed, kept after it is let go */
    var KEYMAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D' };
    function dirs() { var on = {}; Object.keys(keys).forEach(function (k) { if (keys[k] && KEYMAP[k]) on[KEYMAP[k]] = 1; }); return on; }
    function press(d, down) { var i = order.indexOf(d); if (i >= 0) order.splice(i, 1); if (down) { order.push(d); st.press = d; st.pressN++; } }
    addEventListener('keydown', function (e) {
      if (e.repeat) return;
      if (KEYMAP[e.code]) { keys[e.code] = true; press(KEYMAP[e.code], true); e.preventDefault(); }
      if (e.code === 'Space') { st.jump = true; st.fire = true; e.preventDefault(); }
    });
    addEventListener('keyup', function (e) {
      if (KEYMAP[e.code]) { keys[e.code] = false; var d = KEYMAP[e.code]; if (!dirs()[d]) press(d, false); }
      if (e.code === 'Space') st.jump = false;
    });
    var pad = null, touchDir = {};
    function padBtn(cls, icon, d) { var b = document.createElement('button'); b.className = cls; b.innerHTML = icon; b.setAttribute('aria-label', cls);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (d === 'J') st.jump = st.fire = true; else { touchDir[d] = 1; press(d, true); } });
      var up = function () { b.classList.remove('on'); if (d === 'J') st.jump = false; else { touchDir[d] = 0; press(d, false); } };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); return b; }
    if (mode === 'dpad') {
      pad = document.createElement('div'); pad.className = 'kg-pad kg-dpad';
      pad.append(padBtn('u', ICON.up, 'U'), padBtn('d', rot(ICON.up, 180), 'D'), padBtn('l', rot(ICON.up, -90), 'L'), padBtn('r', rot(ICON.up, 90), 'R'));
      stage.appendChild(pad);
    }
    if (mode === 'steer') {
      pad = document.createElement('div'); pad.className = 'kg-pad kg-steer';
      pad.append(padBtn('l', rot(ICON.up, -90), 'L'), padBtn('r', rot(ICON.up, 90), 'R'));
      stage.appendChild(pad);
    }
    var stick = { x: 0, y: 0 };
    if (mode === 'stick' || mode === 'joy') { /* joy: the stick alone, no jump button */
      pad = document.createElement('div'); pad.className = 'kg-pad kg-stick'; var nub = document.createElement('div'); nub.className = 'nub'; pad.appendChild(nub);
      var id = null, cx = 0, cy = 0;
      pad.addEventListener('pointerdown', function (e) { e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); var r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; mv(e); });
      var mv = function (e) { if (e.pointerId !== id) return; var dx = (e.clientX - cx) / 70, dy = (e.clientY - cy) / 70, m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } stick.x = dx; stick.y = dy; nub.style.transform = 'translate(' + dx * 52 + 'px,' + dy * 52 + 'px)'; };
      pad.addEventListener('pointermove', mv);
      var end = function (e) { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; nub.style.transform = ''; };
      pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
      if (mode === 'joy') stage.append(pad); else { var jp = document.createElement('div'); jp.className = 'kg-pad kg-jump'; jp.append(padBtn('jump', ICON.jump, 'J')); stage.append(pad, jp); }
    }
    function detectTouch() { document.body.classList.add('kg-touch'); }
    if (matchMedia('(pointer: coarse)').matches) detectTouch();
    addEventListener('touchstart', detectTouch, { once: true, passive: true });
    return {
      st: st,
      read: function () {
        var on = dirs(); Object.keys(touchDir).forEach(function (d) { if (touchDir[d]) on[d] = 1; });
        st.dir = order.length ? order[order.length - 1] : null;
        var kx = (on.R ? 1 : 0) - (on.L ? 1 : 0), ky = (on.D ? 1 : 0) - (on.U ? 1 : 0);
        st.x = kx || stick.x; st.y = ky || stick.y; st.steer = kx;
        var out = { dir: st.dir, x: st.x, y: st.y, steer: st.steer, jump: st.jump, tap: st.tap, fire: st.fire, press: st.press, pressN: st.pressN };
        st.tap = null; st.fire = false;
        return out;
      },
      clear: function () { keys = {}; order = []; touchDir = {}; st.jump = false; st.tap = null; stick.x = stick.y = 0; }
    };
  }

  /* ---------- boot ---------- */
  KG.boot = function (cfg) {
    var stage = document.createElement('div'); stage.className = 'kg-stage'; document.body.appendChild(stage);
    if (cfg.bg) document.documentElement.style.setProperty('--kg-bg', cfg.bg);
    var canvas = document.createElement('canvas'); canvas.className = 'kg-world'; stage.appendChild(canvas);
    var ctx = cfg.webgl ? canvas.getContext('webgl2', { antialias: true, alpha: false }) : canvas.getContext('2d');
    if (!ctx) { stage.innerHTML = '<div class="kg-over"><div class="kg-card"><h1>Oops</h1><p>This browser cannot draw this game.</p></div></div>'; return; }
    var hud = document.createElement('div'); hud.className = 'kg-hud'; stage.appendChild(hud);
    var over = document.createElement('div'); over.className = 'kg-over'; stage.appendChild(over);
    var input = makeInput(stage, cfg.controls);
    var dial = loadDial(cfg.id), sim = null, running = false, seed = (Math.random() * 1e9) | 0;
    var view = { w: 1, h: 1, dpr: 1, t: 0, canvas: canvas, stage: stage };
    /* cfg.overlay: a 2D canvas over a 3D world, for words, cards and sprites; taps pass through */
    var ink = null; if (cfg.overlay) { ink = document.createElement('canvas'); ink.className = 'kg-world'; ink.style.pointerEvents = 'none'; stage.insertBefore(ink, hud); view.ink = ink.getContext('2d'); }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, cfg.webgl ? 2 : 2.5), w = stage.clientWidth, h = stage.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); if (ink) { ink.width = canvas.width; ink.height = canvas.height; }
      view.w = w; view.h = h; view.dpr = dpr; if (cfg.resize) cfg.resize(ctx, view);
    }
    resize(); if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else addEventListener('resize', resize);

    canvas.addEventListener('pointerdown', function (e) {
      if (!running) return; audio();
      var r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      input.st.tap = cfg.toSim ? cfg.toSim(px, py, view, sim) : { x: px, y: py };
      if (cfg.pointer) cfg.pointer(input.st.tap, sim);
    });

    function hudHTML() {
      var items = sim && cfg.hud ? cfg.hud(sim) : [];
      var left = items.map(function (it) { return '<span class="kg-pill">' + (ICON[it.icon] || it.svg || '') + '<span>' + it.text + '</span></span>'; }).join('');
      var L = KG.level(dial.d), dots = ''; for (var i = 1; i <= 10; i++) dots += '<i class="' + (i <= L ? 'on' : '') + '"></i>';
      return '<div class="grp">' + left + '</div><div class="grp"><span class="kg-pill lvl" aria-label="Level ' + L + '">' + dots + '</span></div>';
    }
    var lastHud = '';
    function drawHud() { var h = hudHTML(); if (h !== lastHud) { hud.innerHTML = h; lastHud = h; } }

    function card(html) { over.innerHTML = '<div class="kg-card">' + html + '</div>'; over.hidden = false; var b = over.querySelector('[data-go]'); if (b) setTimeout(function () { b.focus(); }, 50); wire(); }
    function wire() {
      over.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { audio(); start(); }; });
      over.querySelectorAll('[data-say]').forEach(function (b) { b.onclick = function () { audio(); KG.say(cfg.say || cfg.how); }; });
    }
    var homeBtn = '<a class="kg-btn light round" href="/kiddos-games.html" aria-label="All games">' + ICON.home + '</a>';
    function startCard() {
      card((cfg.art || '') + '<h1>' + cfg.title + '</h1>' + lvlDots(dial.d, 'lvlrow') + '<p>' + cfg.how + '</p>' +
        '<div class="row">' + homeBtn + '<button class="kg-btn big" data-go>' + ICON.play + '</button><button class="kg-btn light round" data-say aria-label="Hear how to play">' + ICON.speak + '</button></div>');
    }
    function endCard(won, before) {
      var up = KG.level(dial.d) > KG.level(before);
      if (won) { KG.play('win'); confetti(stage); KG.say(up ? 'You did it! Level up!' : 'You did it!'); }
      else { KG.play('lose'); KG.say(cfg.tryAgain || 'So close! Try again!'); }
      card((won ? (cfg.winArt || '<svg class="art" viewBox="0 0 24 24">' + ICON.trophy.replace(/<\/?svg[^>]*>/g, '') + '</svg>') : (cfg.loseArt || '')) +
        '<h1>' + (won ? 'You did it!' : 'So close!') + '</h1>' + lvlDots(dial.d, 'lvlrow', up) + (cfg.endNote ? '<p>' + cfg.endNote(sim, won) + '</p>' : '') +
        '<div class="row">' + homeBtn + '<button class="kg-btn big ' + (won ? '' : 'green') + '" data-go aria-label="Play again">' + (won ? ICON.play : ICON.again) + '</button></div>');
    }

    function start() {
      seed = (seed * 1103515245 + 12345) >>> 0;
      sim = cfg.make(dial.d, seed); view.t = 0; input.clear(); running = true; over.hidden = true; lastHud = '';
      if (cfg.onStart) cfg.onStart(sim, ctx, view);
      if (cfg.startSay) KG.say(cfg.startSay);
    }
    function finish() {
      running = false; var before = dial.d;
      KG.updateDial(dial, sim.won); saveDial(cfg.id, dial);
      setTimeout(function () { endCard(sim.won, before); }, 700);
    }

    var acc = 0, last = performance.now(), paused = false;
    document.addEventListener('visibilitychange', function () { paused = document.hidden; last = performance.now(); });
    function frame(now) {
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (running && !paused) {
        acc += dt;
        while (acc >= KG.DT) {
          sim.step(KG.DT, input.read()); acc -= KG.DT;
          if (sim.events && sim.events.length) { sim.events.forEach(function (ev) { if (cfg.onEvent) cfg.onEvent(ev, sim); else KG.play(ev.s || ev, ev.k); }); sim.events.length = 0; }
          if (sim.done) { finish(); break; }
        }
        view.t += dt;
      } else if (!paused) view.t += dt * (cfg.idleSpin ? 1 : 0);
      if (sim || cfg.drawIdle) cfg.draw(ctx, sim, view, acc / KG.DT);
      if (sim) drawHud();
      requestAnimationFrame(frame);
    }
    /* an idle world behind the start card, so the first look is the game itself */
    sim = cfg.make(dial.d, seed); sim.idle = true;
    if (cfg.onStart) cfg.onStart(sim, ctx, view);
    startCard(); drawHud();
    requestAnimationFrame(frame);
    window.GAME = { cfg: cfg, get sim() { return sim; }, dial: dial, start: start, input: input };
  };
})();

/* Clay sprite sheets rendered in Blender (scripts/kiddo_art/build_art.py). KG.atlas('top') loads
   /kg-art/top.png + top.json once; KG.sprite draws one cell with its ground point at (x, y), sized
   so one Blender unit spans `unitPx` screen pixels. Until the sheet arrives, KG.sprite returns false
   and the game draws its own stand-in. */
(function () {
  var KG = window.KG, sheets = {};
  KG.atlas = function (name) {
    if (sheets[name]) return sheets[name];
    var A = sheets[name] = { ready: false, img: new Image(), meta: null };
    fetch('/kg-art/' + name + '.json').then(function (r) { return r.json(); }).then(function (m) {
      A.meta = m; A.img.onload = function () { A.ready = true; }; A.img.src = '/kg-art/' + name + '.png';
    }).catch(function () {});
    return A;
  };
  KG.sprite = function (c, A, key, x, y, unitPx, opt) {
    if (!A || !A.ready) return false;
    var r = A.meta.cells[key]; if (!r) return false;
    var k = unitPx / A.meta.unit; opt = opt || {};
    c.save(); c.translate(x, y); if (opt.rot) c.rotate(opt.rot); if (opt.flip) c.scale(-1, 1);
    if (opt.sx || opt.sy) c.scale(opt.sx || 1, opt.sy || 1);
    if (opt.alpha != null) c.globalAlpha = opt.alpha;
    c.drawImage(A.img, r[0], r[1], r[2], r[3], -r[4] * k, -r[5] * k, r[2] * k, r[3] * k);
    c.restore(); return true;
  };
})();