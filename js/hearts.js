/* Motor de corazones: capa trasera (ambiente) + capa delantera (destellos, ráfagas y estela) */
(function () {
  'use strict';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#ff3355', '#e0243f', '#ff6b86', '#b3122b', '#ffb3c1', '#d9b46c', '#c1121f'];
  const sprites = {};

  function sprite(color) {
    if (sprites[color]) return sprites[color];
    const s = 96, c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d');
    x.translate(s / 2, s / 2 + 3);
    x.scale(2.3, 2.3);
    x.shadowColor = color; x.shadowBlur = 12;
    x.fillStyle = color;
    const path = () => {
      x.beginPath();
      x.moveTo(0, 12);
      x.bezierCurveTo(-22, -4, -14, -20, 0, -9);
      x.bezierCurveTo(14, -20, 22, -4, 0, 12);
      x.closePath();
    };
    path(); x.fill();
    x.shadowBlur = 0;
    x.globalCompositeOperation = 'source-atop';
    const g = x.createRadialGradient(-6, -8, 1, 0, 0, 20);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,.25)');
    x.fillStyle = g; path(); x.fill();
    return (sprites[color] = c);
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];

  function Layer(id) {
    const cv = document.getElementById(id);
    this.cv = cv; this.ctx = cv.getContext('2d'); this.items = [];
    this.dpr = 1; this.w = 0; this.h = 0;
  }
  Layer.prototype.resize = function () {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = innerWidth; this.h = innerHeight;
    this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  const back = new Layer('hearts-back');
  const front = new Layer('hearts-front');
  const pointer = { x: -999, y: -999, on: false };
  let last = performance.now(), trailT = 0;

  function makeFloat(layer, fromBottom, depth) {
    const d = depth; // 0 lejos … 1 cerca
    return {
      kind: 'float',
      x: rnd(0, layer.w), y: fromBottom ? layer.h + rnd(20, 120) : rnd(0, layer.h),
      size: rnd(12, 26) + d * 40,
      vy: rnd(14, 30) + d * 38,
      sway: rnd(10, 40), freq: rnd(.3, .9), ph: rnd(0, 6.28),
      rot: rnd(-.5, .5), vr: rnd(-.4, .4),
      a: rnd(.18, .4) + d * .3, color: pick(COLORS), t: 0, push: 0, pushY: 0
    };
  }
  function makeSpark(layer) {
    return { kind: 'spark', x: rnd(0, layer.w), y: rnd(0, layer.h), r: rnd(.8, 2.2), ph: rnd(0, 6.28), sp: rnd(1, 3) };
  }

  function populate() {
    const area = innerWidth * innerHeight;
    const n = reduce ? 10 : Math.max(18, Math.min(58, Math.round(area / 24000)));
    back.items = [];
    for (let i = 0; i < n; i++) back.items.push(makeFloat(back, false, Math.random() * Math.random()));
    for (let i = 0; i < (reduce ? 8 : 36); i++) back.items.push(makeSpark(back));
    front.items = [];
    const nf = reduce ? 0 : Math.max(4, Math.min(12, Math.round(area / 110000)));
    for (let i = 0; i < nf; i++) {
      const f = makeFloat(front, false, .1);
      f.size = rnd(10, 18); f.a = rnd(.25, .45); f.vy = rnd(30, 60);
      front.items.push(f);
    }
  }

  function drawStar(ctx, x, y, r, a) {
    ctx.globalAlpha = a; ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 ? r * .35 : r * 2.2, ang = i * Math.PI / 4;
      ctx.lineTo(x + Math.cos(ang) * rad * (i % 4 ? .6 : 1), y + Math.sin(ang) * rad * (i % 4 ? .6 : 1));
    }
    ctx.closePath(); ctx.fill();
  }

  function step(layer, dt, now) {
    const ctx = layer.ctx;
    ctx.clearRect(0, 0, layer.w, layer.h);
    const arr = layer.items;
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      if (p.kind === 'spark') {
        const a = .25 + .75 * Math.abs(Math.sin(now / 1000 * p.sp + p.ph));
        drawStar(ctx, p.x, p.y, p.r, a * .7);
        continue;
      }
      p.t += dt;
      if (p.kind === 'float') {
        p.y -= p.vy * dt;
        p.rot += p.vr * dt * .3;
        let px = p.x + Math.sin(p.t * p.freq + p.ph) * p.sway;
        // los corazones huyen suavemente del dedo / cursor
        const dx = px - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
        if (pointer.on && d2 < 16000) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / 126) * 220 * dt;
          p.push += dx / d * f; p.pushY += dy / d * f;
        }
        p.push *= .94; p.pushY *= .94;
        px += p.push; const py = p.y + p.pushY;
        if (p.y < -p.size * 2) { Object.assign(p, makeFloat(layer, true, p.size > 40 ? .6 : Math.random() * .5)); if (layer === front) { p.size = rnd(10, 18); p.a = rnd(.25, .45); p.vy = rnd(30, 60); } }
        ctx.globalAlpha = p.a * Math.min(1, p.t * 1.2);
        ctx.save(); ctx.translate(px, py); ctx.rotate(p.rot);
        ctx.drawImage(sprite(p.color), -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      } else { // partícula (ráfaga o estela)
        p.life -= dt;
        if (p.life <= 0) { arr.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const k = p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 1.6) * p.a;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        const s = p.size * (p.shrink ? (.4 + .6 * k) : 1);
        if (p.gold) { ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(0, 0, s / 5, 0, 6.28); ctx.fill(); }
        else ctx.drawImage(sprite(p.color), -s / 2, -s / 2, s, s);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!document.hidden) { step(back, dt, now); step(front, dt, now); }
    requestAnimationFrame(loop);
  }

  function burst(x, y, n) {
    n = reduce ? Math.min(n || 24, 8) : (n || 24);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), v = rnd(120, 420), gold = Math.random() < .25;
      front.items.push({
        kind: 'part', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, g: 380,
        size: rnd(14, 34), rot: rnd(-1, 1), vr: rnd(-3, 3), a: 1, gold,
        color: pick(COLORS), life: rnd(1.1, 2.1), max: 2.1, shrink: true
      });
    }
  }
  function trail(x, y) {
    front.items.push({
      kind: 'part', x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-20, 20), vy: rnd(-60, -20), g: -10,
      size: rnd(10, 18), rot: rnd(-.6, .6), vr: rnd(-1, 1), a: .85, gold: false,
      color: pick(COLORS), life: .9, max: .9, shrink: true
    });
  }

  function onMove(e) {
    const t = e.touches ? e.touches[0] : e;
    if (!t) return;
    pointer.x = t.clientX; pointer.y = t.clientY; pointer.on = true;
    const now = performance.now();
    if (!reduce && now - trailT > 55) { trailT = now; trail(t.clientX, t.clientY); }
  }
  function onLeave() { pointer.on = false; pointer.x = pointer.y = -999; }

  function init() {
    back.resize(); front.resize(); populate();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { back.resize(); front.resize(); populate(); }, 150); });
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('touchmove', onMove, { passive: true });
    addEventListener('touchstart', e => { const t = e.touches[0]; if (t) { pointer.x = t.clientX; pointer.y = t.clientY; pointer.on = true; } }, { passive: true });
    addEventListener('touchend', onLeave, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    // toque suave en cualquier lugar vacío = pequeña lluvia de corazones
    addEventListener('pointerdown', e => { if (!e.target.closest('button,input,a,.letter')) burst(e.clientX, e.clientY, 10); }, { passive: true });
    requestAnimationFrame(t => { last = t; loop(t); });
  }

  window.Hearts = { burst, init };
  init();
})();
