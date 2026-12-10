/* PXRD Optics Calculator — small shared UI helpers (no dependencies) */
(function () {
  'use strict';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Keep the filled part of a .range slider in step with its value
  function paintRange(el) {
    var min = parseFloat(el.min || 0), max = parseFloat(el.max || 100), v = parseFloat(el.value);
    el.style.setProperty('--pct', (max > min ? (v - min) / (max - min) * 100 : 0) + '%');
  }
  function initRanges(root) {
    (root || document).querySelectorAll('input[type=range].range').forEach(function (el) {
      paintRange(el);
      el.addEventListener('input', function () { paintRange(el); });
    });
  }

  // <button data-drawer="id"> opens <dialog id="id" class="drawer">; backdrop click and × close it
  function initDrawers() {
    document.querySelectorAll('[data-drawer]').forEach(function (btn) {
      var dlg = document.getElementById(btn.getAttribute('data-drawer'));
      if (!dlg) return;
      btn.addEventListener('click', function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.querySelectorAll('.drawer-close').forEach(function (x) { x.addEventListener('click', function () { dlg.close(); }); });
    });
  }

  // Tiny SVG string helpers
  function n(v) { return Math.round(v * 100) / 100; }
  function attrs(o) {
    var s = '';
    for (var k in o) if (o[k] !== undefined && o[k] !== null && o[k] !== false) s += ' ' + k + '="' + (typeof o[k] === 'number' ? n(o[k]) : o[k]) + '"';
    return s;
  }
  function el(tag, o, inner) { return '<' + tag + attrs(o || {}) + (inner === undefined ? '/>' : '>' + inner + '</' + tag + '>'); }
  function path(pts, close) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + n(p[0]) + ' ' + n(p[1]); }).join('') + (close ? 'Z' : '');
  }
  // dimension line with small end ticks (vertical if x1==x2)
  function dim(x1, y1, x2, y2, cls) {
    var vert = Math.abs(x1 - x2) < 1e-6, t = 4;
    var d = 'M' + n(x1) + ' ' + n(y1) + 'L' + n(x2) + ' ' + n(y2) +
      (vert ? 'M' + n(x1 - t) + ' ' + n(y1) + 'h' + 2 * t + 'M' + n(x2 - t) + ' ' + n(y2) + 'h' + 2 * t
            : 'M' + n(x1) + ' ' + n(y1 - t) + 'v' + 2 * t + 'M' + n(x2) + ' ' + n(y2 - t) + 'v' + 2 * t);
    return el('path', { d: d, class: cls || 's-dim' });
  }
  function fmt(v, p) { return isFinite(v) ? v.toFixed(p === undefined ? 2 : p) : '—'; }

  document.addEventListener('DOMContentLoaded', function () { initRanges(); initDrawers(); });

  window.UI = { initRanges: initRanges, paintRange: paintRange, reduceMotion: reduceMotion, el: el, path: path, dim: dim, n: n, fmt: fmt };
})();
