/* Hai lớp canvas: bầu trời (sao, đốm sáng xa) phía sau và hiệu ứng (cánh hoa, tia lửa, khói, pháo hoa) phía trước. */
(function () {
  'use strict';

  var skyC = document.getElementById('sky'), fxC = document.getElementById('fx');
  var sky = skyC.getContext('2d'), fx = fxC.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var small = Math.min(window.innerWidth, window.innerHeight) < 600;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SILK = ['#f28c28', '#f6c445', '#e23d2e', '#9a4fc4', '#a9c6ec', '#fff6ea', '#f2c6d8'];

  var stars = [], bokeh = [], bokehSprites = {};
  var petals = [], petalSprites = [], petalsOn = false, petalDebt = 0, petalAlpha = 0;
  var sparks = [], rockets = [], puffs = [], flashes = [], puffSprite = null;
  var fireOn = false, fireClock = 0, fireNext = 0, fireCount = 0, onBoom = null;
  var fxDirty = false;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  /* ---------- kích thước ---------- */
  function resize(force) {
    var w = skyC.clientWidth || window.innerWidth, h = skyC.clientHeight || window.innerHeight;
    // thanh địa chỉ trên điện thoại co giãn liên tục: chỉ dựng lại khi đổi thật sự
    if (!force && w === W && Math.abs(h - H) < 140) return;
    W = w; H = h;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    [skyC, fxC].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    sky.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedSky();
  }

  /* ---------- sao và đốm sáng ---------- */
  function disc(color) {
    if (bokehSprites[color]) return bokehSprites[color];
    var c = document.createElement('canvas'), S = 160; c.width = c.height = S;
    var g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, hexA(color, .42)); gr.addColorStop(.78, hexA(color, .5)); gr.addColorStop(.9, hexA(color, .72)); gr.addColorStop(1, hexA(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    return (bokehSprites[color] = c);
  }
  function hexA(h, a) {
    var n = parseInt(h.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function seedSky() {
    var i, n = Math.round((W * H) / (small ? 5200 : 7600));
    stars = [];
    for (i = 0; i < n; i++) {
      stars.push({ x: Math.random(), y: Math.random(), r: rand(.6, 1.7), a: rand(.25, .95), sp: rand(.5, 2.2), ph: rand(0, 6.28), d: rand(.02, .09) });
    }
    bokeh = [];
    n = small ? 9 : 15;
    for (i = 0; i < n; i++) {
      bokeh.push({ x: Math.random(), y: Math.random(), r: rand(.05, .14) * Math.min(W, H) + 14, a: rand(.1, .3), c: pick(SILK.slice(0, 5)), d: rand(.12, .4), ph: rand(0, 6.28), sp: rand(.1, .3) });
    }
  }
  function drawSky(t, night, glow, scrollY) {
    sky.clearRect(0, 0, W, H);
    if (night < .01) return;
    var i, s, y;
    sky.fillStyle = '#fff6ea';
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      y = ((s.y * H - scrollY * s.d) % H + H) % H;
      sky.globalAlpha = s.a * (still ? .8 : .45 + .55 * Math.sin(t * s.sp + s.ph) * Math.sin(t * s.sp + s.ph));
      sky.beginPath(); sky.arc(s.x * W, y, s.r, 0, 6.2832); sky.fill();
    }
    if (glow > .01) {
      sky.globalCompositeOperation = 'lighter';
      for (i = 0; i < bokeh.length; i++) {
        s = bokeh[i];
        var span = H + s.r * 2;
        y = ((s.y * span - scrollY * s.d) % span + span) % span - s.r;
        var x = s.x * W + Math.sin(t * s.sp + s.ph) * 18;
        sky.globalAlpha = s.a * glow * (.75 + .25 * Math.sin(t * s.sp * 2.3 + s.ph));
        sky.drawImage(disc(s.c), x - s.r, y - s.r, s.r * 2, s.r * 2);
      }
      sky.globalCompositeOperation = 'source-over';
    }
    sky.globalAlpha = 1;
  }

  /* ---------- cánh cẩm tú cầu ---------- */
  function floret(base, light) {
    var c = document.createElement('canvas'), S = 56; c.width = c.height = S * 2;
    var g = c.getContext('2d'); g.scale(2, 2); g.translate(S / 2, S / 2);
    for (var i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      var gr = g.createRadialGradient(0, -4, 1, 0, -12, 15);
      gr.addColorStop(0, light); gr.addColorStop(1, base);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(0, -2); g.bezierCurveTo(13, -6, 12, -24, 0, -25); g.bezierCurveTo(-12, -24, -13, -6, 0, -2);
      g.fill();
    }
    g.fillStyle = 'rgba(255,253,244,.95)'; g.beginPath(); g.arc(0, 0, 2.4, 0, 6.2832); g.fill();
    return c;
  }
  function spawnPetal(anywhere) {
    var z = rand(.45, 1.15);
    petals.push({
      x: rand(-.05, 1.05) * W, y: anywhere ? rand(0, H) : -40,
      vx: rand(-14, 14), vy: rand(52, 108) * z, z: z,
      rot: rand(0, 6.28), vr: rand(-1.4, 1.4), flip: rand(0, 6.28), vf: rand(.8, 2.6),
      sway: rand(.6, 1.5), ph: rand(0, 6.28), s: pick(petalSprites)
    });
  }
  function setPetals(on) { petalsOn = !!on && !still; }

  /* ---------- tia lửa, khói, pháo hoa ---------- */
  function spark(x, y, vx, vy, life, c, w, g, drag, tw) {
    sparks.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, c: c, w: w, g: g, drag: drag, tw: tw ? rand(0, 6.28) : -1, tr: [x, y, x, y, x, y, x, y, x, y, x, y] });
  }
  function sparksAt(x, y, color, n, speed) {
    if (still) return;
    n = n || 10; speed = speed || 170;
    for (var i = 0; i < n; i++) {
      var a = rand(0, 6.28), v = rand(.3, 1) * speed;
      spark(x, y, Math.cos(a) * v, Math.sin(a) * v - speed * .25, rand(.4, .9), color, rand(1, 2), 120, .9, false);
    }
  }
  function smokeAt(x, y) {
    if (still) return;
    for (var i = 0; i < 7; i++) {
      puffs.push({ x: x + rand(-2, 2), y: y, vx: rand(-9, 9), vy: rand(-46, -24), r: rand(5, 9), life: rand(1.3, 2.3), max: 2.3, ph: rand(0, 6.28), delay: i * .09 });
    }
  }
  function puff() {
    if (puffSprite) return puffSprite;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,246,234,.5)'); gr.addColorStop(1, 'rgba(255,246,234,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (puffSprite = c);
  }

  function launch() {
    // màn hình rộng: phần lớn pháo nổ hai bên để không che lời chúc ở giữa
    var x = (W > 700 && Math.random() < .72 ? (Math.random() < .5 ? rand(.07, .3) : rand(.7, .93)) : rand(.14, .86)) * W;
    var ty = rand(.1, .42) * H;
    rockets.push({ x: x, y: H + 10, px: x, py: H + 10, vx: rand(-30, 30), ty: ty, vy: -rand(.95, 1.2) * Math.sqrt(2 * 520 * (H - ty)), c: pick(SILK) });
  }
  function burst(x, y) {
    var kind = Math.random(), n = small ? 58 : 110, i, a, v;
    var c1 = pick(SILK), c2 = pick(SILK);
    var power = rand(.36, .52) * Math.min(W, H);
    if (kind < .3) {                    // liễu rủ vàng, lấp lánh khi tàn
      for (i = 0; i < n; i++) {
        a = rand(0, 6.28); v = rand(.25, 1) * power * .8;
        spark(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(1.4, 2.3), i % 3 ? '#f6c445' : '#fff6ea', 1.5, 95, .975, true);
      }
    } else if (kind < .55) {            // vòng tròn hai lớp
      for (i = 0; i < n; i++) {
        a = (i / n) * 6.2832; v = power * (i % 2 ? 1 : .55);
        spark(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(1, 1.4), i % 2 ? c1 : c2, 2.2, 70, .965, false);
      }
    } else {                            // cầu hoa
      for (i = 0; i < n; i++) {
        a = rand(0, 6.28); v = Math.sqrt(Math.random()) * power;
        spark(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(.9, 1.6), Math.random() < .7 ? c1 : c2, rand(1.6, 2.6), 80, .965, Math.random() < .25);
      }
    }
    flashes.push({ x: x, y: y, r: power * .55, life: .32, max: .32 });
    if (onBoom) onBoom();
  }
  function setFireworks(on, boom) {
    on = !!on && !still;
    if (on && !fireOn) { fireClock = 0; fireNext = 0; fireCount = 0; }
    fireOn = on; onBoom = boom || onBoom;
  }

  function drawFx(dt, t, scrollV) {
    var active = petals.length || sparks.length || rockets.length || puffs.length || flashes.length || petalsOn || fireOn;
    if (!active) { if (fxDirty) { fx.clearRect(0, 0, W, H); fxDirty = false; } return; }
    fxDirty = true;
    fx.clearRect(0, 0, W, H);
    var i, p, k;

    // cánh hoa
    if (petalsOn) {
      petalDebt += dt * (small ? 5 : 9);
      while (petalDebt > 1 && petals.length < (small ? 34 : 64)) { spawnPetal(false); petalDebt -= 1; }
      if (petalDebt > 2) petalDebt = 2;
      petalAlpha = Math.min(1, petalAlpha + dt * 2);
    } else if (petals.length) {
      // rời khu vườn thì cánh hoa tan dần
      petalAlpha -= dt * 1.1;
      if (petalAlpha <= 0) { petals.length = 0; petalAlpha = 0; }
    }
    var gust = Math.max(-260, Math.min(260, -scrollV * .09));
    for (i = petals.length - 1; i >= 0; i--) {
      p = petals[i];
      p.x += (p.vx + Math.sin(t * p.sway + p.ph) * 26) * dt;
      p.y += (p.vy + gust * p.z) * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      if (p.y > H + 50 || p.y < -160 || p.x < -80 || p.x > W + 80) { petals.splice(i, 1); continue; }
      var sc = p.z * (small ? .5 : .62);
      fx.save();
      fx.translate(p.x, p.y); fx.rotate(p.rot); fx.scale(sc, sc * (.35 + .65 * Math.abs(Math.cos(p.flip))));
      fx.globalAlpha = Math.min(1, .55 + p.z * .4) * petalAlpha;
      fx.drawImage(p.s, -28, -28, 56, 56);
      fx.restore();
    }
    fx.globalAlpha = 1;

    // khói nến
    for (i = puffs.length - 1; i >= 0; i--) {
      p = puffs[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt;
      if (p.life <= 0) { puffs.splice(i, 1); continue; }
      p.x += (p.vx + Math.sin(t * 2.4 + p.ph) * 12) * dt; p.y += p.vy * dt; p.r += 9 * dt;
      fx.globalAlpha = Math.min(1, p.life / p.max * 1.3) * .6;
      fx.drawImage(puff(), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    fx.globalAlpha = 1;

    // pháo hoa
    if (fireOn) {
      fireClock += dt;
      if (fireClock >= fireNext) {
        launch();
        fireCount++;
        fireNext = fireClock + (fireCount < 4 ? .22 : fireClock < 11 ? rand(.45, .95) : rand(1.5, 2.8));
      }
    }
    fx.globalCompositeOperation = 'lighter';
    fx.lineCap = 'round';
    for (i = rockets.length - 1; i >= 0; i--) {
      p = rockets[i];
      p.px = p.x; p.py = p.y;
      p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      fx.globalAlpha = .9; fx.strokeStyle = '#fff6ea'; fx.lineWidth = 1.6;
      fx.beginPath(); fx.moveTo(p.px, p.py + 10); fx.lineTo(p.x, p.y); fx.stroke();
      if (p.vy >= -40 || p.y <= p.ty) { burst(p.x, p.y); rockets.splice(i, 1); }
    }
    for (i = flashes.length - 1; i >= 0; i--) {
      p = flashes[i];
      p.life -= dt;
      if (p.life <= 0) { flashes.splice(i, 1); continue; }
      k = p.life / p.max;
      fx.globalAlpha = k * .8;
      var fr = p.r * (1.3 - k * .6);
      fx.drawImage(puff(), p.x - fr, p.y - fr, fr * 2, fr * 2);
    }
    var cap = small ? 520 : 1300;
    if (sparks.length > cap) sparks.splice(0, sparks.length - cap);
    for (i = sparks.length - 1; i >= 0; i--) {
      p = sparks[i];
      p.life -= dt;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      k = Math.pow(p.drag, dt * 60);
      p.vx *= k; p.vy = p.vy * k + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      var tr = p.tr;
      tr.copyWithin(2, 0, 10); tr[0] = p.x; tr[1] = p.y;
      var al = Math.min(1, p.life / p.max * 1.7);
      if (p.tw >= 0 && p.life < p.max * .55) al *= .45 + .55 * Math.abs(Math.sin(t * 34 + p.tw));
      fx.strokeStyle = p.c;
      fx.globalAlpha = al * .32; fx.lineWidth = p.w * .8;
      fx.beginPath(); fx.moveTo(tr[10], tr[11]); fx.lineTo(tr[6], tr[7]); fx.lineTo(tr[4], tr[5]); fx.stroke();
      fx.globalAlpha = al; fx.lineWidth = p.w;
      fx.beginPath(); fx.moveTo(tr[4], tr[5]); fx.lineTo(tr[2], tr[3]); fx.lineTo(tr[0], tr[1]); fx.stroke();
    }
    fx.globalCompositeOperation = 'source-over';
    fx.globalAlpha = 1;
  }

  function frame(dt, t, s) {
    drawSky(t, s.night, s.glow, s.scrollY);
    drawFx(dt, t, s.scrollV);
  }

  petalSprites = [floret('#9fbfe8', '#dbe8fa'), floret('#b7a6e4', '#e6ddf8'), floret('#eeb4cc', '#fbe3ec'), floret('#bcd3f1', '#f3f8ff')];
  resize(true);
  window.addEventListener('resize', function () { resize(false); });

  window.FX = { frame: frame, sparks: sparksAt, smoke: smokeAt, setPetals: setPetals, setFireworks: setFireworks, resize: resize };
})();
