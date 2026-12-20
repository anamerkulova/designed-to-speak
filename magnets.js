/* Word magnets: drag, tap or press Enter on words to build a sentence.
   No libraries, no network requests. Needs an element with id="board". */
(function () {
  // [word, type] where type: v = verb, n = noun, s = small word, x = suffix
  var START = [ // the sentence shown when the page loads
    [["I","s"],["want","v"],["to","s"],["tell","v"],["a","s"],["story","n"]],
    [["and","s"],["love","v"],["the","s"],["mistakes","n"]]
  ];
  var PILE = [
    ["my","s"],["explain","v"],["you","s"],["think","v"],["can","s"],["share","v"],["with","s"],["listen","v"],
    ["we","s"],["ask","v"],["ideas","n"],["-ing","x"],["show","v"],["help","v"],["it","s"],["speak","v"],
    ["need","v"],["question","n"],["make","v"],["about","s"],["feel","v"],["know","v"],["-s","x"],["work","v"]
  ];

  var board = document.getElementById('board');
  var live = document.getElementById('sentence');
  if (!board) return;
  var tiles = [], zTop = 10, W = 0, H = 0, tileH = 44, PAD = 22, L1 = 0, L2 = 0, drag = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function setPos(t, x, y) { t.x = x; t.y = y; t.el.style.left = x + 'px'; t.el.style.top = y + 'px'; }
  function setRot(t, r) { t.rot = r; t.el.style.setProperty('--r', r + 'deg'); }
  function lineY(n) { return n === 1 ? L1 : L2; }

  function makeTile(w, line) {
    var el = document.createElement('div');
    el.className = 'tile ' + w[1];
    el.textContent = w[0];
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.setAttribute('aria-label', w[0].replace(/^-/, 'ending ') + ', word magnet. Press Enter to add to your sentence or send it back.');
    board.appendChild(el);
    var t = { el: el, word: w[0], line: 0, start: line, x: 0, y: 0, hx: 0, hy: 0, hr: 0, rot: 0, w: 0, h: 0 };
    tiles.push(t);
    bind(t);
    return t;
  }

  function build() {
    board.innerHTML = '';
    tiles = [];
    ['g1', 'g2'].forEach(function (id) { var g = document.createElement('div'); g.className = 'guide'; g.id = id; board.appendChild(g); });
    START.forEach(function (row, i) { row.forEach(function (w) { makeTile(w, i + 1); }); });
    shuffle(PILE.slice()).forEach(function (w) { makeTile(w, 0); });
    layout();
  }

  function layout() {
    W = board.clientWidth;
    PAD = W < 460 ? 14 : 22;
    tileH = tiles[0].el.offsetHeight;
    L1 = 24; L2 = L1 + tileH + 26;
    document.getElementById('g1').style.top = (L1 + tileH + 4) + 'px';
    document.getElementById('g2').style.top = (L2 + tileH + 4) + 'px';
    var top = L2 + tileH + 44, gap = 10, rowGap = 14, rows = [[]], rowW = [0], x = PAD;
    var pile = tiles.filter(function (t) { return !t.start; });
    tiles.forEach(function (t) { t.w = t.el.offsetWidth; t.h = tileH; });
    pile.forEach(function (t) {
      if (x + t.w > W - PAD && rows[rows.length - 1].length) { rows.push([]); rowW.push(0); x = PAD; }
      rows[rows.length - 1].push(t); rowW[rows.length - 1] = x + t.w - PAD; x += t.w + gap;
    });
    rows.forEach(function (r, i) {
      var cx = PAD + Math.max(0, W - 2 * PAD - rowW[i]) / 2;
      r.forEach(function (t) {
        t.hx = Math.round(cx + rnd(-2, 2)); t.hy = Math.round(top + i * (tileH + rowGap) + rnd(-5, 5));
        t.hr = +rnd(-5, 5).toFixed(1); cx += t.w + gap;
      });
    });
    H = top + rows.length * (tileH + rowGap) + 12;
    board.style.height = H + 'px';
    tiles.forEach(function (t) {
      t.line = 0;
      if (t.start) { // homes for the words that start on the lines: anywhere in the pile area
        t.hx = Math.round(rnd(PAD, Math.max(PAD, W - PAD - t.w)));
        t.hy = Math.round(rnd(top, Math.max(top, H - tileH - 12)));
        t.hr = +rnd(-5, 5).toFixed(1);
      }
      setPos(t, t.hx, t.hy); setRot(t, t.hr);
    });
    START.forEach(function (row, i) { // put the starting sentence on the lines
      var x = PAD - 8 + 8;
      row.forEach(function (w) {
        var t = tiles.filter(function (o) { return o.word === w[0] && o.start === i + 1; })[0];
        t.line = i + 1; setPos(t, x, lineY(i + 1)); setRot(t, +rnd(-1.2, 1.2).toFixed(1)); x += t.w + 8;
      });
    });
    update();
  }

  function sentence() {
    var parts = [];
    [1, 2].forEach(function (n) {
      parts = parts.concat(tiles.filter(function (t) { return t.line === n; }).sort(function (a, b) { return a.x - b.x; }));
    });
    if (!parts.length) return '';
    var s = '';
    parts.forEach(function (t, i) {
      var w = t.word;
      if (w.charAt(0) === '-') {
        var suf = w.slice(1);
        if (suf === 'ing' && /[^e]e$/.test(s)) s = s.slice(0, -1);
        if (suf === 's') { if (/[^aeiou]y$/.test(s)) { s = s.slice(0, -1); suf = 'ies'; } else if (/(s|x|ch|sh)$/.test(s)) suf = 'es'; }
        s += suf;
      } else s += (i ? ' ' : '') + w;
    });
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[.!?]$/.test(s) ? s : s + '.';
  }
  function update() { if (live) live.textContent = sentence(); }

  function snap(t) {
    var cy = t.y + t.h / 2, best = 0, bd = 1e9;
    [1, 2].forEach(function (n) { var d = Math.abs(cy - (lineY(n) + t.h / 2)); if (d < bd) { bd = d; best = n; } });
    t.el.classList.add('settle');
    if (bd < t.h * 0.8) { t.line = best; setPos(t, t.x, lineY(best)); setRot(t, +rnd(-1.2, 1.2).toFixed(1)); }
    else { t.line = 0; setRot(t, t.hr); }
    wobble(t); update();
  }
  function toggle(t) {
    t.el.classList.add('settle');
    if (t.line) { t.line = 0; setPos(t, t.hx, t.hy); setRot(t, t.hr); update(); wobble(t); return; }
    for (var n = 1; n <= 2; n++) {
      var ts = tiles.filter(function (o) { return o.line === n; });
      var right = ts.reduce(function (m, o) { return Math.max(m, o.x + o.w); }, PAD - 8);
      var x = right + 8;
      if (x + t.w <= W - PAD) { t.line = n; setPos(t, x, lineY(n)); setRot(t, +rnd(-1.2, 1.2).toFixed(1)); t.el.style.zIndex = ++zTop; update(); wobble(t); return; }
    }
  }
  function wobble(t) { if (reduce) return; var e = t.el; e.classList.remove('wob'); void e.offsetWidth; e.classList.add('wob'); }

  function bind(t) {
    var el = t.el;
    el.addEventListener('animationend', function () { el.classList.remove('wob'); });
    el.addEventListener('transitionend', function (ev) { if (ev.propertyName === 'left' || ev.propertyName === 'top') el.classList.remove('settle'); });
    el.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      var r = board.getBoundingClientRect();
      drag = { t: t, id: e.pointerId, ox: e.clientX - r.left - t.x, oy: e.clientY - r.top - t.y, sx: e.clientX, sy: e.clientY, moved: false, t0: performance.now() };
      el.classList.remove('settle', 'wob'); el.classList.add('lift'); el.style.zIndex = ++zTop;
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || drag.t !== t || e.pointerId !== drag.id) return;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.moved = true;
      if (!drag.moved) return;
      var r = board.getBoundingClientRect();
      t.line = 0;
      setPos(t, Math.max(0, Math.min(W - t.w, e.clientX - r.left - drag.ox)), Math.max(0, Math.min(H - t.h, e.clientY - r.top - drag.oy)));
      update();
    });
    function end(e) {
      if (!drag || drag.t !== t || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      el.classList.remove('lift');
      if (!d.moved && performance.now() - d.t0 < 500 && e.type === 'pointerup') toggle(t);
      else if (d.moved) snap(t);
      else setRot(t, t.rot);
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(t); } });
  }

  var lastW = 0, rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (Math.abs(board.clientWidth - lastW) > 2) { lastW = board.clientWidth; layout(); } }, 150);
  });
  build();
  lastW = board.clientWidth;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();
