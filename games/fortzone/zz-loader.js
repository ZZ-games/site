/* ZZ Loader v3 - minimal cinematic loading screen for ZZ Games (canvas, works in Safari/iPad + Chrome).
 * Auto:   first thing in the page -> script tag with src="zz-loader.js"
 * Manual: script tag with src="zz-loader.js" data-manual ; ZZLoader.progress(0..1); ZZLoader.done();
 * Options: data-manual, data-min="2600", data-respect-reduced-motion
 */
(function () {
  if (window.ZZLoader) return;
  var me = document.currentScript;
  var manual = !!(me && me.hasAttribute('data-manual'));
  var minTime = (+(me && me.getAttribute('data-min')) || 2600) / 1000;
  var reduce = !!(me && me.hasAttribute('data-respect-reduced-motion') && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var WHITE = '#eef3ff', BLUE = '#3d7bff', BLUE2 = '#7fb0ff';
  var T_Z1 = 0.35, T_Z2 = 1.15, FLY = 0.2, SKEW = 0.22;
  var CUT = 0.16, STOP = 0.12, OPEN = 0.75;

  var cv, ctx, scene, sctx, W, H, D, raf, t0, last;
  var p, real, finishing, exitAt, readyAt;
  var rings, shake, hit;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function easeInCubic(x) { return x * x * x; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function resize() {
    D = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
    cv.width = scene.width = Math.round(W * D); cv.height = scene.height = Math.round(H * D);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  function layout() { var s = Math.min(H * 0.3, W * 0.24, 260); return { s: s, gap: s * 0.9, cx: W / 2, cy: H * 0.46 }; }

  var ZP = [[0, 0], [1, 0], [1, 0.2], [0.44, 0.8], [1, 0.8], [1, 1], [0, 1], [0, 0.8], [0.56, 0.2], [0, 0.2]];
  function zPath(c, x, y, s) {
    var w = s * 0.82, k = SKEW * s;
    c.beginPath();
    for (var i = 0; i < ZP.length; i++) {
      var px = x - w / 2 + ZP[i][0] * w + k * (0.5 - ZP[i][1]), py = y - s / 2 + ZP[i][1] * s;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath();
  }
  function impact(x, y, color, big) {
    shake = big ? 7 : 5;
    rings.push({ x: x, y: y, r: layout().s * 0.55, life: 0.5, max: 0.5, c: color });
  }

  function drawZ(c, t, start, x, y, s, color, dir, idx) {
    var k = (t - start) / FLY; if (k < 0) return;
    var land = k >= 1;
    if (land && !hit[idx]) { hit[idx] = 1; if (!reduce) impact(x, y, idx ? BLUE2 : '#cfe0ff', idx === 1); }
    var fromX = dir * (W / 2 + s * 1.5), px = land ? x : x + fromX * (1 - easeInCubic(k));
    var since = t - start - FLY, sq = land ? Math.max(0, 1 - since / 0.25) : 0;
    var sxs = 1 + sq * 0.08 * Math.cos(since * 30), sys = 1 - sq * 0.06 * Math.cos(since * 30);
    if (!land) {
      for (var gi = 3; gi >= 1; gi--) {
        var gk = Math.max(0, k - gi * 0.07), gx = x + fromX * (1 - easeInCubic(gk));
        c.globalAlpha = 0.08 * (4 - gi) / 3; c.fillStyle = color; zPath(c, gx, y, s); c.fill();
      }
      c.globalAlpha = 1;
    }
    c.save(); c.translate(px, y); c.scale(sxs, sys); c.translate(-px, -y);
    c.shadowColor = idx ? BLUE : 'rgba(160,190,255,0.9)'; c.shadowBlur = land ? 14 : 6;
    c.fillStyle = color; zPath(c, px, y, s); c.fill();
    c.shadowBlur = 0;
    c.restore();
  }

  function drawScene(t) {
    var c = sctx, L = layout();
    c.setTransform(D, 0, 0, D, 0, 0);
    var g = c.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#0b1328'); g.addColorStop(0.5, '#05080f'); g.addColorStop(1, '#030409');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); if (shake > 0) c.translate(rnd(-shake, shake), rnd(-shake, shake));
    var x1 = L.cx - L.gap / 2, x2 = L.cx + L.gap / 2;
    drawZ(c, t, T_Z1, x1, L.cy, L.s, WHITE, -1, 0);
    drawZ(c, t, T_Z2, x2, L.cy, L.s, BLUE, 1, 1);
    c.restore();
    var ba = clamp((t - (T_Z2 + FLY + 0.25)) / 0.4, 0, 1);
    if (ba > 0) {
      var bw = Math.min(L.gap * 1.4, W * 0.5), bx = L.cx - bw / 2, by = L.cy + L.s * 0.5 + 44, fw = bw * p;
      c.globalAlpha = ba;
      c.fillStyle = 'rgba(238,243,255,0.07)'; c.fillRect(bx, by, bw, 2);
      var bg2 = c.createLinearGradient(bx, 0, bx + bw, 0); bg2.addColorStop(0, '#2a5bd8'); bg2.addColorStop(1, BLUE2);
      c.fillStyle = bg2; c.fillRect(bx, by, fw, 2);
      c.font = '500 11px ui-monospace, Menlo, Consolas, monospace'; c.textBaseline = 'top';
      c.fillStyle = 'rgba(238,243,255,0.4)'; c.textAlign = 'center'; c.fillText(Math.round(p * 100) + '%', bx + bw / 2, by + 14);
      c.globalAlpha = 1;
    }
  }

  function stepFx(dt) {
    shake = Math.max(0, shake - dt * 70);
    for (var j = rings.length - 1; j >= 0; j--) { var r = rings[j]; r.life -= dt; r.r += dt * 420; if (r.life <= 0) rings.splice(j, 1); }
  }
  function drawFx(c) {
    c.setTransform(D, 0, 0, D, 0, 0); c.globalCompositeOperation = 'lighter';
    for (var j = 0; j < rings.length; j++) { var r = rings[j], a = r.life / r.max; c.strokeStyle = r.c; c.lineWidth = 1 + a * 1.5; c.globalAlpha = a * 0.6; c.beginPath(); c.arc(r.x, r.y, r.r, 0, Math.PI * 2); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  function drawExit(c, e) {
    var L = layout(), dx = H * 0.24, ax = L.cx + dx / 2, ay = -20, bx = L.cx - dx / 2, by = H + 20;
    var k = clamp(e / CUT, 0, 1), open = easeInCubic(clamp((e - CUT - STOP) / OPEN, 0, 1));
    var nx = by - ay, ny = -(bx - ax), nl = Math.sqrt(nx * nx + ny * ny); nx /= nl; ny /= nl;
    var o = e < CUT ? 0 : 3 + open * Math.max(W, H) * 0.9;
    var ex = (ax - bx) * 3, ey = (ay - by) * 3;
    for (var sd = -1; sd <= 1; sd += 2) {
      c.save(); c.setTransform(D, 0, 0, D, 0, 0);
      c.translate(nx * o * sd, ny * o * sd + sd * o * 0.08);
      c.beginPath(); c.moveTo(ax + ex, ay + ey); c.lineTo(bx - ex, by - ey);
      c.lineTo(sd < 0 ? -W * 3 : W * 4, by - ey); c.lineTo(sd < 0 ? -W * 3 : W * 4, ay + ey); c.closePath(); c.clip();
      c.drawImage(scene, 0, 0, W, H);
      if (e > CUT) {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(1 - (e - CUT) / 0.8, 0, 1);
        c.strokeStyle = sd < 0 ? '#cfe0ff' : BLUE2; c.lineWidth = 1.5; c.shadowColor = BLUE; c.shadowBlur = 8;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      }
      c.restore();
    }
    if (e < CUT + STOP + 0.2) {
      var tipX = ax + (bx - ax) * k, tipY = ay + (by - ay) * k, fade = clamp(1 - (e - CUT - STOP) / 0.2, 0, 1);
      c.save(); c.setTransform(D, 0, 0, D, 0, 0); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      c.strokeStyle = BLUE; c.lineWidth = 6; c.globalAlpha = fade * 0.5; c.shadowColor = BLUE; c.shadowBlur = 14; c.beginPath(); c.moveTo(ax, ay); c.lineTo(tipX, tipY); c.stroke();
      c.globalAlpha = fade; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.shadowBlur = 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(tipX, tipY); c.stroke();
      c.restore();
    }
    drawFx(c);
    return e > CUT + STOP + OPEN + 0.1;
  }

  function frame(now) {
    if (!cv) return;
    var t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!real && !finishing) p += (0.9 - p) * 0.01;
    stepFx(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    if (exitAt < 0) {
      drawScene(t); ctx.drawImage(scene, 0, 0); drawFx(ctx);
      if (finishing && t >= readyAt) { exitAt = t; shake = 0; drawScene(t); cv.style.pointerEvents = 'none'; }
    } else if (drawExit(ctx, t - exitAt)) { remove(); return; }
    raf = requestAnimationFrame(frame);
  }
  function remove() {
    cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
    if (cv && cv.parentNode) cv.parentNode.removeChild(cv); cv = null;
  }
  function show() {
    if (cv) return;
    cv = document.createElement('canvas'); scene = document.createElement('canvas');
    cv.setAttribute('aria-label', 'Loading'); cv.setAttribute('role', 'progressbar');
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;display:block;touch-action:none';
    ctx = cv.getContext('2d'); sctx = scene.getContext('2d');
    (document.body || document.documentElement).appendChild(cv);
    rings = []; hit = [0, 0]; shake = 0; p = 0; real = false; finishing = false; exitAt = -1; readyAt = 1e9;
    if (reduce) { T_Z1 = -1; T_Z2 = -1; }
    window.addEventListener('resize', resize); resize();
    t0 = last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function done() {
    if (!cv || finishing) return;
    finishing = true; real = true; p = 1;
    var t = (performance.now() - t0) / 1000;
    readyAt = Math.max(t + 0.25, minTime);
    if (reduce) {
      var wait = Math.max(0, (readyAt - t) * 1000), el = cv; readyAt = 1e9;
      setTimeout(function () { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; }, wait);
      setTimeout(remove, wait + 450);
    }
  }
  window.ZZLoader = { show: show, progress: function (v) { real = true; p = Math.max(p, clamp(v, 0, 1)); }, done: done };
  show();
  if (!manual) { if (document.readyState === 'complete') done(); else window.addEventListener('load', done); }
})();
