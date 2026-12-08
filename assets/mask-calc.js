(function (root) {
  // XRDynamic-class preset: mask-to-sample distance L_mask = R − 242.4 mm, mask range 0 to 13.7 mm
  var CONST = 242.4, MASK_MAX = 13.7, GENERIC_MAX = 20;

  // L is the mask-to-sample distance (L_mask on the page); F = m + 2·L·tan(α/2), returned as .W for compatibility
  function calcL(L, alpha, m) {
    var x = L * Math.tan(alpha / 2);
    return { L: L, x: x, W: m + 2 * x, Wmin: 2 * x };
  }
  function calc(R, alpha, m) { return calcL(R - CONST, alpha, m); }

  // Largest mask opening for a target full width F
  function reverseL(L, alpha, T, maxMask) {
    var c = calcL(L, alpha, 0), cap = maxMask === undefined ? MASK_MAX : maxMask;
    var raw = T - 2 * c.x;
    var status = raw <= 0 ? 'impossible' : raw > cap ? 'capped' : 'ok';
    var m = status === 'impossible' ? 0 : Math.min(raw, cap);
    return { mMax: m, raw: raw, status: status, Wmin: c.Wmin };
  }
  function reverse(R, alpha, T) { return reverseL(R - CONST, alpha, T, MASK_MAX); }

  root.MaskCalc = { calc: calc, calcL: calcL, reverse: reverse, reverseL: reverseL, MASK_MAX: MASK_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MaskCalc;
  if (typeof document === 'undefined') return;
  // Mount on every element marked data-mask-calc; its value prefixes the ids and radio names used below
  function mount(P) {

    var $ = function (id) { return document.getElementById(P + id); };
    var f2 = function (v) { return v.toFixed(2); };
    var mm = function (v) { return f2(v) + '<small>mm</small>'; };
    var checked = function (name) { return document.querySelector('input[name="' + P + name + '"]:checked').value; };

    function update() {
      var generic = checked('ap-preset') === 'generic';
      $('gen-geo').hidden = !generic; $('xrd-geo').hidden = generic;
      var R = parseFloat(checked('radius'));
      var a = parseFloat(checked(generic ? 'alpha-gen' : 'alpha'));
      var Lm = generic ? parseFloat($('lmask').value) : R - CONST;
      var cap = generic ? GENERIC_MAX : MASK_MAX;
      $('lmask-out').textContent = parseFloat($('lmask').value).toFixed(1);
      $('mask').max = cap; $('mask-max-label').textContent = generic ? '20 mm' : '13.7 mm · instrument range';
      if (parseFloat($('mask').value) > cap) $('mask').value = cap;
      if (window.UI) UI.paintRange($('mask'));
      if ($('spec-text')) $('spec-text').innerHTML = generic
        ? 'Generic geometry · line focus · incident Soller ' + a + ' rad · beam mask ' + Lm.toFixed(1) + ' mm before the sample'
        : 'XRDynamic-class geometry · line focus · R = ' + R + ' mm · mask ' + Lm.toFixed(1) + ' mm before the sample · opening 0 to 13.7 mm';
      var base = calcL(Lm, a, 0);
      var targetMode = $('mode-target').checked;
      $('target-field').hidden = !targetMode;
      $('mask-field').hidden = targetMode;
      $('alpha-out').textContent = a + ' rad';
      $('target-out').textContent = parseFloat($('target').value).toFixed(1);
      $('mask-out').textContent = parseFloat($('mask').value).toFixed(1);
      $('answer-label').textContent = targetMode ? 'Largest mask opening m' : 'Mask opening m';
      $('dist').innerHTML = mm(base.L);
      $('out-x').innerHTML = mm(base.x);
      $('out-half').innerHTML = (a / 2) + '<small>rad</small>';

      var status = $('status'), text = $('status-text'), msg = $('message'), formula = $('formula');
      status.className = 'status';
      var m, W;
      if (targetMode) {
        var T = parseFloat($('target').value), r = reverseL(Lm, a, T, cap);
        if (r.status === 'impossible') {
          status.classList.add('bad');
          text.textContent = 'Axial beam mask · Width not reachable';
          msg.textContent = 'The Soller spread alone gives ' + f2(r.Wmin) + ' mm at this mask distance.';
          formula.innerHTML = 'F − 2x = ' + f2(T) + ' − 2 × ' + f2(base.x) + ' = ' + f2(r.raw) + ' mm: no positive mask opening.';
          m = 0; W = r.Wmin;
        } else if (r.status === 'capped') {
          m = r.mMax; W = m + 2 * base.x;
          status.classList.add('warn');
          text.textContent = 'Axial beam mask · Capped at ' + cap + ' mm';
          msg.textContent = 'F − 2x = ' + f2(r.raw) + ' mm exceeds the mask range; the full mask gives F = ' + f2(W) + ' mm.';
          formula.innerHTML = 'm<sub>max</sub> = ' + f2(T) + ' − 2 × ' + f2(base.x) + ' = ' + f2(r.raw) + ' mm → capped at ' + cap + ' mm';
        } else {
          m = r.mMax; W = m + 2 * base.x;
          status.classList.add('ok');
          text.textContent = 'Axial beam mask · Mask ≤ ' + f2(m) + ' mm';
          msg.textContent = 'keeps the full width at or below ' + f2(T) + ' mm';
          formula.innerHTML = 'm<sub>max</sub> = F − 2·L<sub>mask</sub>·tan(α/2) = ' + f2(T) + ' − 2 × ' + f2(base.x) + ' = ' + f2(m) + ' mm';
        }
        $('answer').innerHTML = r.status === 'impossible' ? '—' : mm(m);
      } else {
        m = parseFloat($('mask').value); W = m + 2 * base.x;
        status.classList.add('ok');
        text.textContent = 'Axial beam mask · F = ' + f2(W) + ' mm';
        msg.textContent = 'full illuminated width on the sample';
        formula.innerHTML = 'F = m + 2·L<sub>mask</sub>·tan(α/2) = ' + f2(m) + ' + 2 × ' + f2(base.L) + ' × tan(' + a + '/2) = ' + f2(W) + ' mm';
        $('answer').innerHTML = mm(m);
      }
      if ($('out-m')) $('out-m').innerHTML = mm(m);
      $('out-w').innerHTML = mm(W);
      draw(m, W, base.L, a);
    }

    // Axial side view: Soller slit, mask opening m, steepest passing rays, envelope W at the sample.
    // Widths share one fixed scale (so changes are visible); the distance L_mask is compressed.
    function draw(m, W, L, alpha) {
      var svg = $('ap-svg'), E = UI.el, P = UI.path, n = UI.n;
      Array.prototype.slice.call(svg.childNodes).forEach(function (node) { if (node.nodeName !== 'title') svg.removeChild(node); });
      var k = 11.6, hs = 1.9, cy = 178;
      var sol0 = 34, sol1 = 112, mx = 170, sx = mx + L * hs;
      var mh = m * k / 2, wh = W * k / 2, top = cy - 140, bot = cy + 140;
      var slope = Math.tan(alpha / 2) * k / hs;   // drawn slope of the steepest transmitted ray
      var o = [];

      // Soller plates
      var plates = '';
      for (var y = top + 8; y <= bot - 8; y += 14) plates += 'M' + sol0 + ' ' + n(y) + 'H' + sol1;
      o.push(E('path', { d: plates, class: 's-metal', 'stroke-width': 1.4, opacity: .7 }));
      o.push(E('text', { x: (sol0 + sol1) / 2, y: bot + 22, 'text-anchor': 'middle' }, 'Soller slit'));
      o.push(E('text', { x: (sol0 + sol1) / 2, y: bot + 37, 'text-anchor': 'middle', class: 't-dim' }, 'acceptance ' + alpha + ' rad'));

      // envelope and core between mask and sample
      o.push(E('path', { d: P([[mx, cy - mh], [sx, cy - wh], [sx, cy + wh], [mx, cy + mh]], true), class: 'f-beam', opacity: .12 }));
      o.push(E('path', { d: P([[sol1, cy - mh], [sx, cy - mh], [sx, cy + mh], [sol1, cy + mh]], true), class: 'f-beam', opacity: .1 }));

      // parallel rays through the opening
      var par = '';
      [-0.6, 0, 0.6].forEach(function (t) { if (mh > 4) par += 'M' + sol0 + ' ' + n(cy + t * mh) + 'H' + n(sx); });
      if (par) o.push(E('path', { d: par, class: 's-beam', 'stroke-width': 1, opacity: .6 }));
      // steepest rays that just pass the opening edges (straight from the Soller exit to the sample)
      o.push(E('path', { d: P([[sol1, cy - mh + slope * (mx - sol1)], [sx, cy - wh]]) + P([[sol1, cy + mh - slope * (mx - sol1)], [sx, cy + wh]]), class: 's-beam', 'stroke-width': 1.8 }));
      // equally steep rays that hit a mask blade and stop
      var by1 = cy - mh - 22, by2 = cy + mh + 22;
      if (by1 > top + 6) {
        o.push(E('path', { d: P([[sol1, by1 + slope * (mx - sol1)], [mx - 4, by1]]) + P([[sol1, by2 - slope * (mx - sol1)], [mx - 4, by2]]), class: 's-beam', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: .75 }));
        o.push(E('circle', { cx: mx - 4, cy: by1, r: 2.6, class: 'f-over' }) + E('circle', { cx: mx - 4, cy: by2, r: 2.6, class: 'f-over' }));
      }

      // mask blades and sample plane
      o.push(E('rect', { x: mx - 4, y: top, width: 8, height: Math.max(cy - mh - top, 0), rx: 1.5, class: 'f-metal' }));
      o.push(E('rect', { x: mx - 4, y: cy + mh, width: 8, height: Math.max(bot - cy - mh, 0), rx: 1.5, class: 'f-metal' }));
      o.push(E('text', { x: mx, y: top - 8, 'text-anchor': 'middle' }, 'beam mask'));
      o.push(E('path', { d: 'M' + n(sx) + ' ' + top + 'V' + bot, class: 's-safe', 'stroke-width': 2.5, opacity: .8 }));
      o.push(E('text', { x: sx, y: top - 8, 'text-anchor': 'middle' }, 'sample'));

      // α/2 between the axis direction and the steepest ray at the top edge
      if (mh > 2) {
        var ar = 54, ang = Math.atan(slope);
        o.push(E('path', { d: 'M' + n(mx + ar) + ' ' + n(cy - mh) + 'A' + ar + ' ' + ar + ' 0 0 0 ' + n(mx + ar * Math.cos(ang)) + ' ' + n(cy - mh - ar * Math.sin(ang)), class: 's-beam', 'stroke-width': 1 }));
        // label above the steepest ray so it never sits on the beam line
        o.push(E('text', { x: mx + ar + 6, y: n(cy - mh - slope * (ar + 6) - 8), class: 't-beam', style: 'font-size:12px' }, 'α/2'));
      }

      // dimensions: m, x, W, L_mask
      if (mh > 3) o.push(UI.dim(mx - 18, cy - mh, mx - 18, cy + mh));
      o.push(E('text', { x: mx - 26, y: cy + 5, 'text-anchor': 'end' }, '<tspan class="t-sym">m</tspan>'));
      var dx = sx + 16;
      o.push(E('path', { d: 'M' + n(sx) + ' ' + n(cy - mh) + 'H' + n(dx + 30) + 'M' + n(sx) + ' ' + n(cy + mh) + 'H' + n(dx + 4), class: 's-hair', 'stroke-dasharray': '2 3' }));
      if (wh - mh > 6) {
        o.push(UI.dim(dx, cy - wh, dx, cy - mh) + UI.dim(dx, cy + mh, dx, cy + wh));
        o.push(E('text', { x: dx + 8, y: n(cy - (wh + mh) / 2 + 5), class: 't-sym', style: 'font-size:14px' }, 'x'));
        o.push(E('text', { x: dx + 8, y: n(cy + (wh + mh) / 2 + 5), class: 't-sym', style: 'font-size:14px' }, 'x'));
      }
      o.push(UI.dim(dx + 38, cy - wh, dx + 38, cy + wh));
      o.push(E('text', { x: dx + 48, y: cy - 2 }, '<tspan class="t-sym">F</tspan>'));
      o.push(E('text', { x: dx + 48, y: cy + 15, class: 't-num' }, f2(W)));
      o.push(UI.dim(mx, bot + 14, sx, bot + 14));
      o.push(E('text', { x: n((mx + sx) / 2), y: bot + 32, 'text-anchor': 'middle' }, '<tspan class="t-sym" style="font-size:14px">L</tspan><tspan class="t-sym" style="font-size:10px" dy="3">mask</tspan><tspan class="t-num" dx="6" dy="-3">' + f2(L) + ' mm</tspan>'));
      svg.insertAdjacentHTML('beforeend', o.join(''));
    }

    document.querySelectorAll(['radius', 'alpha', 'alpha-gen', 'ap-preset', 'ap-mode'].map(function (k) { return 'input[name="' + P + k + '"]'; }).join(', ')).forEach(function (el) { el.addEventListener('change', update); });
    ['target', 'mask', 'lmask'].forEach(function (id) { $(id).addEventListener('input', update); });
    update();
  }
  root.MaskCalc.mount = mount;
  Array.prototype.forEach.call(document.querySelectorAll('[data-mask-calc]'), function (el) { mount(el.getAttribute('data-mask-calc')); });
})(typeof window !== 'undefined' ? window : globalThis);
