/* Âm thanh: tất cả được tổng hợp bằng Web Audio, không dùng file nhạc nào. */
(function () {
  'use strict';

  var ctx = null, master = null, echo = null, muted = false, noiseBuf = null;

  // Ngũ cung cho chín chiếc đèn, mỗi chiếc một nốt
  var LANTERN_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];

  // Giai điệu "Happy Birthday to You" (1893, thuộc phạm vi công cộng): [tần số, số phách]
  var G = 783.99, A = 880, B = 987.77, C = 1046.5, D = 1174.66, E = 1318.51, F = 1396.91, G2 = 1567.98;
  var MELODY = [
    [G, .75], [G, .25], [A, 1], [G, 1], [C, 1], [B, 2],
    [G, .75], [G, .25], [A, 1], [G, 1], [D, 1], [C, 2],
    [G, .75], [G, .25], [G2, 1], [E, 1], [C, 1], [B, 1], [A, 1.6],
    [F, .75], [F, .25], [E, 1], [C, 1], [D, 1], [C, 3]
  ];
  // Nốt trầm đệm ở đầu mỗi ô nhịp (tính theo phách kể từ nốt đầu tiên)
  var BASS = [[1, 261.63], [4, 196], [7, 196], [10, 261.63], [13, 261.63], [16, 349.23], [19.6, 261.63], [21.6, 196], [22.6, 261.63]];

  function unlock() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { ctx = new AC(); } catch (e) { return false; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : .5;
      master.connect(ctx.destination);

      // tiếng vọng nhẹ cho giống hộp nhạc
      var delay = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
      echo = ctx.createGain();
      delay.delayTime.value = .31; fb.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2600; echo.gain.value = .26;
      echo.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);

      var len = ctx.sampleRate * 1.2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  // một nốt hộp nhạc: âm cơ bản và hai bồi âm tắt nhanh hơn
  function tone(freq, when, dur, gain) {
    if (!ctx) return;
    var t = ctx.currentTime + (when || 0);
    [[1, 1, dur], [2, .34, dur * .55], [3.01, .1, dur * .3]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * p[1], t + .006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); g.connect(master); g.connect(echo);
      o.start(t); o.stop(t + p[2] + .05);
    });
  }

  function pluck(i) {
    tone(LANTERN_NOTES[((i % LANTERN_NOTES.length) + LANTERN_NOTES.length) % LANTERN_NOTES.length], 0, 1.8, .2);
  }

  function melody(opts) {
    if (!ctx) return 0;
    opts = opts || {};
    var beat = opts.beat || .46, gain = opts.gain || .17, t = .05;
    MELODY.forEach(function (n) { tone(n[0], t, Math.max(1.1, n[1] * beat * 2.2), gain); t += n[1] * beat; });
    BASS.forEach(function (b) { tone(b[1], .05 + b[0] * beat, 1.9, gain * .55); });
    return t;
  }

  function noise(when, dur, opts) {
    if (!ctx) return;
    var t = ctx.currentTime + (when || 0);
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = opts.type || 'bandpass'; f.Q.value = opts.q || .7;
    f.frequency.setValueAtTime(opts.from, t);
    f.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opts.gain, t + (opts.attack || .03));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + .05);
  }

  function whoosh() { noise(0, .9, { from: 520, to: 1500, gain: .5, attack: .12, q: .5 }); }

  function boom() {
    noise(0, .7, { type: 'lowpass', from: 900, to: 70, gain: .32, attack: .01, q: .4 });
    noise(.12, .5, { type: 'highpass', from: 3200, to: 5200, gain: .05, attack: .02, q: .3 });
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.setTargetAtTime(muted ? 0 : .5, ctx.currentTime, .05);
  }

  window.Sound = {
    unlock: unlock, pluck: pluck, melody: melody, whoosh: whoosh, boom: boom, setMuted: setMuted,
    isMuted: function () { return muted; },
    context: function () { return ctx; }
  };
})();
