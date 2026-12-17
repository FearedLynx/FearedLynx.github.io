// One big 3D wireframe behind the whole page, on a fixed canvas under the content.
// It turns only when the mouse moves, and stays as it was left. Nothing moves on its own, and
// when nothing is moving the script does no work. With reduced motion, and on touch screens,
// it is a still drawing.
(function () {
  var canvas = document.querySelector(".backdrop");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var root = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---- The dials ----
  var TURN = { across: 2.4, down: 1.5 };   // how far it turns (radians) for a mouse trip across / down the window
  var EASE = 0.09;                         // how quickly it follows the mouse (0-1, higher = snappier)
  var REST = { x: -0.35, y: 0.6 };         // the pose it has before the mouse has moved
  var FRONT = [0.16, 0.58];                // opacity of the lines on the near side: weakest, strongest
  var BACK = [0.07, 0.23];                 // opacity of the lines on the far side: weakest, strongest

  var W = 0, H = 0, running = false;
  var col = { accent: [229, 72, 45], grey: [102, 102, 95] };
  var rx = REST.x, ry = REST.y, wantX = rx, wantY = ry;

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function hex(v, fallback) {
    var m = /^#([0-9a-f]{6})$/i.exec((v || "").trim());
    return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : fallback;
  }

  // ---- The shape: an icosahedron with every face split in four, pushed out to a sphere ----
  var t = (1 + Math.sqrt(5)) / 2;
  var verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  var faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
               [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  function unit(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function key(a, b) { return a < b ? a + "_" + b : b + "_" + a; }
  verts = verts.map(unit);
  var mids = {}, edgeSet = {};
  function mid(a, b) {
    var k = key(a, b);
    if (!(k in mids)) { verts.push(unit([verts[a][0] + verts[b][0], verts[a][1] + verts[b][1], verts[a][2] + verts[b][2]])); mids[k] = verts.length - 1; }
    return mids[k];
  }
  faces.forEach(function (f) {
    var a = mid(f[0], f[1]), b = mid(f[1], f[2]), c = mid(f[2], f[0]);
    [[f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c]].forEach(function (g) {
      edgeSet[key(g[0], g[1])] = [g[0], g[1]]; edgeSet[key(g[1], g[2])] = [g[1], g[2]]; edgeSet[key(g[2], g[0])] = [g[2], g[0]];
    });
  });
  var edges = Object.keys(edgeSet).map(function (k) { return edgeSet[k]; });

  // ---- Drawing ----
  function frame() {
    running = false;
    rx += (wantX - rx) * EASE; ry += (wantY - ry) * EASE;
    var narrow = W < 700;
    var R = narrow ? W * 0.42 : Math.min(H * 0.42, W * 0.28);
    var cx = narrow ? W * 0.78 : Math.max(W * 0.74, W - R * 1.05), cy = narrow ? H * 0.62 : H * 0.5 + 20;
    var dim = narrow ? 0.6 : 1;
    var sx = Math.sin(rx), cxr = Math.cos(rx), sy = Math.sin(ry), cyr = Math.cos(ry);
    var p = verts.map(function (v) {
      var x = v[0] * cyr + v[2] * sy, z = -v[0] * sy + v[2] * cyr, y = v[1] * cxr - z * sx;
      z = v[1] * sx + z * cxr;
      var s = 3.2 / (3.2 - z);                               // a little perspective
      return [cx + x * R * s, cy + y * R * s, z];
    });
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    edges.forEach(function (e) {
      var a = p[e[0]], b = p[e[1]], near = ((a[2] + b[2]) / 2 + 1) / 2;   // 0 = far side, 1 = near side
      ctx.strokeStyle = near > 0.62
        ? rgba(col.accent, dim * (FRONT[0] + (FRONT[1] - FRONT[0]) * (near - 0.62) / 0.38))
        : rgba(col.grey, dim * (BACK[0] + (BACK[1] - BACK[0]) * near / 0.62));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    });
    p.forEach(function (v) {
      if (v[2] < 0.25) return;
      ctx.fillStyle = rgba(col.accent, dim * (0.25 + 0.5 * v[2]));
      ctx.beginPath(); ctx.arc(v[0], v[1], 1.2 + 1.2 * v[2], 0, 6.2832); ctx.fill();
    });
    if (Math.abs(wantX - rx) + Math.abs(wantY - ry) > 0.002) loop();   // otherwise stop until the mouse moves again
  }
  function loop() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function readTheme() {
    var css = getComputedStyle(root);
    col.accent = hex(css.getPropertyValue("--line"), col.accent);
    col.grey = hex(css.getPropertyValue("--muted"), col.grey);
    loop();
  }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    loop();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || still.matches) return;
    wantY = REST.y + (e.clientX / W - 0.5) * TURN.across;
    wantX = REST.x + (e.clientY / H - 0.5) * TURN.down;
    loop();
  }, { passive: true });
  new MutationObserver(readTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  readTheme();
  resize();
})();
