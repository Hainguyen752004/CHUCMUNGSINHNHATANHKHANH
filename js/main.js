/* Điều phối cả tấm thiệp: thắp đèn, các cảnh cuộn, lá thư, thổi nến, pháo hoa. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (a, b, v) { return Math.max(a, Math.min(b, v)); };

  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (RM) root.classList.add('rm');

  var SCRUB = FINE ? true : .5;
  var HIDE = 'inset(-45% 104% -45% -6%)', SHOW = 'inset(-45% -6% -45% -6%)';

  var state = { lit: false, glow: 0, dawn: 0, dusk: 0, night: 1, scrollV: 0, lastY: 0, blown: false, heroSeen: true, finaleSeen: false };

  /* ---------- cuộn mượt ---------- */
  var lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ lerp: .1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);
  }
  function scrollTo(y, duration) {
    if (lenis) lenis.scrollTo(y, { duration: duration || 2, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  }

  /* ---------- màu trời theo đoạn đang xem ---------- */
  var NIGHT = ['#100e26', '#231a49'], ROSE = ['#46347f', '#ee9aa6'], DAY = ['#dbe8fb', '#f8e3ec'],
      SUNSET = ['#45307f', '#ef9670'], NIGHT2 = ['#0b0920', '#1c1541'];
  var dawnA = gsap.utils.interpolate([NIGHT[0], ROSE[0], DAY[0]]), dawnB = gsap.utils.interpolate([NIGHT[1], ROSE[1], DAY[1]]);
  var duskA = gsap.utils.interpolate([DAY[0], SUNSET[0], NIGHT2[0]]), duskB = gsap.utils.interpolate([DAY[1], SUNSET[1], NIGHT2[1]]);
  function applySky() {
    var a, b, night;
    if (state.dusk > 0) { a = duskA(state.dusk); b = duskB(state.dusk); night = clamp(0, 1, (state.dusk - .5) / .5); }
    else { a = dawnA(state.dawn); b = dawnB(state.dawn); night = clamp(0, 1, 1 - state.dawn / .5); }
    state.night = night;
    root.style.setProperty('--sky-a', a);
    root.style.setProperty('--sky-b', b);
    root.style.setProperty('--night', night.toFixed(3));
  }

  /* ---------- dãy đèn mang tên ---------- */
  var card = $('#card');
  var lanterns = Lanterns.buildName($('#cords'), card.getAttribute('data-name') || 'Minh Khánh');
  Lanterns.layout();
  var relayout;
  window.addEventListener('resize', function () { clearTimeout(relayout); relayout = setTimeout(Lanterns.layout, 160); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(Lanterns.layout);

  lanterns.forEach(function (L) {
    L.el.addEventListener('pointerdown', function (e) {
      var r = L.el.getBoundingClientRect();
      Lanterns.kick(L, e.clientX < r.left + r.width / 2 ? 1 : -1);
      if (state.lit && Sound.unlock()) Sound.pluck(L.index);
    });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { state.heroSeen = en[0].isIntersecting; }).observe($('#hero'));
  }

  // gió từ con trỏ, ngón tay và độ nghiêng của điện thoại
  var lastX = null, lastT = 0;
  function onMove(x, y) {
    var now = performance.now();
    if (lastX !== null && state.heroSeen) Lanterns.sweep(x, y, (x - lastX) / Math.max(8, now - lastT) * 1000);
    lastX = x; lastT = now;
  }
  if (!RM) {
    window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') onMove(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); }, { passive: true });
    window.addEventListener('touchend', function () { lastX = null; }, { passive: true });
    if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null) return;
        Lanterns.setTilt(clamp(-.28, .28, -e.gamma * .0174533 * .4));
      }, { passive: true });
    }
  }

  /* ---------- thắp đèn ---------- */
  function ignite() {
    if (state.lit) return;
    state.lit = true;
    root.classList.add('has-light');
    var sound = Sound.unlock();
    var step = RM ? 0 : .2, total = lanterns.length * step;

    lanterns.forEach(function (L, i) {
      gsap.delayedCall(i * step, function () {
        Lanterns.light(L);
        if (sound && !RM) Sound.pluck(i);
        var r = L.el.getBoundingClientRect();
        FX.sparks(r.left + r.width / 2, r.top + r.height * .4, L.hi, 9);
      });
    });

    var greet = $('.hero__greet');
    gsap.set(greet, { visibility: 'visible' });
    var tl = gsap.timeline({ delay: total * .5 });
    tl.to(state, { glow: 1, duration: 2.6, ease: 'power2.out' }, 0)
      .to('.sky__glow', { opacity: 1, duration: 2.6, ease: 'power2.out' }, 0)
      .to('.hero__action', { autoAlpha: 0, y: 12, duration: .5, ease: 'power2.in' }, 0);

    if (RM) {
      tl.from(greet, { opacity: 0, duration: .6 }, .2);
    } else {
      var split = SplitText.create(greet, { type: 'words,chars' });
      tl.from(split.chars, {
        opacity: 0, yPercent: 70, rotate: 9, fontWeight: 100, duration: 1.2, ease: 'expo.out', stagger: .04,
        onComplete: function () { split.revert(); }
      }, total * .5);
    }
    tl.add(unlock, '>-.4')
      .fromTo('#cue', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .9, ease: 'power2.out' }, '>');

    if (sound) {
      var btn = $('#sound');
      btn.hidden = false;
      gsap.from(btn, { autoAlpha: 0, scale: .6, duration: .6, delay: total });
      gsap.delayedCall(total + 1.5, function () { Sound.melody(); });
    }
  }
  $('#light').addEventListener('click', ignite);

  $('#sound').addEventListener('click', function () {
    var on = this.getAttribute('aria-pressed') === 'true';
    this.setAttribute('aria-pressed', String(!on));
    this.setAttribute('aria-label', on ? 'Bật nhạc' : 'Tắt nhạc');
    Sound.setMuted(on);
  });

  $('#cue').addEventListener('click', function (e) {
    e.preventDefault();
    var scene = $('#dem');
    scrollTo(scene.offsetTop + (RM ? 0 : window.innerHeight * .75), 2.6);
  });

  /* ---------- mở phần còn lại của thiệp ---------- */
  var unlocked = false;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    root.classList.remove('is-locked');
    var go = function () { build(); ScrollTrigger.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  }

  function lineReveal(el, st) {
    if (RM || !el) return;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: function (self) {
        return gsap.from(self.lines, {
          yPercent: 112, duration: 1.15, ease: 'expo.out', stagger: .11,
          scrollTrigger: Object.assign({ toggleActions: 'play none none reverse' }, st)
        });
      }
    });
  }
  function wipe(el, st) {
    if (RM || !el) return;
    gsap.fromTo(el, { clipPath: HIDE }, {
      clipPath: SHOW, duration: 1.3, ease: 'power1.inOut',
      scrollTrigger: Object.assign({ toggleActions: 'play none none reverse' }, st)
    });
  }

  function build() {
    sceneSky();
    if (!RM) { sceneNight(); sceneDawn(); sceneGarden(); }
    sceneLetter();
    sceneFinale();
    tilt();
  }

  // bình minh và hoàng hôn đổi màu nền
  function sceneSky() {
    if (RM) {
      gsap.fromTo(state, { dawn: 0 }, { dawn: 1, ease: 'none', onUpdate: applySky, scrollTrigger: { trigger: '#binh-minh', start: 'top 80%', end: 'bottom 60%', scrub: true } });
    }
    gsap.fromTo(state, { dusk: 0 }, { dusk: 1, ease: 'none', onUpdate: applySky, scrollTrigger: { trigger: '.dusk', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  // cảnh ảnh đêm: ô cửa hình đèn lồng mở dần thành khung ảnh
  function sceneNight() {
    var scene = $('#dem'), clip = $('.frame__clip', scene);
    var drifts = $('.drifts', scene);
    [
      { x: '-13%', y: '64%', w: '36vmin', b: '9px', o: .9, look: 0 },
      { x: '80%', y: '6%', w: '24vmin', b: '5px', o: .85, look: 1 },
      { x: '88%', y: '76%', w: '15vmin', b: '2.5px', o: .9, look: 2 }
    ].forEach(function (d) {
      var look = Lanterns.SILKS[d.look];
      var L = Lanterns.make({ silk: look.silk, tassel: look.tassel, shape: look.shape });
      L.el.classList.add('is-lit');
      var wrap = document.createElement('div');
      wrap.className = 'drift';
      wrap.style.cssText = '--x:' + d.x + ';--y:' + d.y + ';--w:' + d.w + ';--b:' + d.b + ';--o:' + d.o;
      wrap.appendChild(L.el);
      drifts.appendChild(wrap);
    });

    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom bottom', scrub: SCRUB } });
    tl.fromTo(clip, { clipPath: 'ellipse(0% 0% at 50% 42%)' }, { clipPath: 'ellipse(80% 80% at 50% 50%)', duration: .5, ease: 'power2.inOut' }, .08)
      .fromTo($('img', clip), { scale: 1.5 }, { scale: 1, duration: .58, ease: 'power2.out' }, .08)
      .fromTo('.frame--night', { rotate: -6, yPercent: 10 }, { rotate: 0, yPercent: 0, duration: .5, ease: 'power2.out' }, .08)
      .fromTo('.frame__ring', { opacity: 0, scale: .3 }, { opacity: 1, scale: .7, duration: .1 }, .1)
      .to('.frame__ring', { opacity: 0, scale: 1.5, duration: .3 }, .2);
    $$('.drift', scene).forEach(function (el, i) {
      tl.fromTo(el, { yPercent: 90 + i * 60, rotate: -6 + i * 5 }, { yPercent: -190 - i * 90, rotate: 5 - i * 4, duration: 1 }, 0);
    });

    lineReveal($('.title', scene), { trigger: scene, start: '20% top' });
    wipe($('.note', scene), { trigger: scene, start: '34% top' });
  }

  // trời sáng dần, mặt trời lên, chữ đổi từ đêm sang ngày
  function sceneDawn() {
    var scene = $('#binh-minh');
    var l1 = SplitText.create('.dawn__line--night', { type: 'words' });
    var l2 = SplitText.create('.dawn__line--day', { type: 'words,chars' });
    gsap.set('.dawn__sun', { xPercent: -50, yPercent: 40 });

    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom bottom', scrub: SCRUB } });
    tl.fromTo(l1.words, { opacity: .14 }, { opacity: 1, duration: .05, stagger: .028 }, .2)
      .to('.dawn__line--night', { opacity: 0, yPercent: -24, duration: .07 }, .45)
      .fromTo(state, { dawn: 0 }, { dawn: 1, duration: .34, onUpdate: applySky }, .43)
      .fromTo('.dawn__sun', { yPercent: 40, opacity: 0, scale: .6 }, { yPercent: -62, opacity: 1, scale: 1, duration: .4, ease: 'power1.out' }, .42)
      .fromTo(l2.chars, { opacity: 0, yPercent: 60, fontWeight: 100 }, { opacity: 1, yPercent: 0, fontWeight: 560, duration: .09, stagger: .0055, ease: 'power2.out' }, .68)
      .to('.dawn__sun', { opacity: .5, duration: .12 }, .86)
      .to({}, { duration: .01 }, .99);
  }

  // cảnh ảnh vườn: tấm ren xoay vào, ảnh hiện theo từng dải, nơ nhung bật ra
  function sceneGarden() {
    var scene = $('#vuon');
    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom bottom', scrub: SCRUB } });
    tl.fromTo('.lace', { rotate: 8, scale: .8, opacity: 0 }, { rotate: -2, scale: 1, opacity: 1, duration: .28, ease: 'power2.out' }, .1)
      .fromTo($$('.strip', scene), { yPercent: 102 }, { yPercent: 0, duration: .26, stagger: .034, ease: 'power3.out' }, .2)
      .fromTo($$('.strip img', scene), { yPercent: -70, scale: 1.3 }, { yPercent: 0, scale: 1, duration: .26, stagger: .034, ease: 'power3.out' }, .2)
      .set('.lace__full', { opacity: 1 }, .62)
      .set('.strips', { autoAlpha: 0 }, .63)
      .fromTo('.bow', { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: .1, ease: 'back.out(2.4)' }, .5)
      .to({}, { duration: .01 }, .99);

    lineReveal($('.title', scene), { trigger: scene, start: '24% top' });
    wipe($('.note', scene), { trigger: scene, start: '38% top' });

    ScrollTrigger.create({
      trigger: scene, start: 'top 60%', endTrigger: '#thu', end: 'bottom 35%',
      onToggle: function (self) { FX.setPetals(self.isActive); }
    });
  }

  // lá thư: chữ hiện lần lượt như đang viết
  function sceneLetter() {
    var paper = $('.paper');
    if (RM) return;
    var queue = [], busy = false;
    function next() {
      if (busy || !queue.length) return;
      busy = true;
      queue.shift().eventCallback('onComplete', function () { busy = false; next(); }).play();
    }
    $$('p', paper).forEach(function (p) {
      var s = SplitText.create(p, { type: 'words', wordsClass: 'w' });
      var tl = gsap.timeline({ paused: true }), t = 0;
      gsap.set(s.words, { clipPath: HIDE });
      s.words.forEach(function (w) {
        var d = Math.max(.08, w.textContent.length * .027);
        tl.to(w, { clipPath: SHOW, duration: d, ease: 'none' }, t);
        t += d * .9;
        if (/[.,!]$/.test(w.textContent)) t += .12;
      });
      tl.to({}, { duration: .25 });
      ScrollTrigger.create({ trigger: p, start: 'top 82%', once: true, onEnter: function () { queue.push(tl); next(); } });
    });
    gsap.fromTo(paper, { rotate: 4, y: 70, opacity: 0 }, {
      rotate: -1.4, y: 0, opacity: 1, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: paper, start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  /* ---------- bánh, nến, pháo hoa ---------- */
  var cake = $('#cake'), hintEl = $('#hint');
  var mic = { stream: null, raf: 0 };
  var skyTweens = [];
  function hint(text) { hintEl.textContent = text; }

  function sceneFinale() {
    if (!RM) {
      gsap.from(cake, { y: 90, opacity: 0, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: '#banh', start: 'top 45%', toggleActions: 'play none none reverse' } });
      lineReveal($('.finale__title'), { trigger: '#banh', start: 'top 35%' });
    }
    ScrollTrigger.create({
      trigger: '#banh', start: 'top 70%', end: 'bottom top',
      onToggle: function (self) {
        state.finaleSeen = self.isActive;
        FX.setFireworks(self.isActive && state.blown, boom);
        if (!self.isActive) stopMic();
      }
    });

    // đèn trời bay lên sau khi nến tắt
    var holder = $('.finale__lanterns');
    for (var i = 0; i < (FINE ? 9 : 6); i++) {
      var look = Lanterns.SILKS[(i * 2 + 1) % Lanterns.SILKS.length];
      var L = Lanterns.make({ silk: look.silk, tassel: look.tassel, shape: i % 2 ? 'balloon' : 'oval' });
      L.el.classList.add('is-lit');
      var wrap = document.createElement('div');
      var z = gsap.utils.random(.35, 1);
      wrap.className = 'skyl';
      // đèn trời bay ở hai bên, chừa khoảng giữa cho lời chúc và nút bấm
      var x = i % 2 ? gsap.utils.random(1, 24) : gsap.utils.random(66, 89);
      wrap.style.cssText = '--x:' + x.toFixed(1) + '%;--w:' + (4 + z * 7).toFixed(1) + 'vmin;--b:' + ((1 - z) * 3).toFixed(1) + 'px';
      wrap._z = z;
      wrap.appendChild(L.el);
      holder.appendChild(wrap);
    }
  }

  var lastBoom = 0;
  function boom() {
    var now = performance.now();
    if (now - lastBoom < 320) return;
    lastBoom = now;
    Sound.boom();
  }

  function skyLanterns(on) {
    skyTweens.forEach(function (t) { t.kill(); });
    skyTweens = [];
    var els = $$('.skyl');
    if (!on || RM) { gsap.to(els, { opacity: 0, duration: .6 }); return; }
    var h = $('#banh').offsetHeight;
    els.forEach(function (el) {
      var z = el._z, dur = gsap.utils.random(15, 22) / (.5 + z * .6);
      gsap.set(el, { opacity: .55 + z * .4 });
      skyTweens.push(gsap.fromTo(el, { y: 0, yPercent: 120 }, { y: -(h + el.offsetHeight * 2.6), duration: dur, ease: 'none', repeat: -1, delay: gsap.utils.random(0, 7) }));
      skyTweens.push(gsap.fromTo(el, { x: -22 * z, rotate: -3 }, { x: 22 * z, rotate: 3, duration: gsap.utils.random(2.6, 4.4), ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    });
  }

  function blow() {
    if (state.blown) return;
    state.blown = true;
    stopMic();
    if (Sound.unlock()) Sound.whoosh();
    var candles = gsap.utils.shuffle($$('.candle', cake));
    var tl = gsap.timeline();
    tl.to(cake, { '--lean': 36, duration: .26, ease: 'power2.out' })
      .to(cake, { '--lean': 22, duration: .11, yoyo: true, repeat: 3, ease: 'sine.inOut' })
      .add(function () {
        candles.forEach(function (c, i) {
          gsap.delayedCall(RM ? 0 : i * .1, function () {
            var r = $('.flame', c).getBoundingClientRect();
            c.classList.add('is-out');
            FX.smoke(r.left + r.width / 2, r.top + r.height * .8);
          });
        });
      }, .3)
      .to(cake, { '--lean': 0, duration: .5 }, 1)
      .to('.cake__glow', { opacity: 0, duration: .9 }, .45)
      .to('.finale__actions', { autoAlpha: 0, duration: .35 }, 0)
      .to('.finale__title', { autoAlpha: 0, y: -18, duration: .6, ease: 'power2.in' }, .5)
      .add(celebrate, RM ? .6 : 1.6);
  }

  function celebrate() {
    var wish = $('.finale__wish'), big = $('.finale__big');
    gsap.set(wish, { autoAlpha: 1 });
    if (RM) {
      gsap.from(wish, { opacity: 0, duration: .6 });
    } else {
      var sp = SplitText.create(big, { type: 'words,chars' });
      gsap.from(sp.chars, {
        opacity: 0, yPercent: 80, rotate: 10, fontWeight: 100, duration: 1.3, ease: 'expo.out', stagger: .035,
        onComplete: function () { sp.revert(); }
      });
      gsap.fromTo($('.note', wish), { clipPath: HIDE }, { clipPath: SHOW, duration: 1.4, ease: 'power1.inOut', delay: 1.1 });
    }
    FX.setFireworks(state.finaleSeen, boom);
    skyLanterns(true);
    if (Sound.context()) gsap.delayedCall(.9, function () { Sound.melody({ beat: .4, gain: .19 }); });
    gsap.to('.finale__after', { autoAlpha: 1, duration: .8, delay: 2.4 });
  }

  function relight() {
    state.blown = false;
    FX.setFireworks(false);
    skyLanterns(false);
    $$('.candle', cake).forEach(function (c) { c.classList.remove('is-out'); });
    gsap.to('.cake__glow', { opacity: 1, duration: .9 });
    gsap.to('.finale__wish', { autoAlpha: 0, duration: .4 });
    gsap.to('.finale__after', { autoAlpha: 0, duration: .3 });
    gsap.to('.finale__title', { autoAlpha: 1, y: 0, duration: .7, delay: .35 });
    gsap.to('.finale__actions', { autoAlpha: 1, duration: .6, delay: .45 });
    hint('');
  }

  // thổi thật: nghe tiếng gió ở dải trầm của micro, ngọn lửa nghiêng theo hơi thổi
  function stopMic() {
    cancelAnimationFrame(mic.raf);
    if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; }
    if (!state.blown) cake.style.setProperty('--lean', 0);
  }
  function listen() {
    if (state.blown || mic.stream) return;
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia || !Sound.unlock()) { hint('Trình duyệt này không mở được micro. Bấm “Thổi nến” nhé.'); return; }
    md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (stream) {
      if (state.blown) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      mic.stream = stream;
      var ctx = Sound.context(), an = ctx.createAnalyser();
      an.fftSize = 512; an.smoothingTimeConstant = .55;
      ctx.createMediaStreamSource(stream).connect(an);
      var buf = new Uint8Array(an.frequencyBinCount), hits = 0, t0 = performance.now();
      hint('Micro đang nghe. Thổi mạnh vào máy nào!');
      (function loop() {
        an.getByteFrequencyData(buf);
        var s = 0;
        for (var i = 1; i < 7; i++) s += buf[i];
        var level = s / 6 / 255;
        cake.style.setProperty('--lean', (level * 38).toFixed(1));
        hits = level > .6 ? hits + 1 : Math.max(0, hits - 1);
        if (hits > 9) { blow(); return; }
        if (performance.now() - t0 > 20000) { stopMic(); hint('Chưa nghe thấy gió. Bấm “Thổi nến” cũng được nha.'); return; }
        mic.raf = requestAnimationFrame(loop);
      })();
    }).catch(function () {
      hint('Chưa được phép dùng micro. Bấm “Thổi nến” nhé.');
    });
  }

  $('#blow').addEventListener('click', blow);
  $('#mic').addEventListener('click', listen);
  $('#relight').addEventListener('click', relight);
  $('#replay').addEventListener('click', function () {
    scrollTo(0, 3.2);
    gsap.delayedCall(1.2, relight);
  });

  /* ---------- nghiêng khung ảnh theo con trỏ, quầng sáng theo chuột ---------- */
  function tilt() {
    if (!FINE || RM) return;
    $$('[data-tilt]').forEach(function (el) {
      gsap.set(el, { transformPerspective: 900 });
      var rx = gsap.quickTo(el, 'rotationX', { duration: .7, ease: 'power3.out' });
      var ry = gsap.quickTo(el, 'rotationY', { duration: .7, ease: 'power3.out' });
      var glare = $('.frame__glare', el);
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        ry(px * 11); rx(-py * 9);
        if (glare) { glare.style.opacity = .6; glare.style.setProperty('--gx', (px + .5) * 100 + '%'); glare.style.setProperty('--gy', (py + .5) * 100 + '%'); }
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); if (glare) glare.style.opacity = 0; });
    });
  }
  var torch = $('.torch'), torchOn = false, torchA = -1;
  if (FINE && !RM) {
    var tx = gsap.quickTo(torch, 'x', { duration: .55, ease: 'power3.out' }), ty = gsap.quickTo(torch, 'y', { duration: .55, ease: 'power3.out' });
    window.addEventListener('pointermove', function (e) { torchOn = true; tx(e.clientX); ty(e.clientY); }, { passive: true });
  }

  /* ---------- vòng lặp chung ---------- */
  var last = performance.now();
  gsap.ticker.add(function () {
    var now = performance.now(), dt = Math.min(.05, (now - last) / 1000), t = now / 1000;
    last = now;
    if (lenis) lenis.raf(now);
    var y = window.scrollY || 0;
    state.scrollV += ((y - state.lastY) / Math.max(dt, .008) - state.scrollV) * .18;
    state.lastY = y;
    if (!RM && state.heroSeen) Lanterns.update(dt, t, state.scrollV);
    FX.frame(dt, t, { night: state.night, glow: state.glow, scrollY: y, scrollV: state.scrollV });
    if (torchOn) {
      var a = Math.round(state.night * 100) / 100;
      if (a !== torchA) { torchA = a; torch.style.opacity = a; }
    }
  });

  applySky();
})();
