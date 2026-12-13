/* Đèn lồng lụa: vẽ bằng SVG, đung đưa như con lắc, mỗi chiếc mang một chữ cái của tên. */
(function () {
  'use strict';

  // Nửa phải của từng dáng đèn, tính từ tâm (x = 0). Mỗi đoạn: [c1x, c1y, c2x, c2y, x, y]
  var SHAPES = {
    balloon: { yt: 22, yb: 128, cap: 12, segs: [[42, 26, 50, 70, 28, 100], [18, 114, 10, 122, 8, 128]] },
    oval:    { yt: 22, yb: 128, cap: 11, segs: [[50, 34, 50, 116, 11, 128]] },
    diamond: { yt: 22, yb: 128, cap: 9,  segs: [[20, 40, 42, 58, 44, 75], [42, 92, 20, 110, 9, 128]] },
    disc:    { yt: 44, yb: 110, cap: 11, segs: [[36, 46, 50, 62, 50, 77], [50, 92, 36, 108, 11, 110]] },
    globe:   { yt: 26, yb: 124, cap: 12, segs: [[54, 34, 54, 116, 12, 124]] }
  };

  // Màu lụa và màu tua, lấy theo những chiếc đèn trong ảnh
  var SILKS = [
    { silk: '#f28c28', tassel: '#9a4fc4', shape: 'balloon' },
    { silk: '#a45bd0', tassel: '#f6c445', shape: 'diamond' },
    { silk: '#f6c445', tassel: '#e23d2e', shape: 'oval' },
    { silk: '#e8483a', tassel: '#f6c445', shape: 'disc' },
    { silk: '#b9d2f3', tassel: '#fff6ea', shape: 'oval' },
    { silk: '#f59a2e', tassel: '#e23d2e', shape: 'globe' },
    { silk: '#ee5a4a', tassel: '#f6c445', shape: 'balloon' },
    { silk: '#c06ad8', tassel: '#f28c28', shape: 'diamond' },
    { silk: '#f8cf52', tassel: '#9a4fc4', shape: 'balloon' }
  ];

  var uid = 0;
  var items = [];
  var tilt = 0;

  function hexToRgb(h) {
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * t) + ',' + Math.round(x[1] + (y[1] - x[1]) * t) + ',' + Math.round(x[2] + (y[2] - x[2]) * t) + ')';
  }

  function rib(s, f) {
    var d = 'M' + (50 + f * s.cap) + ' ' + s.yt;
    s.segs.forEach(function (g) {
      d += 'C' + (50 + f * g[0]) + ' ' + g[1] + ' ' + (50 + f * g[2]) + ' ' + g[3] + ' ' + (50 + f * g[4]) + ' ' + g[5];
    });
    return d;
  }
  function body(s) {
    var d = rib(s, 1), n = s.segs.length, last = s.segs[n - 1];
    d += 'L' + (50 - last[4]) + ' ' + last[5];
    for (var i = n - 1; i >= 0; i--) {
      var g = s.segs[i], end = i > 0 ? [s.segs[i - 1][4], s.segs[i - 1][5]] : [s.cap, s.yt];
      d += 'C' + (50 - g[2]) + ' ' + g[3] + ' ' + (50 - g[0]) + ' ' + g[1] + ' ' + (50 - end[0]) + ' ' + end[1];
    }
    return d + 'Z';
  }

  function esc(c) { return c.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* Tạo một chiếc đèn. opts: { letter, silk, tassel, shape } */
  function make(opts) {
    var s = SHAPES[opts.shape] || SHAPES.balloon;
    var id = 'lg' + (++uid);
    var hi = mix(opts.silk, '#fff8dc', .78), lo = mix(opts.silk, '#4a1020', .42);
    var cy = (s.yt + s.yb) / 2, ty = s.yb + 5;
    var b = body(s);
    var ribs = [-.7, -.37, 0, .37, .7].map(function (f) { return '<path d="' + rib(s, f) + '"/>'; }).join('');

    var el = document.createElement('div');
    el.className = 'lantern';
    el.style.setProperty('--dim', mix(opts.silk, '#17142f', .84));
    el.style.setProperty('--halo', 'rgba(' + hexToRgb(opts.silk).join(',') + ',.5)');
    el.style.setProperty('--tassel', opts.tassel);
    el.style.setProperty('--tassel-dim', mix(opts.tassel, '#17142f', .82));
    el.style.setProperty('--hd', (3.6 + Math.random() * 3).toFixed(2) + 's');

    el.innerHTML =
      '<div class="lantern__swing">' +
        '<span class="lantern__halo"></span>' +
        '<svg class="lantern__svg" viewBox="0 0 100 190" aria-hidden="true" focusable="false">' +
          '<defs><radialGradient id="' + id + '" cx=".5" cy=".54" r=".66">' +
            '<stop offset="0" stop-color="' + hi + '"/><stop offset=".52" stop-color="' + opts.silk + '"/><stop offset="1" stop-color="' + lo + '"/>' +
          '</radialGradient></defs>' +
          '<line class="l-string" x1="50" y1="0" x2="50" y2="' + (s.yt - 6) + '"/>' +
          '<rect class="l-cap" x="' + (50 - s.cap - 2) + '" y="' + (s.yt - 6) + '" width="' + (s.cap * 2 + 4) + '" height="7" rx="2"/>' +
          '<path class="l-body" d="' + b + '"/>' +
          '<path class="l-glow" d="' + b + '" fill="url(#' + id + ')"/>' +
          '<g class="l-ribs">' + ribs + '</g>' +
          (opts.letter ? '<text class="l-letter" x="50" y="' + cy + '" dy=".35em" text-anchor="middle">' + esc(opts.letter) + '</text>' : '') +
          '<rect class="l-cap" x="' + (50 - s.cap - 1) + '" y="' + (s.yb - 1) + '" width="' + (s.cap * 2 + 2) + '" height="6" rx="2"/>' +
          '<g class="l-tassel">' +
            '<line x1="50" y1="' + ty + '" x2="50" y2="' + (ty + 9) + '"/>' +
            '<circle cx="50" cy="' + (ty + 11) + '" r="3.2"/>' +
            '<path d="M47 ' + (ty + 14) + 'h6l3 36q-6 3 -12 0z"/>' +
          '</g>' +
        '</svg>' +
      '</div>';

    return {
      el: el,
      swing: el.firstChild,
      tassel: el.querySelector('.l-tassel'),
      ty: ty,
      hi: hi,
      silk: opts.silk,
      a: 0, w: 0, ta: 0, tw: 0, push: 0,
      p1: Math.random() * 6.28, p2: Math.random() * 6.28,
      k: 12 + Math.random() * 5, c: .9 + Math.random() * .5,
      cx: 0, top: 0, bottom: 0
    };
  }

  /* Dựng dãy đèn mang tên: mỗi từ một dây, mỗi chữ cái một đèn */
  function buildName(root, name) {
    var words = name.normalize('NFC').toUpperCase().split(/\s+/).filter(Boolean);
    var n = 0;
    root.textContent = '';
    words.forEach(function (word) {
      var cord = document.createElement('div');
      cord.className = 'cord';
      cord.innerHTML = '<svg class="cord__line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0Q50 200 100 0"/></svg>';
      Array.from(word).forEach(function (ch) {
        var look = SILKS[n % SILKS.length];
        var L = make({ letter: ch, silk: look.silk, tassel: look.tassel, shape: look.shape });
        L.index = n++;
        L.cord = cord;
        cord.appendChild(L.el);
        items.push(L);
      });
      root.appendChild(cord);
    });
    return items;
  }

  /* Hạ từng chiếc đèn xuống đúng độ võng của sợi dây ở vị trí của nó */
  function layout() {
    var W = document.documentElement.clientWidth;
    var sy = window.scrollY || 0;
    items.forEach(function (L) {
      var sag = parseFloat(getComputedStyle(L.cord.querySelector('.cord__line')).height) || 0;
      L.el.style.setProperty('--drop', '0px');
      var r = L.el.getBoundingClientRect();
      var u = ((r.left + r.width / 2) / W) * 2 - 1;
      L.el.style.setProperty('--drop', (sag * (1 - u * u)).toFixed(1) + 'px');
    });
    items.forEach(function (L) {
      var r = L.el.getBoundingClientRect();
      L.cx = r.left + r.width / 2;
      L.top = r.top + sy;
      L.bottom = r.bottom + sy;
    });
  }

  function light(L) {
    L.el.classList.add('is-lit');
    L.w += (Math.random() - .5) * .9;
  }

  /* Một bước mô phỏng con lắc. dt tính bằng giây. */
  function update(dt, t, scrollV) {
    var gust = Math.max(-1, Math.min(1, (scrollV || 0) / 2600));
    for (var i = 0; i < items.length; i++) {
      var L = items[i];
      var wind = (Math.sin(t * .9 + L.p1) * .5 + Math.sin(t * 1.9 + L.p2) * .28) * 1.1;
      var acc = -L.k * (L.a - tilt) - L.c * L.w + wind + gust * 3 + L.push;
      L.push = 0;
      L.w += acc * dt;
      L.a += L.w * dt;
      if (L.a > .6) { L.a = .6; L.w *= -.3; } else if (L.a < -.6) { L.a = -.6; L.w *= -.3; }
      // tua đèn: lò xo trễ theo thân đèn
      var target = -L.a * .85 - L.w * .1;
      L.tw += (-46 * (L.ta - target) - 5 * L.tw) * dt;
      L.ta += L.tw * dt;
      L.swing.style.transform = 'rotate(' + (L.a * 57.2958).toFixed(2) + 'deg)';
      L.tassel.setAttribute('transform', 'rotate(' + (L.ta * 57.2958).toFixed(2) + ' 50 ' + L.ty + ')');
    }
  }

  /* Gió do con trỏ hoặc ngón tay lướt qua: x, y theo khung nhìn; vx tính bằng px/giây */
  function sweep(x, y, vx) {
    var sy = window.scrollY || 0;
    for (var i = 0; i < items.length; i++) {
      var L = items[i];
      if (y + sy < L.top - 30 || y + sy > L.bottom + 30) continue;
      var d = Math.abs(x - L.cx), R = 110;
      if (d > R) continue;
      var f = 1 - d / R;
      L.push += Math.max(-26, Math.min(26, vx * .02)) * f;
    }
  }

  function kick(L, dir) { L.w += dir * 1.5; }

  function setTilt(rad) { tilt = rad; }

  window.Lanterns = {
    items: items, make: make, buildName: buildName, layout: layout, light: light,
    update: update, sweep: sweep, kick: kick, setTilt: setTilt, SILKS: SILKS
  };
})();
