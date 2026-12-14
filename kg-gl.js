/* Kiddo's Games 3D: a small toon renderer in raw WebGL2. Vertex colors, banded light, a rim,
   ink outlines from an inverted hull, soft fog, and blob shadows. Meshes are built on the CPU
   from a few primitives and uploaded once. */
(function () {
  var KG = window.KG;
  /* The player's own view (KG.viewAdj, set by the kit's camera tray): turn, tilt and zoom on top of
     whatever camera the game chose. A third-person camera swings around the point it looks at; a
     first-person one (o.pov) turns its head and zooms by narrowing the lens. Taps unproject through
     the same matrix, so aiming still lands where the finger is. */
  function adjust(o) {
    var v = KG.viewAdj; if (!v || (!v.yaw && !v.pitch && v.zoom === 1)) return o;
    var e = o.eye, a = o.at, q = {}; for (var k in o) q[k] = o[k];
    var dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2], r = Math.hypot(dx, dy, dz) || 1;
    var yaw = Math.atan2(dx, dz) + v.yaw, el = Math.asin(Math.max(-1, Math.min(1, dy / r)));
    if (o.pov) {   /* look direction is at - eye */
      el = Math.max(-1.1, Math.min(1.1, -el + v.pitch)); yaw = yaw + Math.PI;
      q.at = [e[0] + Math.sin(yaw) * Math.cos(el) * r, e[1] + Math.sin(el) * r, e[2] + Math.cos(yaw) * Math.cos(el) * r];
      q.fov = Math.max(0.35, Math.min(1.9, (o.fov || 1) * Math.sqrt(v.zoom)));
    } else {
      el = Math.max(Math.min(el, 0.04), Math.min(Math.max(el, 1.5), el + v.pitch)); r *= v.zoom;
      q.eye = [a[0] + Math.sin(yaw) * Math.cos(el) * r, a[1] + Math.sin(el) * r, a[2] + Math.cos(yaw) * Math.cos(el) * r];
      if (o.far) q.far = o.far * Math.max(1, v.zoom);
    }
    return q;
  }
  var M4 = {
    id: function () { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    mul: function (a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
    persp: function (fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
    look: function (e, c, u) {
      var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(u, z)), y = cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
    },
    /* translate, then yaw about y, then scale: enough for every object in these games */
    trs: function (x, y, z, yaw, sx, sy, sz) { var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); sx = sx == null ? 1 : sx; sy = sy == null ? sx : sy; sz = sz == null ? sx : sz;
      return [c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1]; },
    rotX: function (a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    rotZ: function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    inv: function (m) { var a = m, o = new Array(16), i;
      o[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
      o[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
      o[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
      o[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
      o[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
      o[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
      o[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
      o[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
      o[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
      o[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
      o[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
      o[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
      o[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
      o[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
      o[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
      o[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
      var det = a[0] * o[0] + a[1] * o[4] + a[2] * o[8] + a[3] * o[12]; det = det ? 1 / det : 0; for (i = 0; i < 16; i++) o[i] *= det; return o; }
  };
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  KG.M4 = M4; KG.hex = hex;

  /* ---------- CPU mesh builder ---------- */
  function Mesh() { this.p = []; this.n = []; this.c = []; }
  Mesh.prototype.tri = function (a, b, c, col, na, nb, nc) {
    var n = na ? null : norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    [a, b, c].forEach(function (v, i) { this.p.push(v[0], v[1], v[2]); var nn = na ? [na, nb, nc][i] : n; this.n.push(nn[0], nn[1], nn[2]); var cc = Array.isArray(col[0]) ? col[i] : col; this.c.push(cc[0], cc[1], cc[2]); }, this);
    return this;
  };
  /* parametric surface: f(u,v) -> [point, normal]; col may be a function of the point */
  Mesh.prototype.surf = function (f, nu, nv, col, mat) {
    var g = [];
    for (var i = 0; i <= nu; i++) { g.push([]); for (var j = 0; j <= nv; j++) { var r = f(i / nu, j / nv); if (mat) r = [xf(mat, r[0], 1), norm(xf(mat, r[1], 0))]; g[i].push(r); } }
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) {
      var a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], d = g[i][j + 1];
      var cl = typeof col === 'function' ? col(a[0], a[1]) : col;
      this.tri(a[0], b[0], c[0], cl, a[1], b[1], c[1]); this.tri(a[0], c[0], d[0], cl, a[1], c[1], d[1]);
    }
    return this;
  };
  function xf(m, v, w) { return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * w, m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * w, m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * w]; }
  Mesh.prototype.sphere = function (r, col, mat, nu, nv, squash) {
    return this.surf(function (u, v) { var th = u * Math.PI * 2, ph = v * Math.PI, n = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
      return [[n[0] * r, n[1] * r * (squash || 1), n[2] * r], n]; }, nu || 18, nv || 12, col, mat);
  };
  Mesh.prototype.cyl = function (r0, r1, h, col, mat, seg, capCol) {
    seg = seg || 20; var sl = (r0 - r1) / h;
    this.surf(function (u, v) { var th = -u * Math.PI * 2, r = r0 + (r1 - r0) * v; return [[Math.cos(th) * r, v * h, Math.sin(th) * r], norm([Math.cos(th), sl, Math.sin(th)])]; }, seg, 1, col, mat);
    var me = this;
    [[0, r0, -1], [h, r1, 1]].forEach(function (cap) {
      if (cap[1] <= 0) return;
      for (var i = 0; i < seg; i++) { var a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, y = cap[0], r = cap[1];
        var P = [[0, y, 0], [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r]].map(function (p) { return mat ? xf(mat, p, 1) : p; });
        var N = norm(mat ? xf(mat, [0, cap[2], 0], 0) : [0, cap[2], 0]);
        if (cap[2] > 0) me.tri(P[0], P[2], P[1], capCol || col, N, N, N); else me.tri(P[0], P[1], P[2], capCol || col, N, N, N); }
    });
    return this;
  };
  Mesh.prototype.box = function (sx, sy, sz, col, mat, topCol) {
    var me = this, F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    var hs = [sx / 2, sy / 2, sz / 2];
    F.forEach(function (f) { var n = f[0], u = f[1], v = f[2];
      var P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { var p = [0, 1, 2].map(function (k) { return (n[k] + u[k] * q[0] + v[k] * q[1]) * hs[k]; }); return mat ? xf(mat, p, 1) : p; });
      var N = norm(mat ? xf(mat, n, 0) : n), c = n[1] > 0 && topCol ? topCol : col;
      me.tri(P[0], P[1], P[2], c, N, N, N); me.tri(P[0], P[2], P[3], c, N, N, N); });
    return this;
  };
  /* A conifer as a Lie orbit. One tier of branches, and the flow exp(tX) of the generator
     X = omega J + sigma D about the tip (J turns about the trunk, D scales toward the tip, sigma < 0):
     tier k is exp(kX) applied to tier 0, each a fixed fraction smaller and higher, turned by about
     the golden angle so no two line up. Self-similar by construction; rnd varies the two
     coefficients and the width. About 26 triangles. col is the needles' green. */
  var GOLD = Math.PI * (3 - Math.sqrt(5));
  Mesh.prototype.lieTree = function (x, y, z, H, col, rnd) {
    rnd = rnd || Math.random; var F = this;
    var sigma = -0.36 - rnd() * 0.12, omega = GOLD + (rnd() - 0.5) * 0.3, r0 = H * (0.36 + rnd() * 0.08), h0 = H * 0.42, base = H * 0.16, apex = y + H;
    var trunk = [0.38, 0.26, 0.17], rr = H * 0.035;
    for (var k = 0; k < 3; k++) { var a = k / 3 * 2 * Math.PI, b = (k + 1) / 3 * 2 * Math.PI, ca = Math.cos(a) * rr, sa = Math.sin(a) * rr, cb = Math.cos(b) * rr, sb = Math.sin(b) * rr, lo = y - H * 0.1;
      F.tri([x + ca, y + base + 0.01, z + sa], [x + cb, y + base + 0.01, z + sb], [x + cb, lo, z + sb], trunk);
      F.tri([x + ca, y + base + 0.01, z + sa], [x + cb, lo, z + sb], [x + ca, lo, z + sa], trunk); }
    var tip = [Math.min(1, col[0] * 1.5 + 0.05), Math.min(1, col[1] * 1.35 + 0.05), Math.min(1, col[2] * 1.3)];
    for (var t = 0; t < 4; t++) {
      var s = Math.exp(sigma * t * 1.6), cy = apex - (apex - (y + base)) * s, r = r0 * s, ht = h0 * s, rot = omega * t, sl = r / ht;
      for (var j = 0; j < 5; j++) { var a2 = rot + j / 5 * 2 * Math.PI, b2 = rot + (j + 1) / 5 * 2 * Math.PI, m = (a2 + b2) / 2;
        F.tri([x, cy + ht, z], [x + Math.cos(b2) * r, cy, z + Math.sin(b2) * r], [x + Math.cos(a2) * r, cy, z + Math.sin(a2) * r], [tip, col, col],
          norm([Math.cos(m), sl, Math.sin(m)]), norm([Math.cos(b2), sl, Math.sin(b2)]), norm([Math.cos(a2), sl, Math.sin(a2)])); }
    }
    return this;
  };
  /* a flower whose seed head is packed the sunflower's way: seed k sits k golden angles round and
     √k out (Vogel), so the disk fills with no gaps and shows Fibonacci spirals; 13 petals, also set a
     golden angle apart. r is the petal radius. About 50 triangles. See /sunflower.html. */
  Mesh.prototype.goldenFlower = function (x, y, z, r, petal, disk, stem) {
    var F = this, up = [0, 1, 0], h = y + (stem == null ? r * 2.2 : stem), g = [0.22, 0.5, 0.24], w = r * 0.08;
    F.tri([x - w, y, z], [x + w, y, z], [x + w, h, z], g); F.tri([x - w, y, z], [x + w, h, z], [x - w, h, z], g);
    F.tri([x, y, z - w], [x, y, z + w], [x, h, z + w], g); F.tri([x, y, z - w], [x, h, z + w], [x, h, z - w], g);
    for (var p = 0; p < 13; p++) { var a = p * GOLD, b = a + 0.32, c = a - 0.32, R0 = r * 0.42, R1 = r;
      F.tri([x + Math.cos(b) * R0, h, z + Math.sin(b) * R0], [x + Math.cos(a) * R1, h + r * 0.05, z + Math.sin(a) * R1], [x + Math.cos(c) * R0, h, z + Math.sin(c) * R0], petal, up, up, up); }   /* wound like the seeds, so both face up */
    var n = 34, sd = r * 0.07;
    for (var k = 1; k <= n; k++) { var t = k * GOLD, q = r * 0.44 * Math.sqrt(k / n), sx = x + Math.cos(t) * q, sz = z + Math.sin(t) * q, f = 0.85 + 0.3 * (k % 2);
      var col = [disk[0] * f, disk[1] * f, disk[2] * f];
      F.tri([sx, h + 0.01, sz - sd], [sx - sd, h + 0.01, sz + sd * 0.6], [sx + sd, h + 0.01, sz + sd * 0.6], col, up, up, up); }
    return this;
  };
  /* a patch of n flowers, itself laid out by the golden angle (flower k at k golden angles, radius R·√(k/n)),
     so a meadow is a sunflower drawn large. pal is a list of petal colours. */
  Mesh.prototype.flowerPatch = function (x, y, z, R, n, rnd, pal) {
    rnd = rnd || Math.random; pal = pal || [[1, 0.82, 0.2], [1, 0.95, 0.9], [0.95, 0.45, 0.6], [0.7, 0.55, 1]];
    var col = pal[Math.floor(rnd() * pal.length)];
    for (var k = 1; k <= n; k++) { var t = k * GOLD, q = R * Math.sqrt(k / n), r = R * (0.2 + rnd() * 0.06);
      this.goldenFlower(x + Math.cos(t) * q, y, z + Math.sin(t) * q, r, col, [0.45, 0.28, 0.1], r * (1.6 + rnd() * 1.4)); }
    return this;
  };
  /* a boulder: a sphere pushed in and out by fractal noise (five octaves, each half as strong and
     twice as fine), so no two are alike. gray is its mid tone. */
  function hash3(x, y, z) { var s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y, z) { var i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    function L(a, b, t) { return a + (b - a) * t; }
    return L(L(L(hash3(i, j, k), hash3(i + 1, j, k), u), L(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v), L(L(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), L(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w); }
  function fbm3(x, y, z) { var s = 0, a = 0.5; for (var o = 0; o < 5; o++) { s += a * vnoise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; }
  KG.fbm3 = fbm3;
  Mesh.prototype.fractalRock = function (x, y, z, r, seed, tone) {
    var nu = 9, nv = 6, P = [], C = [], i, j, base = tone || [1.04, 1, 0.95];
    for (i = 0; i <= nu; i++) for (j = 0; j <= nv; j++) { var th = i / nu * 2 * Math.PI, ph = j / nv * Math.PI, d = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
      var k = 0.7 + 0.6 * fbm3(d[0] * 1.7 + seed, d[1] * 1.7, d[2] * 1.7 - seed); P.push([x + d[0] * r * k, y + Math.max(-0.3, d[1]) * r * k * 0.75, z + d[2] * r * k]);
      var g = 0.48 + 0.2 * fbm3(d[0] * 4 + seed, d[1] * 4, d[2] * 4); C.push([g * base[0], g * base[1], g * base[2]]); }
    var I = function (i, j) { return i * (nv + 1) + j; };
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { var a = I(i, j), b = I(i + 1, j), c = I(i + 1, j + 1), dd = I(i, j + 1);
      this.tri(P[a], P[b], P[c], [C[a], C[b], C[c]]); this.tri(P[a], P[c], P[dd], [C[a], C[c], C[dd]]); }
    return this;
  };
  /* The doodle in relief, on the same map as the shader's Doodle mode: a square tile of half-width
     `half` centred on the origin, top at y = 0. The ground dips to a funnel with the box at its foot,
     leaves puff up, each nested triangle is a terrace of two layers, pebbles are half-buried stones
     at exactly the shader's pebble spots. Paper-coloured: draw it with
     {doodle: {size: 2*half, obj: true, mode: 0, swirl, pal}} and the shader inks and tints the tops.
     o: {depth 0..1, swirl, pal, col}. */
  var DPH = Math.PI / 8;
  function fr(v) { return v - Math.floor(v); }
  function h2j(x, y) { var px = fr(x * 0.1031), py = fr(y * 0.1030), d = px * (py + 33.33) + py * (px + 33.33); px += d; py += d; return fr((px + py) * px); }
  function dTh(j, sp) { return j * DPH + (((j % 2) + 2) % 2 === 0 ? 1 : -1) * 0.3 * DPH * Math.sin(Math.PI * sp); }
  function dRi(t) { return 1 / Math.max(Math.abs(Math.cos(t)) / 0.23, Math.abs(Math.sin(t)) / 0.14); }
  function dRo(t) { return 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); }
  function dCell(x, y, sw) {
    var th = Math.atan2(y, x), r = Math.hypot(x, y), ri = dRi(th), L = dRo(th) - ri, s = (r - ri) / L;
    if (s < 0 || s > 0.92) return null;
    var sp = s / 0.92, t = th - sw * 1.5708 * Math.pow(1 - sp, 1.4); t = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    var j = Math.floor(t / DPH), lo = dTh(j, sp), hi = dTh(j + 1, sp);
    if (t < lo) { j -= 1; hi = lo; lo = dTh(j, sp); } else if (t >= hi) { j += 1; lo = hi; hi = dTh(j + 1, sp); }
    var ld = Math.min(Math.min(t - lo, hi - t) * r, Math.min(s, 0.92 - s) * L); j = ((j % 16) + 16) % 16;
    if (j % 2 === 0) ld = Math.min(ld, Math.abs(s - 0.46) * L);
    return { j: j, u: (t - lo) / (hi - lo), sp: sp, ld: ld };
  }
  var DPAL = [[0.91, 0.45, 0.05], [0.12, 0.44, 0.92], [0.49, 0.23, 0.93], [0.12, 0.62, 0.35]];
  function dPal(k) { return DPAL[Math.floor(((k % 4) + 4) % 4)]; }
  Mesh.prototype.doodleTile = function (half, o) {
    o = o || {}; var F = this, H = half, dep = o.depth == null ? 0.45 : o.depth, sw = o.swirl == null ? 0.3 : o.swirl, pal = o.pal || 0, paper = o.col || [0.97, 0.94, 0.87];
    function th(j, s) { var sp = Math.min(s / 0.92, 1); return dTh(j, sp) + sw * 1.5708 * Math.pow(1 - sp, 1.4); }
    function xz(t, s) { var r = (dRi(t) + s * (dRo(t) - dRi(t))) * H; return [r * Math.cos(t), r * Math.sin(t)]; }
    function base(s) { return s >= 0.92 ? 0 : -dep * 0.3 * H * Math.pow(1 - s / 0.92, 1.6); }
    function cp(c, u, s) { var t = th(c.j, s) * (1 - u) + th(c.j + 1, s) * u, p = xz(t, s), tt = (s - c.s0) / (c.s1 - c.s0);
      return [p[0], base(s) + dep * c.amp * H * Math.sin(Math.PI * u) * Math.pow(Math.max(0, Math.sin(Math.PI * tt)), 0.7), p[1]]; }
    function nAt(f, u, v) { var e = 1e-3, a = f(u, v), b = f(Math.min(1, u + e), v), c = f(u, Math.min(1, v + e)), b2 = f(Math.max(0, u - e), v), c2 = f(u, Math.max(0, v - e));
      var n = norm(cross([c[0] - c2[0], c[1] - c2[1], c[2] - c2[2]], [b[0] - b2[0], b[1] - b2[1], b[2] - b2[2]])); return n[1] < 0 ? [-n[0], -n[1], -n[2]] : n; }
    function patch(f, nu, nv, col) { F.surf(function (u, v) { return [f(u, v), nAt(f, u, v)]; }, nu, nv, col); }
    var cells = [];
    for (var j = 0; j < 16; j++) {
      if (j % 2) cells.push({ j: j, s0: 0, s1: 0.92, amp: 0.075, tri: j % 4 === 1 ? [[0.5, 0.84], [0.2, 0.3], [0.8, 0.3]] : [[0.5, 0.16], [0.2, 0.7], [0.8, 0.7]] });
      else { cells.push({ j: j, s0: 0, s1: 0.46, amp: 0.018 }); cells.push({ j: j, s0: 0.46, s1: 0.92, amp: 0.018, tri: j % 4 === 0 ? [[0.5, 0.22], [0.16, 0.84], [0.84, 0.84]] : null }); }
    }
    cells.forEach(function (c) {
      patch(function (u, v) { return cp(c, 1 - u, c.s0 + (c.s1 - c.s0) * v); }, 6, c.amp > 0.05 ? 16 : 8, paper);
      if (!c.tri) return;
      var T = c.tri.map(function (q) { return [q[0], c.s0 + (c.s1 - c.s0) * q[1]]; }), m = [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3];
      var o1 = H * (0.004 + 0.03 * dep), o2 = o1 + H * (0.004 + 0.032 * dep);
      [[T, o1], [T.map(function (q) { return [m[0] + 0.46 * (q[0] - m[0]), m[1] + 0.46 * (q[1] - m[1])]; }), o2]].forEach(function (L) {
        var P3 = L[0], off = L[1], n = 5;
        function at(a, b) { var g = 1 - a - b, p = cp(c, a * P3[0][0] + b * P3[1][0] + g * P3[2][0], a * P3[0][1] + b * P3[1][1] + g * P3[2][1]); return p; }
        function top(a, b) { var p = at(a, b); return [p[0], p[1] + off, p[2]]; }
        for (var i = 0; i < n; i++) for (var k = 0; k < n - i; k++) {
          var A = top(i / n, k / n), B = top((i + 1) / n, k / n), C = top(i / n, (k + 1) / n), up = [0, 1, 0];
          var fn = norm(cross([C[0] - A[0], C[1] - A[1], C[2] - A[2]], [B[0] - A[0], B[1] - A[1], B[2] - A[2]])); if (fn[1] < 0) F.tri(A, B, C, paper); else F.tri(A, C, B, paper);
          if (i + k < n - 1) { var D = top((i + 1) / n, (k + 1) / n); fn = norm(cross([C[0] - B[0], C[1] - B[1], C[2] - B[2]], [D[0] - B[0], D[1] - B[1], D[2] - B[2]])); if (fn[1] < 0) F.tri(B, D, C, paper); else F.tri(B, C, D, paper); }
        }
        [[[1, 0], [0, 1]], [[0, 1], [0, 0]], [[0, 0], [1, 0]]].forEach(function (E) {
          for (var k = 0; k < n; k++) { var t0 = k / n, t1 = (k + 1) / n, a0 = E[0][0] + (E[1][0] - E[0][0]) * t0, b0 = E[0][1] + (E[1][1] - E[0][1]) * t0, a1 = E[0][0] + (E[1][0] - E[0][0]) * t1, b1 = E[0][1] + (E[1][1] - E[0][1]) * t1;
            var p0 = at(a0, b0), p1 = at(a1, b1), q0 = [p0[0], p0[1] + off, p0[2]], q1 = [p1[0], p1[1] + off, p1[2]], d0 = [p0[0], p0[1] - 0.02 * H, p0[2]], d1 = [p1[0], p1[1] - 0.02 * H, p1[2]];
            var wc = [paper[0] * 0.86, paper[1] * 0.84, paper[2] * 0.8]; F.tri(q0, d0, q1, wc); F.tri(q1, d0, d1, wc); F.tri(q0, q1, d0, wc); F.tri(q1, d1, d0, wc); }
        });
      });
    });
    /* the stones: the shader's own pebble grid, kept where the shader keeps them */
    var g = 0.062, K = Math.ceil(1 / g) + 1;
    for (var ky = -K; ky <= K; ky++) for (var kx = -K; kx <= K; kx++) {
      var cx = (kx + 0.25 + 0.5 * h2j(kx, ky)) * g, cz = (ky + 0.25 + 0.5 * h2j(kx + 7.3, ky + 7.3)) * g, rd = g * (0.27 + 0.13 * h2j(kx + 3.1, ky + 3.1));
      var e = dCell(cx, cz, sw); if (!e || e.j % 2 || (e.j % 4 === 0 && e.sp >= 0.5) || e.ld <= rd * 1.2) continue;
      var c = e.sp < 0.5 ? cells.filter(function (q) { return q.j === e.j && q.s0 === 0; })[0] : cells.filter(function (q) { return q.j === e.j && q.s0 > 0; })[0];
      var y = cp(c, e.u, e.sp * 0.92)[1], pc = dPal(e.j * 0.5 + pal + 2), col = [paper[0] * 0.82 * 0.6 + pc[0] * 0.4, paper[1] * 0.82 * 0.6 + pc[1] * 0.4, paper[2] * 0.82 * 0.6 + pc[2] * 0.4];
      F.sphere(rd * H, col, M4.trs(cx * H, y, cz * H, 0, 1, 0.35 + 0.4 * dep, 1), 7, 4);
    }
    /* the frame band, its edge, and the box */
    patch(function (u, v) { var p = xz(u * 2 * Math.PI, 0.92 + 0.08 * v); return [p[0], 0, p[1]]; }, 64, 1, paper);
    var edge = [paper[0] * 0.8, paper[1] * 0.78, paper[2] * 0.74];
    F.surf(function (u, v) { var t = -u * 2 * Math.PI, p = xz(t, 1); return [[p[0], -v * (0.06 + 0.3 * dep) * H, p[1]], norm([p[0], 0, p[1]])]; }, 64, 1, edge);   /* a skirt as deep as the funnel: set the tile on a floor at y = 0.3 * depth * half */
    var bh = H * (0.012 + 0.2 * dep), b0 = base(0), oc = [paper[0] * 0.4 + 0.91 * 0.6, paper[1] * 0.4 + 0.45 * 0.6, paper[2] * 0.4 + 0.05 * 0.6];
    F.box(0.46 * H, bh, 0.28 * H, [oc[0] * 0.85, oc[1] * 0.85, oc[2] * 0.85], M4.trs(0, b0 + bh / 2, 0), paper);
    return this;
  };
  /* a puffy five-point star, the prize in every game */
  Mesh.prototype.star = function (R, depth, col, mat) {
    var pts = []; for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? R * 0.45 : R; pts.push([Math.cos(a) * r, -Math.sin(a) * r]); }
    for (i = 0; i < 10; i++) { var a2 = pts[i], b = pts[(i + 1) % 10];
      [1, -1].forEach(function (s) { var tip = [0, 0, depth * s]; var A = [a2[0], a2[1], 0], B = [b[0], b[1], 0];
        var P = [tip, A, B].map(function (p) { return mat ? xf(mat, p, 1) : p; });
        if (s > 0) this.tri(P[0], P[2], P[1], col); else this.tri(P[0], P[1], P[2], col); }, this); }
    return this;
  };

  /* ---------- GPU ---------- */
  /* Clay mode (uClay > 0): a fine value-noise bump in object space, as if pressed by thumbs, and a
     faint color drift. Baked models (uBaked) carry Blender's ambient occlusion in their colors and
     an emissive flag in alpha. */
  var VS = '#version 300 es\nlayout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;\n' +
    'uniform mat4 uPV, uM; uniform float uHull; out vec3 vN, vW, vO; out vec4 vC;\n' +
    'void main(){ vec3 p = aP + aN * uHull; vec4 w = uM * vec4(p,1.); vW = w.xyz; vO = aP; vN = mat3(uM) * aN; vC = aC; gl_Position = uPV * w; }';
  var FS = '#version 300 es\nprecision highp float; in vec3 vN, vW, vO; in vec4 vC; out vec4 o;\n' +
    'uniform vec3 uL, uEye, uFog, uTint, uInk; uniform vec2 uFogR; uniform vec4 uLamp; uniform float uUnlit, uAlpha, uHullOn, uClay, uBaked, uGlow;\n' +
    'float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n' +
    'float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);\n' +
    ' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),\n' +
    '            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }\n' +
    /* Terrain mode (uTerr > 0, the base frequency in cycles per world unit): fractal detail far finer
       than the mesh. fBm in the ground plane, where each octave is the last one carried by the same
       spiral similarity, m = 2 x (rotation by 36.87 deg): one step along a one-parameter Lie group of
       rotation-dilations, so the texture is self-similar and never lines up with the grid. Octaves
       finer than a pixel are dropped with distance. It bumps the normal, breaks up the color, lays
       banded rock on steep slopes and snow on the high peaks. */
    'float h2(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }\n' +
    'float vn2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }\n' +
    'float fbm(vec2 p, float oct){ float s = 0., a = .5; mat2 m = mat2(1.6,1.2,-1.2,1.6); for(int k=0;k<6;k++){ if(float(k)>=oct) break; s += a*vn2(p); p = m*p + 17.1; a *= .5; } return s; }\n' +
    'uniform float uTerr; uniform vec3 uTerrP;\n' +   /* uTerrP: rock strength, snow line (world y), bump strength */
    /* Doodle mode (uDood.z > 0): Taylor's graph-paper doodle as ink on a surface. A tile is the square
       [-1,1]^2 around a box; sixteen boundaries run from the box to the frame, bulging alternately so
       leaves (odd j, one nested triangle) alternate with pinched fans of pebbles (even j, split at the
       waist; every fourth outer fan holds a triangle instead). Swirl turns the inner ends. Mirrored per
       tile in a quilt. doodleTile() below builds the same drawing in relief, so the lines land on it. */
    'uniform vec4 uDood, uDoodO;\n' +   /* uDood: tile size, swirl, strength, object space; uDoodO: offset xy, mode (0 one tile, 1 quilt on tops, 2 quilt on every face), palette */
    'const float DPH = .3926991;\n' +
    'float dTh(float j, float sp){ return j*DPH + (mod(j,2.)<.5 ? 1. : -1.)*.3*DPH*sin(3.14159*sp); }\n' +
    'vec4 dCell(vec2 p, float sw, out float wd, out float L){\n' +
    ' float th = atan(p.y,p.x), r = length(p), ca = abs(cos(th)), sa = abs(sin(th)), ri = 1./max(ca/.23, sa/.14), ro = 1./max(ca,sa), s; L = ro-ri; s = (r-ri)/L; wd = 0.;\n' +
    ' if(s<0.) return vec4(-1.,0.,0.,-s*L);\n' +
    ' if(s>.92) return vec4(-2.,0.,s,min(s-.92,1.-s)*L);\n' +
    ' float sp = s/.92, t = mod(th - sw*1.5708*pow(1.-sp,1.4), 6.2831853), j = floor(t/DPH), lo = dTh(j,sp), hi = dTh(j+1.,sp);\n' +
    ' if(t<lo){ j -= 1.; hi = lo; lo = dTh(j,sp); } else if(t>=hi){ j += 1.; lo = hi; hi = dTh(j+1.,sp); }\n' +
    ' float ld = min(min(t-lo,hi-t)*r, min(s,.92-s)*L); wd = (hi-lo)*r; j = mod(j+16.,16.);\n' +
    ' if(mod(j,2.)<.5) ld = min(ld, abs(s-.46)*L);\n' +
    ' return vec4(j,(t-lo)/(hi-lo),sp,ld); }\n' +
    'float sdT(vec2 p, vec2 a, vec2 b, vec2 c){ vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;\n' +
    ' vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.), q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.), q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);\n' +
    ' float s=sign(e0.x*e2.y-e0.y*e2.x); vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));\n' +
    ' return -sqrt(d.x)*sign(d.y); }\n' +
    'vec3 dPal(float k){ k = mod(k,4.); return k<1. ? vec3(.91,.45,.05) : k<2. ? vec3(.12,.44,.92) : k<3. ? vec3(.49,.23,.93) : vec3(.12,.62,.35); }\n' +
    'vec3 doodle(vec3 c, vec2 q, float px, float pal, float sw){\n' +
    ' float wd, L; vec4 d = dCell(q, sw, wd, L); float lw = max(.012, px*.9), aa = px + 1e-4, ink = 0.; vec3 f = c;\n' +
    ' if(d.x < -1.5){ f = c*.92; ink = 1.-smoothstep(lw, lw+aa, d.w);\n' +
    '  if(q.y > abs(q.x)) ink = max(ink, 1.-smoothstep(lw, lw+aa, abs(q.y - (.957 - .026*abs(sin(31.4159*q.x))))));\n' +   /* the scalloped bottom edge */
    '  ink = max(ink, 1.-smoothstep(lw*1.7, lw*1.7+aa, 1.-max(abs(q.x),abs(q.y)))); }\n' +
    ' else if(d.x < -.5){ f = mix(c, vec3(.91,.45,.05), .6); vec2 g = abs(fract(q/.07)-.5)*.07;\n' +
    '  ink = max(.4*(1.-smoothstep(lw*.5, lw*.5+aa, min(g.x,g.y))), 1.-smoothstep(lw*1.6, lw*1.6+aa, d.w)); }\n' +
    ' else { float j = d.x, u = d.y, sp = d.z; bool leaf = mod(j,2.) > .5, fan = mod(j,4.) < .5 && sp >= .5; ink = 1.-smoothstep(lw, lw+aa, d.w);\n' +
    '  f = leaf ? c*1.08 : c*.94;\n' +
    '  if(leaf || fan){ float tt = leaf ? sp : (sp-.5)*2., Lr = (leaf ? .92 : .46)*L; vec2 P = vec2(u*wd, tt*Lr), a, b, e;\n' +
    '   if(fan){ a = vec2(.5,.22); b = vec2(.16,.84); e = vec2(.84,.84); } else if(mod(j,4.) < 1.5){ a = vec2(.5,.84); b = vec2(.2,.3); e = vec2(.8,.3); } else { a = vec2(.5,.16); b = vec2(.2,.7); e = vec2(.8,.7); }\n' +
    '   vec2 S = vec2(wd, Lr), m = (a+b+e)/3.; float d1 = sdT(P, a*S, b*S, e*S), d2 = sdT(P, (m+.46*(a-m))*S, (m+.46*(b-m))*S, (m+.46*(e-m))*S);\n' +
    '   if(d1 < 0.) f = mix(c, dPal(j*.5+pal+1.), .5); if(d2 < 0.) f = mix(c, dPal(j*.5+pal+3.), .78);\n' +
    '   ink = max(ink, max(.8*(1.-smoothstep(lw, lw+aa, abs(d1))), 1.-smoothstep(lw*1.5, lw*1.5+aa, abs(d2)))); }\n' +
    '  else { float g = .062; vec2 id = floor(q/g);\n' +   /* pebbles on a jittered grid, kept only where the whole stone fits its own fan */
    '   for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 k = id + vec2(x,y), h = vec2(h2(k), h2(k+7.3)), ce = (k + .25 + h*.5)*g; float rd = g*(.27+.13*h2(k+3.1)), dd = length(q-ce);\n' +
    '    if(dd < rd + lw + aa){ float w2, L2; vec4 e = dCell(ce, sw, w2, L2); if(e.x == j && (e.z < .5) == (sp < .5) && e.w > rd*1.2){\n' +
    '     if(dd < rd) f = mix(c*.82, dPal(j*.5+pal+2.), .4); ink = max(ink, .9*(1.-smoothstep(lw*.8, lw*.8+aa, abs(dd-rd)))); } } } } }\n' +
    ' return mix(f, mix(c*.3, uInk, .5), clamp(ink,0.,1.)*.9); }\n' +
    'void main(){ if(uHullOn>.5){ o=vec4(uInk,1.); return; }\n' +
    ' vec3 n = normalize(vN); vec3 c = vC.rgb * uTint; float emit = uBaked * vC.a;\n' +
    ' if(uTerr>0.){ float dist = distance(uEye,vW)*uTerr/3.; vec3 g0 = normalize(vN);\n' +
    '  vec2 q = (abs(g0.y) > .55 ? vW.xz : vec2(dot(vW.xz, normalize(vec2(-g0.z, g0.x)+1e-4)), vW.y*1.4)) * uTerr;\n' +   /* steep faces are textured side-on, so they do not streak */
    '  float oct = clamp(6.5 - log2(1.+dist*.4), 2., 6.);\n' +
    '  float e = .05, f0 = fbm(q,oct), fx = fbm(q+vec2(e,0),oct), fz = fbm(q+vec2(0,e),oct), amp = smoothstep(45.,3.,dist);\n' +
    '  float rg = 1.-abs(2.*vn2(q*5.3+3.1)-1.), fine = vn2(q*23.)*amp;\n' +   /* a ridged octave for crisp crests, and a speckle that only shows up close */
    '  n = normalize(n - vec3(fx-f0, 0., fz-f0)/e*amp*.13*uTerrP.z);\n' +
    '  float slope = 1.-g0.y; c *= .66 + .55*f0 + .18*(rg*rg-.4) + .22*(fine-.5*amp);\n' +
    '  vec3 rock = vec3(.6,.56,.52)*(.8+.22*sin(vW.y*26.*uTerr/3.+f0*8.)); c = mix(c, rock*mix(vec3(1.),c/max(.001,max(c.r,max(c.g,c.b))),.25), smoothstep(.22,.42,slope+(f0-.5)*.25)*uTerrP.x);\n' +
    '  c = mix(c, vec3(.96,.97,1.), smoothstep(uTerrP.y,uTerrP.y+.6,vW.y+(f0-.5)*1.2)*smoothstep(.5,.25,slope)); }\n' +
    ' if(uClay>0.){ vec3 q = vO*uClay; float e = .08;\n' +
    '  vec3 g = vec3(vn(q+vec3(e,0,0))-vn(q-vec3(e,0,0)), vn(q+vec3(0,e,0))-vn(q-vec3(0,e,0)), vn(q+vec3(0,0,e))-vn(q-vec3(0,0,e)));\n' +
    '  n = normalize(n - g*1.6); c *= .94 + .1*vn(q*.35); }\n' +
    ' if(uDood.z>0.){ vec3 src = uDood.w > .5 ? vO : vW, an = abs(normalize(cross(dFdx(src), dFdy(src))));\n' +   /* the true face normal, so squashed and stretched meshes still know which way is up */
    '  bool top = an.y >= max(an.x,an.z), face = uDoodO.z > 1.5 || (top && an.y > .5);\n' +
    '  vec2 P = ((top ? src.xz : (an.x > an.z ? src.zy : src.xy)) - uDoodO.xy)/uDood.x, id = floor(P+.5), q = (P-id)*2.;\n' +
    '  if(uDoodO.z < .5 && (id.x != 0. || id.y != 0.)) face = false;\n' +
    '  float px = length(fwidth(P))*2., fade = smoothstep(.12, .04, px);\n' +
    '  if(face && fade > 0.) c = mix(c, doodle(c, q, px, uDoodO.w + h2(id)*4., uDood.y*(1.-2.*mod(id.x+id.y,2.))), uDood.z*fade); }\n' +
    ' if(uUnlit<.5 && emit<.5){ float d = max(dot(n,uL),0.); float band = smoothstep(.05,.14,d)*.5 + smoothstep(.5,.62,d)*.24;\n' +
    '  vec3 V = normalize(uEye - vW); float rim = pow(1.-max(dot(n,V),0.),3.)*.32;\n' +
    '  vec3 H = normalize(uL+V); float spec = smoothstep(.93,.97,dot(n,H))*.18*uClay/(uClay+.001);\n' +
    '  float hemi = .5+.5*n.y; c = c*(.46 + .2*hemi + band) + rim*vec3(1.,.97,.9) + spec; }\n' +
    ' else if(emit>.5) c = c*1.15;\n' +
    ' if(uLamp.w>0. && uGlow<.5){ float dl = distance(vW, uLamp.xyz); c *= mix(.06, 1., smoothstep(uLamp.w, uLamp.w*.3, dl)); }\n' +
    ' float f = clamp((distance(uEye,vW)-uFogR.x)/(uFogR.y-uFogR.x),0.,1.); c = mix(c,uFog,f*f);\n' +
    ' o = vec4(c, uAlpha); }';
  KG.GL = function (gl) {
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; }
    var prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    var U = {}; ['uPV', 'uM', 'uHull', 'uL', 'uEye', 'uFog', 'uTint', 'uInk', 'uFogR', 'uUnlit', 'uAlpha', 'uHullOn', 'uClay', 'uBaked', 'uLamp', 'uGlow', 'uTerr', 'uTerrP', 'uDood', 'uDoodO'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    function drawG(g) { if (g.idx) gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, g.first * 2); else gl.drawArrays(gl.TRIANGLES, 0, g.n); }
    var R = {
      Mesh: Mesh,
      /* A clay pack from scripts/kiddo_art/build_art.py: <name>.json (index) + <name>.bin (20-byte
         vertices: f32 xyz, i8 normal, u8 rgba; then u16 indices). Resolves to {name: drawable}. */
      loadPack: function (url) {
        return Promise.all([fetch(url + '.json').then(function (r) { if (!r.ok) throw new Error(url); return r.json(); }),
          fetch(url + '.bin').then(function (r) { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })]).then(function (a) {
          var meta = a[0], buf = a[1], vao = gl.createVertexArray(); gl.bindVertexArray(vao);
          var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, meta.vertexBytes), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
          gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 12);
          gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
          var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, meta.vertexBytes, meta.indexBytes), gl.STATIC_DRAW);
          gl.bindVertexArray(null);
          var out = {}; Object.keys(meta.models).forEach(function (k) { var m = meta.models[k]; out[k] = { vao: vao, idx: true, first: m.first, count: m.count, min: m.min, max: m.max }; });
          return out;
        });
      },
      upload: function (m) {
        var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        [m.p, m.n, m.c].forEach(function (arr, i) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); });
        gl.bindVertexArray(null); return { vao: vao, n: m.p.length / 3 };
      },
      frame: function (o) { /* o: {w,h,eye,at,fov,sky,fog,fogR,light,pov} */
        o = adjust(o); if (KG.intro) o = KG.intro.pose(o);   /* the opening flyover, ending on the game's own view */
        gl.viewport(0, 0, o.w, o.h); var s = o.sky || [0.55, 0.8, 1];
        gl.clearColor(s[0], s[1], s[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(prog);
        var pv = M4.mul(M4.persp(o.fov || 1, o.w / o.h, 0.1, o.far || 400), M4.look(o.eye, o.at, [0, 1, 0]));
        gl.uniformMatrix4fv(U.uPV, false, pv); gl.uniform3fv(U.uEye, o.eye); gl.uniform3fv(U.uL, norm(o.light || [0.4, 0.8, 0.3]));
        var f = o.fog || s; gl.uniform3fv(U.uFog, f); gl.uniform2fv(U.uFogR, o.fogR || [40, 160]); gl.uniform3fv(U.uInk, o.ink || [0.06, 0.1, 0.17]);
        gl.uniform4fv(U.uLamp, o.lamp || [0, 0, 0, 0]);
        R.pv = pv; R.ipv = null; R.vw = o.w; R.vh = o.h;
      },
      draw: function (g, m, opt) {
        opt = opt || {};
        gl.uniformMatrix4fv(U.uM, false, m); gl.uniform3fv(U.uTint, opt.tint || [1, 1, 1]); gl.uniform1f(U.uUnlit, opt.unlit ? 1 : 0);
        gl.uniform1f(U.uAlpha, opt.alpha == null ? 1 : opt.alpha); gl.uniform1f(U.uClay, opt.clay == null ? (g.idx ? 9 : 0) : opt.clay); gl.uniform1f(U.uBaked, g.idx ? 1 : 0); gl.uniform1f(U.uGlow, opt.glow ? 1 : 0); var tr = opt.terrain; if (typeof tr === 'number') tr = { f: tr };
        gl.uniform1f(U.uTerr, tr ? tr.f : 0); if (tr) gl.uniform3f(U.uTerrP, tr.rock == null ? 0.8 : tr.rock, tr.snow == null ? 1e9 : tr.snow, tr.bump == null ? 1 : tr.bump);
        var dd = opt.doodle;   /* {size, swirl, k, obj, mode, at:[x,z], pal}: see Doodle mode in the shader */
        gl.uniform4f(U.uDood, dd ? dd.size || 4 : 1, dd ? (dd.swirl == null ? 0.3 : dd.swirl) : 0, dd ? (dd.k == null ? 1 : dd.k) : 0, dd && dd.obj ? 1 : 0);
        gl.uniform4f(U.uDoodO, dd && dd.at ? dd.at[0] : 0, dd && dd.at ? dd.at[1] : 0, dd ? (dd.mode == null ? 1 : dd.mode) : 0, dd && dd.pal || 0);
        if (opt.alpha != null && opt.alpha < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
        gl.bindVertexArray(g.vao); if (opt.noCull) gl.disable(gl.CULL_FACE);
        gl.uniform1f(U.uHullOn, 0); gl.uniform1f(U.uHull, 0); gl.cullFace(gl.BACK); if (!opt.hullOnly) drawG(g);
        if (opt.outline) { gl.uniform1f(U.uHullOn, 1); gl.uniform1f(U.uHull, opt.outline); gl.cullFace(gl.FRONT); drawG(g); gl.cullFace(gl.BACK); }
        if (opt.alpha != null && opt.alpha < 1) { gl.disable(gl.BLEND); gl.depthMask(true); }
        if (opt.noCull) gl.enable(gl.CULL_FACE);
      }
    };
    /* stock pieces every 3D game uses */
    var shadow = new Mesh(); for (var i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, b = (i + 1) / 24 * Math.PI * 2; shadow.tri([0, 0, 0], [Math.cos(b), 0, Math.sin(b)], [Math.cos(a), 0, Math.sin(a)], [0, 0, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]); }
    R.shadow = R.upload(shadow);
    R.sphere = R.upload(new Mesh().sphere(1, [1, 1, 1]));
    /* The Dive orb (dive/dive.js) in clay: one solid that breathes between an icosahedron and a
       dodecahedron, the dual pair. It is the intersection of 32 half-spaces; sliding the 20
       icosahedron planes out while the 12 dodecahedron planes slide in passes through the truncated
       and rectified shapes between. Built exactly here, at 25 steps of u, by intersecting the planes
       three at a time and keeping the corners that every plane allows. Each step has the icosahedron
       faces and the dodecahedron faces as separate meshes, so they take their own colors (in Dive a
       kids' page is Play green on the icosahedron, Kids yellow on the dodecahedron), plus a hull with
       round normals for the ink outline. R.gem(matrix, u, colA, colB, opt), u in 0..1, radius ~1. */
    var GEM = null, GEM_A = [0.24, 0.75, 0.48], GEM_B = [1, 0.82, 0.25];
    function gemBuild() {
      var PHI = (1 + Math.sqrt(5)) / 2, ICO = [], DOD = [], s, c, x, y, z;
      for (s = -1; s <= 1; s += 2) for (c = -1; c <= 1; c += 2) ICO.push([0, s, c * PHI], [s, c * PHI, 0], [c * PHI, 0, s]);
      for (x = -1; x <= 1; x += 2) for (y = -1; y <= 1; y += 2) for (z = -1; z <= 1; z += 2) DOD.push([x, y, z]);
      for (s = -1; s <= 1; s += 2) for (c = -1; c <= 1; c += 2) { var b0 = s / PHI, c0 = c * PHI; DOD.push([0, b0, c0], [b0, c0, 0], [c0, 0, b0]); }
      ICO = ICO.map(norm); DOD = DOD.map(norm);
      function dot(p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; }
      var steps = [];
      for (var st = 0; st <= 24; st++) {
        var u = st / 24, da = 0.7947 + (1.09 - 0.7947) * u, db = 1.0 + (0.86 - 1.0) * u;
        var PL = DOD.map(function (n) { return { n: n, d: da, k: 0, p: [] }; }).concat(ICO.map(function (n) { return { n: n, d: db, k: 1, p: [] }; }));
        for (var i = 0; i < 32; i++) for (var j = i + 1; j < 32; j++) {
          for (var k = j + 1; k < 32; k++) {
            var A = PL[i], B = PL[j], C = PL[k], bc = cross(B.n, C.n), det = dot(A.n, bc); if (Math.abs(det) < 1e-9) continue;
            var ca = cross(C.n, A.n), ab = cross(A.n, B.n), q = [0, 1, 2].map(function (e) { return (A.d * bc[e] + B.d * ca[e] + C.d * ab[e]) / det; });
            var ok = true; for (var m = 0; m < 32 && ok; m++) if (dot(PL[m].n, q) > PL[m].d + 1e-6) ok = false;
            if (!ok) continue;
            [A, B, C].forEach(function (P) { if (!P.p.some(function (r) { return Math.abs(r[0] - q[0]) + Math.abs(r[1] - q[1]) + Math.abs(r[2] - q[2]) < 1e-5; })) P.p.push(q); });
          }
        }
        var mA = new Mesh(), mB = new Mesh(), mH = new Mesh();
        PL.forEach(function (P) {
          if (P.p.length < 3) return;
          var c = [0, 0, 0]; P.p.forEach(function (q) { c[0] += q[0] / P.p.length; c[1] += q[1] / P.p.length; c[2] += q[2] / P.p.length; });
          var e1 = norm([P.p[0][0] - c[0], P.p[0][1] - c[1], P.p[0][2] - c[2]]), e2 = cross(P.n, e1);
          var o = P.p.slice().sort(function (p, q) { var a1 = Math.atan2(dot([p[0] - c[0], p[1] - c[1], p[2] - c[2]], e2), dot([p[0] - c[0], p[1] - c[1], p[2] - c[2]], e1)), a2 = Math.atan2(dot([q[0] - c[0], q[1] - c[1], q[2] - c[2]], e2), dot([q[0] - c[0], q[1] - c[1], q[2] - c[2]], e1)); return a1 - a2; });
          var tgt = P.k ? mB : mA;
          for (var t = 1; t < o.length - 1; t++) {
            tgt.tri(o[0], o[t], o[t + 1], [1, 1, 1], P.n, P.n, P.n);
            mH.tri(o[0], o[t], o[t + 1], [1, 1, 1], norm(o[0]), norm(o[t]), norm(o[t + 1]));
          }
        });
        steps.push({ a: mA.p.length ? R.upload(mA) : null, b: mB.p.length ? R.upload(mB) : null, h: R.upload(mH) });
      }
      return steps;
    }
    R.gem = function (m, u, colA, colB, opt) {
      if (!GEM) GEM = gemBuild();
      opt = opt || {}; var g = GEM[Math.round(Math.max(0, Math.min(1, u)) * 24)], base = { clay: opt.clay == null ? 2.5 : opt.clay, glow: opt.glow, unlit: opt.unlit, alpha: opt.alpha };
      if (opt.outline !== 0) R.draw(g.h, m, { outline: opt.outline || 0.035, hullOnly: true });
      if (g.a) R.draw(g.a, m, Object.assign({ tint: colA || GEM_A }, base));
      if (g.b) R.draw(g.b, m, Object.assign({ tint: colB || GEM_B }, base));
    };
    /* the breath every gem shares: u from 0 to 1 and back, offset per gem */
    R.gemU = function (t, ph) { return 0.5 - 0.5 * Math.cos(t * 0.9 + (ph || 0)); };
    /* screen <-> world. px, py in canvas pixels (CSS px x dpr / view scale handled by caller via fractions). */
    R.ray = function (fx, fy) { /* fx, fy in 0..1 across the canvas */
      if (!R.ipv) R.ipv = M4.inv(R.pv);
      var nx = fx * 2 - 1, ny = 1 - fy * 2, m = R.ipv;
      function un(z) { var x = m[0] * nx + m[4] * ny + m[8] * z + m[12], y = m[1] * nx + m[5] * ny + m[9] * z + m[13], zz = m[2] * nx + m[6] * ny + m[10] * z + m[14], w = m[3] * nx + m[7] * ny + m[11] * z + m[15]; return [x / w, y / w, zz / w]; }
      var a = un(-1), b = un(1); return { o: a, d: norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]) };
    };
    R.onPlaneZ = function (fx, fy, z0) { var r = R.ray(fx, fy), t = (z0 - r.o[2]) / (r.d[2] || 1e-9); return [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t]; };
    R.onPlaneY = function (fx, fy, y0) { var r = R.ray(fx, fy), t = (y0 - r.o[1]) / (r.d[1] || 1e-9); return [r.o[0] + r.d[0] * t, r.o[2] + r.d[2] * t]; };
    R.project = function (p) { var m = R.pv, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      return [(x / w + 1) / 2, (1 - y / w) / 2, w]; };
    R.blob = function (x, y, z, r, a) { R.draw(R.shadow, M4.trs(x, y + 0.03, z, 0, r, 1, r), { unlit: true, alpha: a == null ? 0.28 : a, tint: [1, 1, 1] }); };
    return R;
  };
})();
