/* One small drawing per card, viewBox 320 x 180. They use the kit's colors, so they follow light and dark. */
(function () {
  var B = 'var(--blue)', O = 'var(--orange)', P = 'var(--purple)', G = 'var(--green)', I = 'var(--ink)', S = 'var(--ink-soft)', L = 'var(--line)', W = 'var(--panel)';
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function rect(x, y, w, h, f, r, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : '') + (o != null ? ' opacity="' + o + '"' : '') + '/>'; }
  function dot(x, y, r, f, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (o != null ? ' opacity="' + o + '"' : '') + '/>'; }
  function line(d, c, w, o) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"' + (o != null ? ' opacity="' + o + '"' : '') + '/>'; }
  function text(x, y, s, size, f, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="600" fill="' + (f || I) + '" text-anchor="' + (a || 'middle') + '" font-family="var(--font)">' + s + '</text>'; }
  function board(n, cell, x0, y0) { var o = ''; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) o += rect(x0 + c * cell, y0 + r * cell, cell, cell, (r + c) % 2 ? L : W); return o; }
  function crown(x, y, s, f) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + f + '" d="M2 7.3 1.2 3.4 3 5.1 3.4 2.6 4.4 4.6 5 2.2 5.6 4.6 6.6 2.6 7 5.1 8.8 3.4 8 7.3ZM2 7.7h6v1.2H2Z"/>'; }
  /* an isometric cube of n cells a side, colored by fn(i, j) on its three faces */
  function iso(cx, cy, n, s, fn) {
    var o = '', dx = s * .866, dy = s * .5;
    function p(x, y, z) { return (cx + (x - y) * dx).toFixed(1) + ' ' + (cy + (x + y - n) * dy - (z - n / 2) * s).toFixed(1); }
    function q(a, b, c, d, f) { return '<path d="M' + a + 'L' + b + 'L' + c + 'L' + d + 'Z" fill="' + f + '" stroke="var(--sunk)"/>'; }
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      o += q(p(i, n, j), p(i + 1, n, j), p(i + 1, n, j + 1), p(i, n, j + 1), fn(i, j, 0));
      o += q(p(n, i, j), p(n, i + 1, j), p(n, i + 1, j + 1), p(n, i, j + 1), fn(i, j, 1));
      o += q(p(i, j, n), p(i + 1, j, n), p(i + 1, j + 1, n), p(i, j + 1, n), fn(i, j, 2));
    }
    return o;
  }

  window.FTA_THUMBS = {
    tensor: function () {
      var o = dot(36, 90, 9, B) + text(36, 150, '1', 15, S);
      for (var i = 0; i < 4; i++) o += rect(68, 54 + i * 18, 16, 16, O, 2);
      o += text(76, 150, '4', 15, S);
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) o += rect(106 + c * 18, 54 + r * 18, 16, 16, P, 2, .35 + (r + c) * .1);
      o += text(140, 150, '4×4', 15, S);
      return o + '<g>' + iso(250, 90, 4, 17, function (i, j, f) { return f === 0 ? G : f === 1 ? B : O; }) + '</g>' + text(250, 170, '4×4×4', 15, S);
    },
    cube: function () { var R = rng(21), h = [B, 'var(--sunk)', O]; return iso(160, 90, 6, 13.5, function (i, j, f) { return R() > .6 ? O : R() > .4 ? L : B; }); },
    spaghetti: function () {
      var R = rng(5), o = '';
      for (var k = 0; k < 16; k++) { var y = 90, v = 0, d = 'M20 90'; for (var x = 36; x <= 300; x += 16) { v = v * .8 + (R() - .5) * (x / 26); y = Math.max(8, Math.min(172, y + v)); d += 'L' + x + ' ' + y.toFixed(1); } o += line(d, k === 3 ? O : B, k === 3 ? 3 : 1.5, k === 3 ? 1 : .5); }
      return o + dot(20, 90, 5, I);
    },
    spaghetti: function () {
      var R = rng(5), o = '';
      for (var k = 0; k < 16; k++) { var y = 90, v = 0, d = 'M20 90'; for (var x = 36; x <= 300; x += 16) { v = v * .8 + (R() - .5) * (x / 26); y = Math.max(8, Math.min(172, y + v)); d += 'L' + x + ' ' + y.toFixed(1); } o += line(d, k === 3 ? O : B, k === 3 ? 3 : 1.5, k === 3 ? 1 : .5); }
      return o + dot(20, 90, 5, I);
    },
    vortex: function () { var o = ''; [[160, 90, 110, 34], [160, 90, 72, 22], [160, 90, 38, 12]].forEach(function (e, k) { o += '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '" fill="none" stroke="' + [B, P, O][k] + '" stroke-width="' + (3 + k) + '" transform="rotate(' + (k * 28 - 14) + ' 160 90)"/>'; }); return o + dot(160, 90, 5, I); },
    stir: function () { var o = ''; for (var k = 0; k < 3; k++) { var d = ''; for (var t = 0; t < 34; t += .3) { var r = 4 + t * 2.3, a = t * .62 + k * 2.09; d += (d ? 'L' : 'M') + (160 + r * Math.cos(a) * 1.5).toFixed(1) + ' ' + (90 + r * Math.sin(a)).toFixed(1); } o += line(d, [B, O, P][k], 2.4, .85); } return o; },
    barrier: function () { var R = rng(11), o = ''; for (var k = 0; k < 90; k++) { var x = R() * 300 + 10, y = R() * 160 + 10, left = x < 160; if (R() < .22 && y > 80) left = !left; o += dot(x.toFixed(1), y.toFixed(1), 4, left ? B : O, .85); } return o + line('M160 6V70', I, 4); },
    river: function () {
      var R = rng(3), o = '';
      (function go(x, y, a, w, n) { if (n === 0) return; var l = 18 + n * 6, x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; o += line('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1), B, w); go(x2, y2, a - .45 - R() * .25, w * .72, n - 1); go(x2, y2, a + .35 + R() * .3, w * .72, n - 1); })(160, 176, 0, 9, 6);
      return o;
    },
    stir: function () { var o = ''; for (var k = 0; k < 3; k++) { var d = ''; for (var t = 0; t < 34; t += .3) { var r = 4 + t * 2.3, a = t * .62 + k * 2.09; d += (d ? 'L' : 'M') + (160 + r * Math.cos(a) * 1.5).toFixed(1) + ' ' + (90 + r * Math.sin(a)).toFixed(1); } o += line(d, [B, O, P][k], 2.4, .85); } return o; },
    barrier: function () { var R = rng(11), o = ''; for (var k = 0; k < 90; k++) { var x = R() * 300 + 10, y = R() * 160 + 10, left = x < 160; if (R() < .22 && y > 80) left = !left; o += dot(x.toFixed(1), y.toFixed(1), 4, left ? B : O, .85); } return o + line('M160 6V70', I, 4); },
    river: function () {
      var R = rng(3), o = '';
      (function go(x, y, a, w, n) { if (n === 0) return; var l = 18 + n * 6, x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; o += line('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1), B, w); go(x2, y2, a - .45 - R() * .25, w * .72, n - 1); go(x2, y2, a + .35 + R() * .3, w * .72, n - 1); })(160, 176, 0, 9, 6);
      return o;
    },
    barrier: function () { var R = rng(11), o = ''; for (var k = 0; k < 90; k++) { var x = R() * 300 + 10, y = R() * 160 + 10, left = x < 160; if (R() < .22 && y > 80) left = !left; o += dot(x.toFixed(1), y.toFixed(1), 4, left ? B : O, .85); } return o + line('M160 6V70', I, 4); },
    river: function () {
      var R = rng(3), o = '';
      (function go(x, y, a, w, n) { if (n === 0) return; var l = 18 + n * 6, x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; o += line('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1), B, w); go(x2, y2, a - .45 - R() * .25, w * .72, n - 1); go(x2, y2, a + .35 + R() * .3, w * .72, n - 1); })(160, 176, 0, 9, 6);
      return o;
    },
    river: function () {
      var R = rng(3), o = '';
      (function go(x, y, a, w, n) { if (n === 0) return; var l = 18 + n * 6, x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; o += line('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1), B, w); go(x2, y2, a - .45 - R() * .25, w * .72, n - 1); go(x2, y2, a + .35 + R() * .3, w * .72, n - 1); })(160, 176, 0, 9, 6);
      return o;
    },
    rain: function () {
      var R = rng(17), o = '';
      for (var c = 0; c < 6; c++) for (var r = 0; r < 2; r++) o += '<path d="M' + (12 + c * 50) + ' ' + (108 + r * 34) + 'h46v30h-46Z" fill="' + (R() > .5 ? B : O) + '" opacity=".55"/>';
      for (var k = 0; k < 42; k++) { var x = R() * 300 + 10, y = R() * 86 + 6; o += line('M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'v12', R() > .5 ? B : O, 2.4); }
      return o;
    },
    sphere: function () { var R = rng(31), o = '<circle cx="160" cy="90" r="78" fill="none" stroke="' + L + '" stroke-width="2"/>'; for (var k = 0; k < 260; k++) { var r = R() * 76, a = R() * 6.283; o += dot((160 + r * Math.cos(a)).toFixed(1), (90 + r * Math.sin(a)).toFixed(1), 2, r < 30 ? O : B, .85); } return o; },
    bridges: function () { // Königsberg: a river in two branches round an island, and seven bridges
      var o = rect(0, 70, 320, 50, B, 0, .35) + '<path d="M222 82H320V108H222Q212 95 222 82Z" fill="var(--sunk)"/><ellipse cx="104" cy="95" rx="66" ry="15" fill="var(--sunk)"/>';
      [[70, 66, 70, 82], [138, 66, 138, 82], [70, 108, 70, 124], [138, 108, 138, 124], [170, 95, 220, 95], [270, 66, 270, 84], [270, 106, 270, 124]].forEach(function (p, k) { o += line('M' + p[0] + ' ' + p[1] + 'L' + p[2] + ' ' + p[3], k === 4 ? O : I, 7); });
      return o + text(160, 160, '5 · 3 · 3 · 3', 18, S);
    },
    bridges: function () { // Königsberg: a river in two branches round an island, and seven bridges
      var o = rect(0, 70, 320, 50, B, 0, .35) + '<path d="M222 82H320V108H222Q212 95 222 82Z" fill="var(--sunk)"/><ellipse cx="104" cy="95" rx="66" ry="15" fill="var(--sunk)"/>';
      [[70, 66, 70, 82], [138, 66, 138, 82], [70, 108, 70, 124], [138, 108, 138, 124], [170, 95, 220, 95], [270, 66, 270, 84], [270, 106, 270, 124]].forEach(function (p, k) { o += line('M' + p[0] + ' ' + p[1] + 'L' + p[2] + ' ' + p[3], k === 4 ? O : I, 7); });
      return o + text(160, 160, '5 · 3 · 3 · 3', 18, S);
    },
    exciton: function () { // seven pigments, an excitation spread over a few of them, and the exit
      var P = [[70, 60], [150, 40], [230, 100], [170, 140], [100, 160], [40, 120], [140, 90]], o = '';
      [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [3, 6], [5, 6], [0, 6]].forEach(function (e) { o += line('M' + P[e[0]][0] + ' ' + P[e[0]][1] + 'L' + P[e[1]][0] + ' ' + P[e[1]][1], L, 3); });
      o += line('M230 100H284', G, 4) + rect(284, 80, 26, 40, G, 6, .8);
      [18, 12, 8, 4, 3, 6, 10].forEach(function (r, k) { o += dot(P[k][0], P[k][1], 11, 'var(--sunk)') + dot(P[k][0], P[k][1], r * .9, O, .85); });
      return o;
    },
    ladder: function () { // rungs climbing a log scale: Earth, Moon, Sun, a star, a galaxy
      var o = line('M60 160V20', I, 3), xs = [90, 130, 170, 215, 265], ys = [150, 122, 94, 64, 34], fs = [B, S, 'var(--gold)', O, P], rs = [9, 6, 13, 5, 10], k;
      for (k = 0; k < 5; k++) { o += line('M54 ' + ys[k] + 'H66', I, 2) + line('M66 ' + ys[k] + 'L' + (xs[k] - rs[k] - 4) + ' ' + ys[k], L, 2) + dot(xs[k], ys[k], rs[k], fs[k]); }
      return o + text(250, 160, '×1000 a step', 15, S);
    },
    imglog: function () { // rings and spokes on the left; their logarithm, a straight grid of stripes, on the right
      var o = '', k;
      for (k = 5; k > 0; k--) o += dot(80, 90, k * 14, k % 2 ? B : 'var(--gold)');
      for (k = 0; k < 6; k++) { var t = k * Math.PI / 6; o += line('M' + (80 - 70 * Math.cos(t)).toFixed(1) + ' ' + (90 - 70 * Math.sin(t)).toFixed(1) + 'L' + (80 + 70 * Math.cos(t)).toFixed(1) + ' ' + (90 + 70 * Math.sin(t)).toFixed(1), W, 2); }
      o += line('M160 90h22m-8-7 8 7-8 7', S, 3);
      for (k = 0; k < 5; k++) o += rect(196 + k * 22, 20, 22, 140, k % 2 ? B : 'var(--gold)');
      for (k = 1; k < 6; k++) o += line('M196 ' + (20 + k * 23.3).toFixed(1) + 'H306', W, 2);
      return o;
    },
    hydrograph: function () { // rain bars falling from the top, and the river's rise and long fall below
      var o = '', k, d = 'M24 150';
      for (k = 0; k < 9; k++) { var h = [10, 22, 36, 30, 22, 16, 10, 6, 3][k]; o += rect(40 + k * 12, 20, 9, h, B, 2); }
      for (k = 0; k <= 60; k++) { var t = k / 60 * 3.2, q = Math.pow(t * Math.exp(1 - t), 3.7); d += 'L' + (24 + k * 4.6).toFixed(1) + ' ' + (150 - 8 - 90 * q).toFixed(1); }
      return o + line('M24 150H300', L, 2) + line(d, O, 4);
    },
    goldrect: function () {
      /* a golden rectangle cut into squares, with its spiral */
      var U = 120, x0 = (320 - 1.618 * U) / 2, y0 = 30, P = function (x, y) { return (x0 + x * U).toFixed(1) + ' ' + (y0 + y * U).toFixed(1); };
      var o = '<rect x="' + x0 + '" y="' + y0 + '" width="' + (1.618 * U) + '" height="' + U + '" fill="none" stroke="' + I + '" stroke-width="2"/>';
      o += line('M' + P(1, 0) + 'V' + (y0 + U) + 'M' + P(1, .618) + 'H' + (x0 + 1.618 * U) + 'M' + P(1.382, .618) + 'V' + (y0 + U), S, 1.5);
      return o + line('M' + P(0, 1) + 'A' + U + ' ' + U + ' 0 0 1 ' + P(1, 0) + 'A' + (.618 * U) + ' ' + (.618 * U) + ' 0 0 1 ' + P(1.618, .618) + 'A' + (.382 * U) + ' ' + (.382 * U) + ' 0 0 1 ' + P(1.236, 1), O, 4);
    },
    kaleido: function () {
      /* one stroke copied twelve ways around a point */
      var o = '', cx = 160, cy = 90;
      for (var k = 0; k < 6; k++) for (var m = 0; m < 2; m++) {
        var t = k * Math.PI / 3, s = m ? -1 : 1, p = [[12, 4], [40, 18], [62, 6]].map(function (q) { var x = q[0], y = s * q[1]; return (cx + x * Math.cos(t) - y * Math.sin(t)).toFixed(1) + ' ' + (cy + x * Math.sin(t) + y * Math.cos(t)).toFixed(1); });
        o += line('M' + p.join('L'), k % 2 ? B : G, 4);
      }
      return o + dot(cx, cy, 5, O);
    },
    knotmaze: function () {
      /* maze walls on a 5 × 3 grid, with a cord weaving through and a star */
      var o = '', s = 30, x0 = 85, y0 = 45, walls = 'M85 45H235V135H85ZM115 45V105M145 75V135M175 45V75H205M205 105V135M115 105H145';
      o += '<path d="M100 60L130 90L100 120M130 60L190 120L220 90L190 60L160 90L130 120" fill="none" stroke="' + B + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>';
      o += line(walls, I, 3.5);
      o += dot(100, 60, 7, O);
      return o + '<path d="M220 112l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="var(--gold, #d6a43a)"/>';
    },
    onecord: function () {
      /* two cords of different colours, and a star */
      var o = '<rect x="80" y="25" width="160" height="130" rx="10" fill="none" stroke="' + S + '" stroke-width="1.5" opacity=".5"/>';
      o += '<path d="M100 60 C130 20 190 20 220 60 C250 100 190 160 160 120 C130 80 70 100 100 60Z" fill="none" stroke="' + O + '" stroke-width="10"/>';
      o += '<path d="M100 120 C130 160 190 160 220 120" fill="none" stroke="' + B + '" stroke-width="10" stroke-linecap="round"/>';
      return o + '<path d="M262 40l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="var(--gold, #d6a43a)"/>';
    },
    knot: function () {
      /* a simple two-cord plait inside a frame */
      var o = '', d1 = 'M110 40 C150 40 170 60 160 90 C150 120 170 140 210 140', d2 = 'M110 140 C150 140 170 120 160 90 C150 60 170 40 210 40';
      o += '<rect x="90" y="25" width="140" height="130" rx="10" fill="none" stroke="' + S + '" stroke-width="1.5" opacity=".5"/>';
      o += '<path d="' + d1 + '" fill="none" stroke="' + B + '" stroke-width="12" stroke-linecap="round"/>';
      o += '<path d="M110 40 C70 40 70 140 110 140" fill="none" stroke="' + O + '" stroke-width="12"/><path d="M210 40 C250 40 250 140 210 140" fill="none" stroke="' + B + '" stroke-width="12"/>';
      o += '<path d="' + d2 + '" fill="none" stroke="var(--panel)" stroke-width="18"/><path d="' + d2 + '" fill="none" stroke="' + O + '" stroke-width="12" stroke-linecap="round"/>';
      return o;
    },
    girih: function () {
      /* an eight-pointed star in an octagon, with its neighbours' points */
      var o = '', cx = 160, cy = 90, pts = [];
      for (var k = 0; k < 16; k++) { var a = k * Math.PI / 8, r = k % 2 ? 34 : 70; pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); }
      o += '<polygon points="' + pts.join(' ') + '" fill="none" stroke="' + O + '" stroke-width="5" stroke-linejoin="round"/>';
      o += '<circle cx="' + cx + '" cy="' + cy + '" r="74" fill="none" stroke="' + S + '" stroke-width="1.2" opacity=".5"/>';
      [[60, 30], [260, 30], [60, 150], [260, 150]].forEach(function (p) { o += dot(p[0], p[1], 6, B); });
      return o;
    },
    sunflower: function () {
      /* 260 seeds at the golden angle */
      var o = '', g = Math.PI * (3 - Math.sqrt(5));
      for (var k = 1; k <= 260; k++) { var r = 5.2 * Math.sqrt(k), a = k * g; o += dot(160 + r * Math.cos(a), 90 + r * Math.sin(a), 3, k % 21 === 0 ? O : k % 34 === 0 ? B : G); }
      return o;
    },
    unitdist: function () {
      /* a shrunk grid: every pair at distance √5 joined, so each point has many unit partners */
      var o = '', s = 26, x0 = 95, y0 = 22, k = 6;
      [[1, 2], [2, 1], [2, -1], [1, -2]].forEach(function (v, j) {
        for (var a = 0; a < k; a++) for (var b = 0; b < k; b++) {
          var a2 = a + v[0], b2 = b + v[1]; if (a2 < 0 || a2 >= k || b2 < 0 || b2 >= k) continue;
          o += line('M' + (x0 + a * s) + ' ' + (y0 + b * s) + 'L' + (x0 + a2 * s) + ' ' + (y0 + b2 * s), j % 2 ? B : P, 1.4, .55);
        }
      });
      o += line('M' + (x0 + 2 * s) + ' ' + (y0 + 2 * s) + 'L' + (x0 + 3 * s) + ' ' + (y0 + 4 * s), O, 4);
      for (var a = 0; a < k; a++) for (var b = 0; b < k; b++) o += dot(x0 + a * s, y0 + b * s, 3.5, I);
      return o;
    },
    omega: function () {
      /* the record for omega stepping down from 3 toward 2.25, with the claimed floor dashed */
      var Y = function (v) { return 160 - (v - 2) * 140; }, o = '';
      o += line('M30 ' + Y(2) + 'H300', S, 1.5, .6);
      o += '<path d="M30 ' + Y(2.25) + 'H300" fill="none" stroke="' + P + '" stroke-width="2" stroke-dasharray="7 5"/>';
      o += line('M30 ' + Y(3) + 'H62V' + Y(2.807) + 'H118V' + Y(2.522) + 'H150V' + Y(2.376) + 'H272V' + Y(2.258) + 'H284V' + Y(2.25) + 'H300', B, 4);
      [[62, 2.807], [118, 2.522], [150, 2.376], [272, 2.258]].forEach(function (p) { o += dot(p[0], Y(p[1]), 4.5, B); });
      return o + dot(284, Y(2.25), 6.5, O);
    },
    critline: function () {
      /* the critical strip with its line at real part one half, zeros on it, and a proof tree branching beside */
      var o = '<rect x="100" y="8" width="120" height="164" fill="' + B + '" opacity=".12"/>' + line('M160 8V172', P, 3);
      [24, 52, 70, 96, 112, 134, 150].forEach(function (y) { o += dot(160, y, 5, O); });
      o += line('M40 30L70 60M40 30L20 60M70 60L60 90M70 60L84 90M20 60L14 90', I, 1.6, .6);
      return o + dot(40, 30, 5, I);
    },
    tours: function () {
      /* a transform as note blocks (time across, pitch up), section lines, and the playhead mid-tour */
      var o = '', r = rng(7), cols = [B, P, O, G];
      for (var x = 20; x < 300; x += 14) {
        for (var k = 0; k < 3; k++) {
          if (r() < .55) continue;
          var y = 150 - Math.floor(r() * 8) * 14 - k * 4;
          o += rect(x, y, 10 + Math.floor(r() * 2) * 14, 8, cols[(x / 14 + k) % 4 | 0], 3, .85);
        }
      }
      [20, 104, 188, 244].forEach(function (x) { o += line('M' + x + ' 30V160', S, 1.5, .5); });
      o += line('M148 22V168', 'var(--gold)', 4);
      o += dot(148, 22, 6, 'var(--gold)');
      return o;
    },
    riverlog: function () {
      /* a branching network on the left, the same lengths laid out as even steps on the right */
      var o = '', seed = 11;
      function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
      function branch(x, y, a, len, d) {
        if (d === 0) return;
        var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        o += line('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1), B, d * 1.1, .95);
        branch(x2, y2, a - 0.42 - rnd() * 0.22, len * 0.72, d - 1);
        branch(x2, y2, a + 0.42 + rnd() * 0.22, len * 0.72, d - 1);
      }
      branch(78, 166, -Math.PI / 2, 42, 5);
      for (var k = 0; k < 5; k++) {                          // the even steps it becomes
        var yy = 150 - k * 26;
        o += line('M196 ' + yy + 'H' + (214 + k * 20), k < 2 ? O : P, 5, .95);
        o += dot(196, yy, 3.5, S);
      }
      o += text(246, 172, 'log', 16, S);
      return o;
    },
    circles: function () {
      /* the unit circle with its point, and the two legs the angle cuts it into */
      var cx = 160, cy = 96, r = 62, a = -0.95;
      var px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
      var o = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + L + '" stroke-width="2.5"/>';
      o += line('M' + (cx - 84) + ' ' + cy + 'H' + (cx + 84), S, 1.5, .7);
      o += line('M' + cx + ' ' + (cy - 84) + 'V' + (cy + 84), S, 1.5, .7);
      o += rect(cx, py, px - cx, cy - py, B, 0, .16);
      o += line('M' + cx + ' ' + cy + 'L' + px.toFixed(1) + ' ' + py.toFixed(1), I, 2.5);
      o += line('M' + cx + ' ' + cy + 'H' + px.toFixed(1), O, 3.5);
      o += line('M' + px.toFixed(1) + ' ' + cy + 'V' + py.toFixed(1), G, 3.5);
      o += dot(px, py, 7, P);
      o += text(cx + 20, cy - 8, 'θ', 15, I, 'middle');
      return o;
    },
    windtwin: function () {
      /* a ridge in section, with streamlines lifting over it and speeding up at the crest */
      var o = '', i, x, y, k;
      var ter = function (t) { return 150 - 74 * Math.exp(-Math.pow((t - 0.5) * 5.2, 2)); };
      for (k = 0; k < 6; k++) {
        var h0 = 134 - k * 21, d = '';
        for (i = 0; i <= 40; i++) {
          x = i / 40;
          var lift = Math.exp(-Math.pow((x - 0.5) * 5.2, 2)) * (74 - k * 9);
          y = h0 - lift * 0.82;
          d += (i ? 'L' : 'M') + (10 + x * 300).toFixed(1) + ' ' + y.toFixed(1);
        }
        o += line(d, k < 2 ? O : B, k < 2 ? 2.6 : 2, 0.9);
      }
      var hd = 'M10 150';
      for (i = 0; i <= 40; i++) hd += 'L' + (10 + i / 40 * 300).toFixed(1) + ' ' + ter(i / 40).toFixed(1);
      o += '<path d="' + hd + 'L310 150Z" fill="' + I + '" opacity="0.9"/>';
      return o;
    },
    tiling: function () {
      var q = [1, 3, 5, 0, 2, 4], t = [[0, 0, 2, 3], [0, 1, 4, 5], [0, 2, 0, 0], [1, 3, 1, 2], [2, 4, 3, 4], [3, 5, 5, 5], [4, 5, 0, 1], [5, 5, 2, 3]], c = [B, O, P, G], s = 26, x = 82, y = 12, o = rect(x, y, s * 6, s * 6, W);
      t.forEach(function (a, k) { o += rect(x + a[2] * s + 1.5, y + a[0] * s + 1.5, (a[3] - a[2] + 1) * s - 3, (a[1] - a[0] + 1) * s - 3, c[k % 4], 3, .85); });
      q.forEach(function (col, r) { o += crown(x + col * s + 2, y + r * s + 2, 2.2, I); });
      return o;
    },
    queens: function () { var q = [0, 4, 7, 5, 2, 6, 1, 3], s = 20, x = 80, y = 10, o = board(8, s, x, y); q.forEach(function (c, r) { o += crown(x + c * s + 2, y + r * s + 2, 1.6, O); }); return o; },
    halves: function () {
      /* two kinds of vehicle arriving; one cell got both halves, one was half ruined */
      var o = line('M66 46 L124 78', S, 2, .4) + line('M254 46 L196 78', S, 2, .4);
      [[30, 30], [56, 20], [44, 52]].forEach(function (p) { o += dot(p[0], p[1], 7, B); });
      [[290, 30], [264, 20], [276, 52]].forEach(function (p) { o += dot(p[0], p[1], 7, O); });
      o += rect(118, 72, 84, 66, W, 12) + rect(127, 81, 29, 48, G, 6) + rect(164, 81, 29, 48, G, 6);
      o += rect(30, 100, 56, 46, W, 10) + rect(36, 106, 20, 34, G, 4) + rect(60, 106, 20, 34, O, 4);
      o += rect(234, 100, 56, 46, W, 10) + rect(240, 106, 20, 34, O, 4) + rect(264, 106, 20, 34, L, 4);
      return o;
    },
    coins: function () { var R = rng(7), o = ''; for (var r = 0; r < 6; r++) for (var c = 0; c < 6; c++) o += dot(100 + c * 24, 30 + r * 24, 9, R() > .5 ? B : L); return o + '<circle cx="172" cy="78" r="13" fill="none" stroke="' + O + '" stroke-width="4"/>'; },
    numbers: function () {
      var n = [2, 15, 3, 16, 9, 7, 25, 8, 21, 36, 11, 49], hot = { 2: 1, 3: 1, 7: 1, 11: 1 }, o = '';
      n.forEach(function (v, k) { var x = 40 + (k % 4) * 62, y = 18 + Math.floor(k / 4) * 50; o += rect(x, y, 54, 42, hot[v] ? B : W, 8) + text(x + 27, y + 28, v, 19, hot[v] ? 'var(--on-accent)' : I); });
      return o;
    },
    scramble: function () {
      var a = ['3', '+', '4', '=', '7'], b = ['2', '×', '4', '=', '8'], o = '', s = 34;
      a.forEach(function (v, k) { o += rect(75 + k * s, 73, s - 4, s - 4, W, 6) + text(90 + k * s, 95, v, 18); });
      b.forEach(function (v, k) { if (k !== 2) o += rect(143, 5 + k * s, s - 4, s - 4, W, 6) + text(158, 27 + k * s, v, 18); });
      return o + rect(143, 73, s - 4, s - 4, P, 6) + text(158, 95, '4', 18, 'var(--on-accent)');
    },
    scramble3d: function () { return '<g transform="translate(60 26) skewY(-14) scale(.85)">' + this.scramble() + '</g><g opacity=".45" transform="translate(96 62) skewY(-14) scale(.85)">' + this.scramble() + '</g>'; },
    units: function () { // Re = ρUL/μ, and the four base dimensions canceling
      return text(160, 74, 'Re = ρUL/μ', 34, I) + text(160, 120, 'M·L⁻³ · L·T⁻¹ · L', 17, S) + text(160, 146, 'M·L⁻¹·T⁻¹', 17, S) + line('M84 128H236', S, 2) + text(270, 138, '= 1', 22, B);
    },
    shedding: function () { // a post and its Kármán street: whirlpools alternating above and below the center line
      var o = dot(58, 90, 16, I), k;
      for (k = 0; k < 6; k++) { var x = 100 + k * 38, up = k % 2 === 0, y = up ? 72 : 108, r = 12 - k;
        o += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + (up ? B : O) + '" stroke-width="5" opacity="' + (1 - k * .12).toFixed(2) + '"/>' + dot(x, y, 3, up ? B : O); }
      return o + line('M20 30H300M20 150H300', L, 2);
    },
    chladni: function () { // sand on a plate in mode (0, 4, minus): the two diagonals and a diamond, drawn as grains
      var R = rng(7), o = rect(90, 20, 140, 140, 'var(--panel)', 8), L = [[0, 0, 1, 1], [1, 0, 0, 1], [.5, 0, 1, .5], [1, .5, .5, 1], [.5, 1, 0, .5], [0, .5, .5, 0]];
      L.forEach(function (l) { for (var k = 0; k < 46; k++) { var t = R(), x = 90 + 140 * (l[0] + (l[2] - l[0]) * t) + (R() - .5) * 4, y = 20 + 140 * (l[1] + (l[3] - l[1]) * t) + (R() - .5) * 4; o += dot(x.toFixed(1), y.toFixed(1), 1.6, I); } });
      return o;
    },
    dice: function () { // four dice round a loop, each arrow a 2/3 win
      var P = [[160, 34], [240, 90], [160, 146], [80, 90]], F = ['var(--blue)', 'var(--orange)', 'var(--purple)', 'var(--green)'], N = ['4', '3', '6', '5'], o = '';
      P.forEach(function (p, k) { var q = P[(k + 1) % 4], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
        o += line('M' + (p[0] + ux * 34).toFixed(1) + ' ' + (p[1] + uy * 34).toFixed(1) + 'L' + (q[0] - ux * 38).toFixed(1) + ' ' + (q[1] - uy * 38).toFixed(1), I, 3, .7);
        o += '<path d="M' + (q[0] - ux * 30).toFixed(1) + ' ' + (q[1] - uy * 30).toFixed(1) + 'l' + (-ux * 11 - uy * 6).toFixed(1) + ' ' + (-uy * 11 + ux * 6).toFixed(1) + 'l' + (uy * 12).toFixed(1) + ' ' + (-ux * 12).toFixed(1) + 'Z" fill="' + I + '" opacity=".7"/>'; });
      P.forEach(function (p, k) { o += rect(p[0] - 24, p[1] - 24, 48, 48, F[k], 10) + text(p[0], p[1] + 9, N[k], 26, 'var(--on-accent)'); });
      return o;
    },
    stalk: function () {
      var o = '<path d="M268 150v-40" stroke="' + G + '" stroke-width="7" stroke-linecap="round"/><circle cx="268" cy="96" r="20" fill="' + G + '"/>';
      [[30, 40, 60, 150], [66, 62, 102, 134], [102, 78, 140, 122], [140, 86, 182, 114]].forEach(function (p, k) { var o2 = .3 + k * .2; o += line('M' + p[0] + ' ' + p[1] + 'L268 96', G, 1.4, o2) + dot(p[0], p[1], 6, B, o2 + .1); var t = .35 + k * .12, x = 268 + (p[0] - 268) * (1 - t * .55), y = 96 + (p[1] - 96) * (1 - t * .55); o += dot(x.toFixed(1), y.toFixed(1), 5, I, o2 + .1); });
      return o;
    },
    wayWater: function () { var o = ''; for (var k = 0; k < 5; k++) o += line('M20 ' + (50 + k * 20) + 'q35 -22 70 0t70 0t70 0t70 0', B, 3, 1 - k * .15); return o; },
    waySeven: function () { return text(160, 106, 'e<tspan dy="-16" font-size="24">iπ</tspan><tspan dy="16"> + 1 = 0</tspan>', 44, I); },
    wayGodel: function () { return text(160, 120, 'G', 96, P) + line('M212 52c40 0 40 70 0 70M212 122l10 -8M212 122l10 9', O, 4); },
    wayUnlost: function () { return dot(160, 90, 38, I) + '<ellipse cx="160" cy="90" rx="84" ry="18" fill="none" stroke="' + O + '" stroke-width="5" transform="rotate(-14 160 90)"/>' + dot(160, 90, 34, 'var(--sunk)', .15); },
    wayClaude: function () { var R = rng(9), o = ''; for (var r = 0; r < 5; r++) { var x = 30; while (x < 280) { var w = 16 + R() * 44; o += rect(x.toFixed(0), 24 + r * 28, Math.min(w, 290 - x).toFixed(0), 18, r === 2 && x > 150 ? O : B, 5, .3 + R() * .6); x += w + 6; } } return o; },
    radar: function () { var o = ''; [30, 56, 82].forEach(function (r) { o += '<circle cx="160" cy="90" r="' + r + '" fill="none" stroke="' + L + '" stroke-width="2"/>'; }); return o + '<path d="M160 90 222 36A82 82 0 0 1 240 110Z" fill="' + G + '" opacity=".6"/><path d="M196 62l18 8 4 18-14 6-14-12Z" fill="' + O + '"/>' + dot(160, 90, 4, I); },
    snow: function () { var o = ''; for (var k = 0; k < 3; k++) o += line('M90 40 90 140', B, 5).replace('<path', '<path transform="rotate(' + k * 60 + ' 90 90)"'); [46, 74, 58, 96, 38].forEach(function (h, k) { o += rect(166 + k * 26, 140 - h, 20, h, k === 3 ? O : B, 3); }); return o; },
    peaks: function () { return '<path d="M0 150 58 92l28 26 50-62 42 46 34-30 44 42 64 28V180H0Z" fill="' + B + '" opacity=".75"/><path d="m136 56-18 22 12-4 8 8 10-7 8 4Z" fill="' + W + '"/>' + line('M136 54V24', O, 3) + dot(136, 22, 6, O); },
    pareto: function () { var R = rng(13), o = line('M36 20V152H300', S, 2); for (var k = 0; k < 40; k++) { var x = 44 + R() * 240, f = 18 + 12000 / (x + 60), y = f + R() * 70; o += dot(x.toFixed(0), Math.min(146, y).toFixed(0), 3, L); } for (var x2 = 44; x2 < 290; x2 += 24) o += dot(x2, (18 + 12000 / (x2 + 60)).toFixed(0), 5, O); return o; },
    jugs: function () { // a small jug and a big jug, part full, with the target between them
      var o = rect(86, 96, 48, 54, B, 0, .55) + line('M86 60V150H134V60', I, 4);
      o += rect(186, 70, 60, 80, O, 0, .55) + line('M186 34V150H246V34', I, 4);
      o += text(110, 172, '3', 18, S) + text(216, 172, '5', 18, S) + text(160, 36, '4 ?', 24, G);
      return o;
    },
    lockers: function () { // a row of lockers; the square-numbered ones stand open
      var o = '', sq = { 1: 1, 4: 1, 9: 1 };
      for (var n = 1; n <= 10; n++) { var x = 14 + (n - 1) * 30; o += rect(x, 50, 24, 80, sq[n] ? B : L, 4) + text(x + 12, 152, n, 13, sq[n] ? B : S); }
      return o;
    },
    bottles: function () { // a row of bottles, one of them red, over a line of binary
      var o = '';
      for (var n = 0; n < 8; n++) { var x = 36 + n * 33, c = n === 5 ? 'var(--red)' : S; o += rect(x, 70, 20, 56, c, 5, n === 5 ? 1 : .5) + rect(x + 6, 48, 8, 24, c, 2, n === 5 ? 1 : .5); }
      o += text(160, 160, '0 1 0 1', 20, B);
      return o;
    },
    campsite: function () { // a river with tents along it, and the 37% mark
      var o = line('M10 120 C80 100 120 140 190 120 S270 100 310 120', B, 8, .6);
      [40, 90, 150, 215, 270].forEach(function (x, i) { var y = 96 - (i % 2) * 6, c = i === 3 ? G : S; o += '<path d="M' + (x - 14) + ' ' + y + 'L' + x + ' ' + (y - 24) + 'L' + (x + 14) + ' ' + y + 'Z" fill="' + c + '"' + (i < 2 ? ' opacity=".5"' : '') + '/>'; });
      o += line('M120 40V150', I, 2, .7) + text(120, 30, '37%', 16, I);
      return o;
    },
    zebra: function () { // a logic grid with one dot per row and column, and zebra stripes beside it
      var o = '', at = [1, 0, 3, 2];
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) o += rect(60 + c * 30, 34 + r * 30, 27, 27, L, 4) + (at[r] === c ? dot(73.5 + c * 30, 47.5 + r * 30, 8, B) : '');
      for (var k = 0; k < 5; k++) o += line('M' + (206 + k * 14) + ' 40 l10 100', I, 6, k % 2 ? .25 : .9);
      return o;
    },
    monty: function () { // three doors, the middle one open on a goat-less mystery
      var o = '';
      [60, 130, 200].forEach(function (x, i) { o += rect(x, 40, 56, 100, i === 1 ? L : W, 6) + '<rect x="' + x + '" y="40" width="56" height="100" rx="6" fill="none" stroke="' + (i === 0 ? O : I) + '" stroke-width="' + (i === 0 ? 5 : 2.5) + '"/>' + (i === 1 ? '' : text(x + 28, 100, i + 1, 26, I) + dot(x + 46, 94, 3, I)); });
      o += text(158, 104, '?', 34, S);
      return o;
    },
    winewater: function () { // two glasses, each with a thin band of the other
      var o = rect(74, 62, 62, 14, B, 0, .7) + rect(74, 76, 62, 74, P, 0, .7) + line('M74 40V150H136V40', I, 4);
      o += rect(184, 62, 62, 14, P, 0, .7) + rect(184, 76, 62, 74, B, 0, .7) + line('M184 40V150H246V40', I, 4);
      o += text(160, 100, '=', 30, G);
      return o;
    },
    hanoi: function () { // three pegs, a stack mid-move
      var o = rect(30, 146, 260, 6, L, 3);
      [80, 160, 240].forEach(function (x) { o += rect(x - 3, 50, 6, 96, S, 3); });
      o += rect(40, 128, 80, 16, P, 8) + rect(50, 110, 60, 16, G, 8) + rect(215, 128, 50, 16, O, 8) + rect(140, 128, 40, 16, B, 8);
      return o;
    },
    rivercross: function () { // two banks, a boat mid-river, three passengers waiting
      var o = rect(0, 0, 80, 180, G, 0, .25) + rect(240, 0, 80, 180, G, 0, .25) + rect(80, 0, 160, 180, B, 0, .2);
      o += '<path d="M130 100h60l-10 18h-40z" fill="' + O + '"/>' + dot(160, 88, 8, I);
      o += dot(40, 56, 11, P) + dot(40, 92, 11, O) + dot(40, 128, 11, G);
      return o;
    },
    nim: function () { // three piles of stones
      var o = '', piles = [3, 4, 5], col = [B, O, G];
      piles.forEach(function (n, i) { for (var k = 0; k < n; k++) o += rect(60 + i * 76, 130 - k * 20, 52, 15, col[i], 7); });
      o += rect(50, 150, 224, 4, L, 2);
      return o;
    },
    coins12: function () { // a tilted balance with coins on each pan
      var o = line('M160 44V140M120 144H200', S, 5) + line('M70 60L250 84', I, 5);
      o += line('M40 118H100', B, 6) + line('M220 142H280', O, 6) + line('M70 60L40 118M70 60L100 118M250 84L220 142M250 84L280 142', S, 1.5);
      o += dot(56, 108, 9, 'var(--gold)') + dot(84, 108, 9, 'var(--gold)') + dot(236, 132, 9, 'var(--gold)') + dot(264, 132, 9, 'var(--gold)');
      return o;
    },
    guards: function () { // two doors, a yes and a no
      var o = rect(70, 40, 60, 104, W, 6) + rect(190, 40, 60, 104, W, 6);
      o += '<rect x="70" y="40" width="60" height="104" rx="6" fill="none" stroke="' + I + '" stroke-width="2.5"/><rect x="190" y="40" width="60" height="104" rx="6" fill="none" stroke="' + I + '" stroke-width="2.5"/>';
      o += text(100, 100, 'yes', 20, G) + text(220, 100, 'no', 20, O) + text(160, 30, '?', 24, S);
      return o;
    },
    prisoners: function () { // boxes in a loop, arrows from one to the next
      var o = '', pts = [[90, 50], [160, 34], [230, 50], [250, 110], [160, 140], [70, 110]];
      pts.forEach(function (p, i) { var q = pts[(i + 1) % pts.length]; o += line('M' + p[0] + ' ' + p[1] + 'L' + q[0] + ' ' + q[1], S, 2, .7); });
      pts.forEach(function (p, i) { o += rect(p[0] - 16, p[1] - 14, 32, 28, i === 0 ? O : B, 5); });
      return o;
    },
    simpson: function () { // two rising lines, the lower one's dot sitting higher
      var o = line('M40 120L280 50', B, 4) + line('M40 140L280 76', O, 4);
      o += dot(100, 102.5, 10, B) + dot(230, 89.3, 10, O);
      return o;
    },
    buffon: function () { // needles on a lined floor
      var o = '', R = rng(4);
      for (var y = 30; y <= 150; y += 40) o += line('M20 ' + y + 'H300', L, 2);
      for (var k = 0; k < 16; k++) { var x = 40 + R() * 240, yy = 30 + R() * 120, a = R() * Math.PI, dx = Math.cos(a) * 20, dy = Math.sin(a) * 20, cross = Math.floor((yy - dy - 30) / 40) !== Math.floor((yy + dy - 30) / 40); o += line('M' + (x - dx).toFixed(0) + ' ' + (yy - dy).toFixed(0) + 'L' + (x + dx).toFixed(0) + ' ' + (yy + dy).toFixed(0), cross ? O : S, 3); }
      return o;
    },
    torch: function () { // a bridge, a torch, four walkers
      var o = rect(70, 104, 180, 10, S, 3) + rect(20, 112, 50, 50, G, 4, .3) + rect(250, 112, 50, 50, G, 4, .3);
      [1, 2, 5, 10].forEach(function (n, i) { o += dot(30 + (i % 2) * 22, 70 + Math.floor(i / 2) * 22, 10, i < 2 ? B : O) + text(30 + (i % 2) * 22, 74 + Math.floor(i / 2) * 22, n, 10, W); });
      o += line('M180 70v28', I, 4) + '<path d="M180 52c8 8 6 16 0 18c-6-2-8-10 0-18z" fill="var(--gold)"/>' + text(160, 40, '17', 20, I);
      return o;
    },
    josephus: function () { // a ring of people, every second one faded, one left in green
      var o = '';
      for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, x = 160 + Math.cos(a) * 62, y = 90 + Math.sin(a) * 62; o += dot(x, y, 11, k === 4 ? G : k % 2 ? S : B, k % 2 ? .35 : 1); }
      return o + text(160, 96, '5', 22, G);
    },
    potato: function () { // a full grid of water, half of it gone
      var o = '';
      for (var r = 0; r < 6; r++) for (var c = 0; c < 10; c++) { var k = r * 10 + c; o += rect(60 + c * 20, 30 + r * 20, 17, 17, k === 0 ? O : B, 3, k < 30 ? 1 : .18); }
      return o + text(160, 168, '100 kg → 50 kg', 16, S);
    },
    blueeyes: function () { // a ring of faces, four with blue eyes, and a speech bubble
      var o = '', n = 10;
      for (var k = 0; k < n; k++) { var a = -Math.PI / 2 + k * 2 * Math.PI / n, x = 160 + Math.cos(a) * 92, y = 92 + Math.sin(a) * 66, c = k < 4 ? B : '#8a5a33';
        o += dot(x, y, 15, L) + dot(x - 5, y - 2, 3.5, c) + dot(x + 5, y - 2, 3.5, c); }
      return o + text(160, 98, '“At least one…”', 15, S);
    },
    braess: function () { // a diamond road network with a green shortcut, and the slower trip
      var St = [50, 76], A = [160, 20], Bn = [160, 132], E = [270, 76];
      var o = line('M' + St + 'L' + A + 'L' + E, S, 6) + line('M' + St + 'L' + Bn + 'L' + E, S, 6) + line('M' + A + 'L' + Bn, G, 7);
      [St, A, Bn, E].forEach(function (p) { o += dot(p[0], p[1], 11, I); });
      return o + text(160, 168, '65 → 80 min', 17, O);
    },
    coastline: function () { // a jagged coast with sea below, and a coarse divider walk across it
      var R = 7, rnd = function () { R = (R * 16807) % 2147483647; return R / 2147483647; }, p = [[20, 80], [300, 80]];
      for (var l = 0; l < 4; l++) { var q = [p[0]]; for (var i = 0; i + 1 < p.length; i++) { var a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], sg = rnd() < .5 ? 1 : -1, r = 1 / 3, c = .5, sn = .866 * sg, p1 = [a[0] + r * dx, a[1] + r * dy];
        q.push(p1, [p1[0] + r * (c * dx - sn * dy), p1[1] + r * (sn * dx + c * dy)], [b[0] - r * dx, b[1] - r * dy], b); } p = q; }
      var d = 'M' + p.map(function (t) { return t[0].toFixed(1) + ' ' + t[1].toFixed(1); }).join('L');
      return '<path d="' + d + 'L300 170L20 170Z" fill="' + B + '" opacity=".22"/>' + line(d, I, 2) + line('M20 80L75 112L140 62L205 104L262 70L300 80', O, 4);
    },
    zeno: function () { // shrinking stages on a track
      var o = line('M20 120H300', S, 3), x = 30, w = 160;
      [B, O, G, P, B].forEach(function (c, i) { o += rect(x, 96 - i * 4, w, 12, c, 3, .85); x += w; w /= 2.6; });
      return o + dot(30, 140, 8, I) + dot(286, 140, 6, G) + text(160, 52, '10 + 1 + 0.1 + …', 18, S);
    },
    life: function () { // a glider and a block on a grid
      var o = '', on = { '6,2': 1, '7,3': 1, '5,4': 1, '6,4': 1, '7,4': 1, '11,5': 1, '12,5': 1, '11,6': 1, '12,6': 1 };
      for (var r = 0; r < 9; r++) for (var c = 0; c < 16; c++) o += rect(16 + c * 18, 10 + r * 18, 16, 16, on[c + ',' + r] ? B : L, 2);
      return o;
    },
    eth: function () { // 2^n against the new bound, crossing far out
      var o = line('M20 150H300M20 150V20', S, 2), d = 'M24 140', k;
      for (k = 0; k <= 40; k++) d += 'L' + (24 + k * 7) + ' ' + (140 - 120 * Math.pow(k / 40, 2.2)).toFixed(0);
      o += line(d, I, 3); d = 'M24 128';
      for (k = 0; k <= 40; k++) d += 'L' + (24 + k * 7) + ' ' + (128 - 100 * Math.pow(k / 40, 1.4)).toFixed(0);
      o += line(d, O, 3) + dot(258, 46, 6, G) + text(64, 40, '2ⁿ', 18, I) + text(150, 86, '3-SAT', 14, O);
      return o;
    },
    riemann: function () { // the critical strip, its zeros all on the middle line
      var o = rect(110, 14, 100, 152, L, 4) + line('M160 14V166', S, 2), z = [150, 120, 103, 80, 70, 50, 34];
      z.forEach(function (y) { o += dot(160, y, 7, I); });
      return o + text(160, 178, '½', 14, S) + text(64, 96, 'ζ(s) = 0', 18, B) + text(256, 96, 'primes', 16, O);
    },
    tsp: function () { // cities joined by one closed tour, a rocket's arc above
      var pts = [[60, 120], [110, 70], [170, 96], [230, 60], [262, 124], [190, 146], [116, 150]], d = 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + 'Z', o = line(d, B, 4);
      pts.forEach(function (p) { o += dot(p[0], p[1], 8, I); });
      return o + line('M40 44 Q160 -10 290 30', O, 3, .8) + dot(290, 30, 5, O);
    },
    dollar: function () { // three dollar coins, one of them gone missing
      var o = text(160, 36, '$30 → $29', 20, S);
      o += dot(92, 100, 30, G) + text(92, 112, '$', 30, W);
      o += dot(160, 100, 30, G) + text(160, 112, '$', 30, W);
      o += '<circle cx="228" cy="100" r="30" fill="none" stroke="' + O + '" stroke-width="3" stroke-dasharray="6 6"/>';
      o += text(228, 113, '?', 32, O);
      return o;
    },
    delayed: function () { // a little interferometer square with two detectors and a fringe below
      var o = line('M20 118H120M120 118V40M120 40H250M250 40V118M250 118H300', B, 4);
      o += line('M120 118H250', B, 4, .5);
      o += rect(112, 110, 16, 16, P, 3) + rect(242, 32, 16, 16, P, 3);   // beamsplitters
      o += rect(240, 10, 18, 18, W, 3, undefined) + text(249, 23, 'D', 11, I);
      o += rect(292, 110, 18, 18, W, 3) + text(301, 123, 'D', 11, I);
      o += dot(20, 118, 5, O);
      var d='M20 158'; for(var k=0;k<=40;k++){ var x=20+k*7, y=158-Math.sin(k/40*Math.PI*3)*10; d+='L'+x.toFixed(0)+' '+y.toFixed(0); }
      o += line(d, O, 3);
      return o;
    },
    lti: function () { // a content card slotting into a frame: embed
      var o = rect(28, 30, 150, 120, W, 12) + rect(28, 30, 150, 26, B, 12);
      o += dot(44, 43, 4, W) + dot(58, 43, 4, W);
      o += line('M44 74H162M44 96H162M44 118H120', S, 5);
      o += rect(196, 48, 96, 84, G, 10) + line('M214 90H274M244 66V114', W, 7);
      return o;
    },
    /* Kiddo's Games: bright and fixed-colour, because kids' cards sit on gold in both themes */
    kgberry: function () { // Berry Dash: the hedgehog, a beetle, berries in a hedge maze
      var o = rect(14, 14, 292, 152, '#B8E86B', 22) + rect(14, 14, 292, 26, '#2DB866', 13) + rect(14, 140, 292, 26, '#2DB866', 13) + rect(140, 62, 26, 56, '#2DB866', 13);
      [196, 226, 256].forEach(function (x, i) { o += dot(x, 90, 9, ['#E8344E', '#4D5BFF', '#B03AE0'][i]) + dot(x - 3, 87, 3, '#fff', .7); });
      o += '<path d="M60 76 46 64 62 62 52 48 70 56 72 40 82 54 92 44 94 58" fill="#6B3E1F"/>' + dot(84, 90, 28, '#8A5530') + '<ellipse cx="98" cy="95" rx="17" ry="14" fill="#F6D7A7"/>' + dot(115, 93, 5, '#0E1B2B') + dot(98, 85, 4, '#0E1B2B');
      o += '<ellipse cx="270" cy="128" rx="0" ry="0"/><g transform="translate(118 132)"><ellipse rx="14" ry="15" fill="#FF4F9A"/><ellipse cy="-12" rx="9" ry="6" fill="#0E1B2B"/>' + dot(-3, -13, 2.6, '#fff') + dot(3, -13, 2.6, '#fff') + '</g>';
      return o;
    },
    kghop: function () { // Sky Hop: floating islands and a rainbow
      var o = rect(0, 0, 320, 180, '#8CC4FF') + dot(60, 40, 18, '#fff', .8) + dot(80, 36, 22, '#fff', .8) + dot(250, 30, 16, '#fff', .8);
      [['#F0442E', 46], ['#FFC21A', 38], ['#22B45E', 30], ['#2F7BFF', 22]].forEach(function (r) { o += line('M' + (262 - r[1]) + ' 128a' + r[1] + ' ' + r[1] + ' 0 0 1 ' + 2 * r[1] + ' 0', r[0], 7); });
      [[70, 132, 44], [160, 112, 30], [262, 130, 38]].forEach(function (i) { o += '<path d="M' + (i[0] - i[2]) + ' ' + i[1] + 'L' + i[0] + ' ' + (i[1] + i[2] * 0.9) + 'L' + (i[0] + i[2]) + ' ' + i[1] + 'Z" fill="#A86E40"/><ellipse cx="' + i[0] + '" cy="' + i[1] + '" rx="' + i[2] + '" ry="' + (i[2] * 0.22) + '" fill="#5BD16A"/>'; });
      o += '<path d="M160 70l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#FFC21A" stroke="#E08A00"/>';
      o += '<g transform="translate(72 104)"><path d="M-13-12-18-30-3-18M13-12 18-30 3-18" fill="#FF8C33"/><circle r="20" fill="#FF8C33"/><ellipse cy="6" rx="12" ry="9" fill="#FFEBC7"/>' + dot(-6, -3, 3.4, '#0E1B2B') + dot(6, -3, 3.4, '#0E1B2B') + '</g>';
      return o;
    },
    kgsplash: function () { // Splash Shot: a frog lobs a water balloon at a balloon cat
      var o = rect(0, 0, 320, 180, '#E2558F') + rect(0, 0, 320, 60, '#5B3C8F') + dot(250, 70, 30, '#FFF4C8') + rect(0, 112, 320, 68, '#3F5BB5');
      o += '<g transform="translate(220 64)"><path d="M-18-10-14-34-2-20M18-10 14-34 2-20" fill="#FF4F9A"/><circle r="26" fill="#FF4F9A"/>' + dot(-9, -4, 5, '#fff') + dot(9, -4, 5, '#fff') + dot(-8, -3, 2.6, '#0E1B2B') + dot(10, -3, 2.6, '#0E1B2B') + '</g>';
      o += line('M90 150Q120 40 170 70', '#fff', 3, .8) + dot(150, 64, 11, '#5CC8FF') + dot(147, 61, 3, '#fff', .8);
      o += '<ellipse cx="74" cy="156" rx="34" ry="22" fill="#2FA35B"/>' + dot(60, 136, 10, '#fff') + dot(88, 136, 10, '#fff') + dot(60, 137, 5, '#0E1B2B') + dot(88, 137, 5, '#0E1B2B');
      return o;
    },
    kgrace: function () { // Puddle Racers: a kart on a sandy road with a puddle
      var o = rect(0, 0, 320, 180, '#8CCBFF') + rect(0, 96, 320, 84, '#6BCB5F') + '<path d="M60 180 150 96h20l90 84z" fill="#DBBD8C"/>' + '<ellipse cx="150" cy="140" rx="18" ry="6" fill="#73B3FF"/>';
      o += '<path d="M152 96h16" stroke="#fff" stroke-width="4"/>' + dot(40, 70, 18, '#2DB866') + rect(37, 80, 6, 20, '#8A5A2B') + dot(280, 64, 22, '#FF4F9A') + rect(278, 80, 4, 22, '#fff');
      o += '<g transform="translate(196 142)"><rect x="-30" y="-14" width="60" height="26" rx="9" fill="#F0442E"/>' + dot(-21, 14, 9, '#1E1E28') + dot(21, 14, 9, '#1E1E28') + dot(0, -26, 15, '#FF9E40') + dot(-10, -38, 6, '#FF9E40') + dot(10, -38, 6, '#FF9E40') + '</g>';
      o += '<path d="M120 120l-14 8 14 8M108 120l-14 8 14 8" fill="none" stroke="#FF7A1A" stroke-width="5"/>';
      return o;
    },
    kgmaze: function () { // Firefly Maze: a glowing firefly and its jar in a night maze
      var o = rect(0, 0, 320, 180, '#0D1636') + line('M40 30H280V150H40ZM100 30V90M160 150V96H220M220 30V64M100 120H40', '#3FB872', 8);
      o += dot(250, 118, 28, '#FFD866', .35) + rect(238, 104, 24, 28, '#DDEFFF', 6) + rect(235, 99, 30, 7, '#B07A3A');
      o += dot(70, 60, 22, '#FFF08C', .4) + '<ellipse cx="70" cy="66" rx="8" ry="9" fill="#FFE14D"/>' + dot(70, 54, 8, '#3B3060') + dot(66, 53, 2.4, '#fff') + dot(74, 53, 2.4, '#fff');
      [[130, 50], [190, 128], [290, 40]].forEach(function (p) { o += dot(p[0], p[1], 2.5, '#FFF08C', .8); });
      return o;
    },
    kgparty: function () { // Party Mountain: a die on an island ringed with spaces
      var o = rect(0, 0, 320, 180, '#3FB8EE') + '<ellipse cx="160" cy="96" rx="142" ry="70" fill="#F6DFA4"/><ellipse cx="160" cy="94" rx="84" ry="38" fill="#5BC96B"/>';
      for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283; o += '<ellipse cx="' + (160 + Math.cos(a) * 118).toFixed(0) + '" cy="' + (96 + Math.sin(a) * 56).toFixed(0) + '" rx="12" ry="7" fill="' + ['#2F7BFF', '#FFC21A', '#2F7BFF', '#F0442E', '#2F7BFF', '#8B5CF6'][i % 6] + '"/>'; }
      o += rect(134, 66, 52, 52, '#fff', 12) + dot(147, 79, 5, '#F0442E') + dot(160, 92, 5, '#F0442E') + dot(173, 105, 5, '#F0442E');
      o += dot(232, 70, 16, '#FFC21A') + dot(226, 68, 2.6, '#0E1B2B') + dot(238, 68, 2.6, '#0E1B2B') + dot(90, 74, 13, '#FF7A1A') + dot(250, 120, 12, '#F2F2F2');
      return o;
    },
    kgrocket: function () { // Rocket Rings: a rocket heading for the ring with the next number
      var o = rect(0, 0, 320, 180, '#5B8DEF') + rect(0, 120, 320, 60, '#FFD9B8') + '<ellipse cx="160" cy="190" rx="220" ry="40" fill="#5DA66B"/>';
      o += '<circle cx="200" cy="70" r="40" fill="none" stroke="#FF4F9A" stroke-width="12"/><text x="200" y="85" font-size="42" font-weight="600" text-anchor="middle" fill="#fff" font-family="sans-serif">4</text>';
      o += '<circle cx="270" cy="122" r="22" fill="none" stroke="#2F7BFF" stroke-width="8"/><text x="270" y="131" font-size="24" font-weight="600" text-anchor="middle" fill="#fff" font-family="sans-serif">7</text>';
      o += '<g transform="translate(92 112) rotate(58)"><rect x="-13" y="-36" width="26" height="54" rx="13" fill="#F4F1EA"/><path d="M-13-18a13 18 0 0 1 26 0z" fill="#F0442E"/>' + dot(0, -3, 6, '#5CC8FF') + '<path d="M-7 18 0 38 7 18z" fill="#FFC21A"/></g>';
      return o;
    },
    kgtower: function () { // Tower Tumble: red, blue, red ... and a block on its way
      var o = rect(0, 0, 320, 180, '#8CC4FF') + '<ellipse cx="160" cy="200" rx="200" ry="56" fill="#5DBB6A"/>' + '<ellipse cx="150" cy="156" rx="42" ry="9" fill="#D9A066"/>';
      ['#F0442E', '#2F7BFF', '#F0442E', '#2F7BFF'].forEach(function (c, i) { o += rect(128 + (i % 2) * 3, 122 - i * 28, 44, 28, c, i % 2 ? 12 : 5); });
      o += rect(196, 18, 44, 28, '#F0442E', 5) + line('M218 0V18', '#7A6150', 3, 1) + '<text x="62" y="96" font-size="52" font-weight="600" fill="#8B5CF6" font-family="sans-serif">?</text>';
      return o;
    },
    kgwish: function () { // Wishing Fountains: one fountain grown tall, a goldfish, a coin on its way
      var o = rect(0, 0, 320, 180, '#9ED3FF') + '<ellipse cx="160" cy="200" rx="230" ry="60" fill="#5DBB6A"/>' + '<ellipse cx="160" cy="138" rx="128" ry="32" fill="#3C8FD0" stroke="#C9C0B4" stroke-width="7"/>';
      [[78, 128], [124, 124], [196, 124], [242, 128], [100, 148], [160, 150], [220, 148]].forEach(function (p) { o += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="13" ry="5" fill="#E6F6FF"/>' + rect(p[0] - 4, p[1] - 12, 8, 12, '#BFE6FF', 4); });
      o += rect(153, 36, 14, 92, '#BFE6FF', 7) + dot(160, 36, 13, '#E6F6FF');
      o += '<g transform="translate(222 58) rotate(-18)"><ellipse rx="22" ry="14" fill="#FF8A1F"/><path d="M-20 0l-15-12v24z" fill="#FFB347"/>' + dot(10, -3, 3.5, '#0E1B2B') + '</g>';
      o += '<circle cx="60" cy="52" r="13" fill="#FFC21A" stroke="#E08A00" stroke-width="3"/>' + line('M72 56Q110 40 146 66', '#FFFFFF', 3, 0.7);
      return o;
    },
    kghub: function () { // Kiddo's Games: nine little windows
      var o = '', cols = ['#B8E86B', '#8CC4FF', '#E2558F', '#6BCB5F', '#0D1636', '#3FB8EE', '#5B8DEF', '#FFD9B8', '#2F9BFF'];
      cols.forEach(function (c, i) { o += rect(34 + (i % 3) * 88, 12 + Math.floor(i / 3) * 54, 76, 46, c, 11); });
      o += dot(72, 35, 9, '#8A5530') + dot(160, 35, 9, '#FF8C33') + dot(248, 35, 9, '#FF4F9A') + dot(72, 89, 9, '#F0442E') + dot(160, 89, 7, '#FFE14D') + rect(237, 78, 22, 22, '#fff', 5);
      o += '<circle cx="72" cy="143" r="11" fill="none" stroke="#FF4F9A" stroke-width="4"/>' + rect(150, 128, 20, 12, '#F0442E', 3) + rect(150, 142, 20, 12, '#2F7BFF', 5) + '<path d="M232 146h32l-5 9h-22z" fill="#F0442E"/>';
      return o;
    },
    parallel: function () { var R = rng(19), o = ''; [50, 123, 196, 270].forEach(function (x) { o += line('M' + x + ' 18V162', S, 2); }); for (var k = 0; k < 14; k++) { var d = 'M50 ' + (20 + R() * 140).toFixed(0) + 'L123 ' + (20 + R() * 140).toFixed(0) + 'L196 ' + (20 + R() * 140).toFixed(0) + 'L270 ' + (20 + R() * 140).toFixed(0); o += line(d, k === 2 ? O : B, k === 2 ? 3 : 1.4, k === 2 ? 1 : .45); } return o; }
  };
})();
