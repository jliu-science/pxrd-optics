// Generic sample-illumination calculator: divergence slit (length along the beam) and
// no / single / double beam mask (width across it), checked against a round sample.
// Pure geometry with user-entered parameters; no instrument data. The defaults on the page are
// fictional teaching values, not taken from any instrument.
(function (root) {
  'use strict';
  var rad = function (d) { return d * Math.PI / 180; };

  /* ── Along the beam: fixed DS ──
     Point source at R, flat sample on the goniometer axis, straight rays (same relation as the
     divergence-slit page). Returns Infinity when the far ray no longer meets the sample. */
  function irradiatedLength(R, alphaDeg, omegaDeg) {
    var c = 1 / Math.tan(rad(alphaDeg) / 2), s = Math.sin(rad(omegaDeg)), k = Math.cos(rad(omegaDeg));
    var near = R / (s * c + k), far = R / (s * c - k);
    if (!(far > 0) || !isFinite(far)) return Infinity;
    return near + far;
  }

  // Opening (deg) that gives a target length; L rises monotonically with α for 0 < α < 2ω.
  function requiredOpening(R, targetL, omegaDeg) {
    var lo = 0, hi = 2 * omegaDeg;
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2, L = irradiatedLength(R, mid, omegaDeg);
      if (!isFinite(L) || L > targetL) hi = mid; else lo = mid;
    }
    return (lo + hi) / 2;
  }

  /* ── Across the beam: line source, Soller slit, masks ──
     Axial plane. x runs from the source (x = 0) to the sample (x = R); the source spans
     |z| ≤ S/2. A ray from z reaching height y at the sample has slope (y − z)/R, which the Soller
     slit limits to tan(α/2). A mask of opening m at distance d before the sample passes the ray
     if its height there lies within ±m/2. intensity(y) = admitted fraction of the source. */
  function makeOptics(o) {
    return {
      s: o.source / 2, R: o.R, T: Math.tan(o.soller / 2),
      masks: (o.masks || []).map(function (m) { return { a: m.m / 2, x: o.R - m.d }; })
    };
  }
  function intensity(op, y, masks) {
    var lo = Math.max(-op.s, y - op.R * op.T), hi = Math.min(op.s, y + op.R * op.T);
    (masks || op.masks).forEach(function (m) {
      var f = m.x / op.R;   // height at the mask = z(1 − f) + y f, must lie within ±a
      var zA = (-m.a - y * f) / (1 - f), zB = (m.a - y * f) / (1 - f);
      lo = Math.max(lo, Math.min(zA, zB)); hi = Math.min(hi, Math.max(zA, zB));
    });
    return Math.max(0, hi - lo) / (2 * op.s);
  }
  // Largest y with pred(y) true; the admitted set is an interval symmetric about 0 (linear constraints).
  function edge(pred, top) {
    if (!pred(0)) return 0;
    var lo = 0, hi = top;
    for (var i = 0; i < 70; i++) { var mid = (lo + hi) / 2; if (pred(mid)) lo = mid; else hi = mid; }
    return lo;
  }
  function footprint(op, masks) {
    var top = op.s + op.R * op.T + 1;
    return 2 * edge(function (y) { return intensity(op, y, masks) > 1e-12; }, top);
  }

  function axial(o) {
    var op = makeOptics(o), top = op.s + op.R * op.T + 1;
    var F = footprint(op);
    var full = intensity(op, 0, []);                      // unmasked intensity on the axis
    var centre = intensity(op, 0);
    var core = centre >= full * (1 - 1e-9) ? 2 * edge(function (y) { return intensity(op, y) >= full * (1 - 1e-9); }, top) : 0;
    var half = 2 * edge(function (y) { return intensity(op, y) >= centre * 0.5; }, top);
    // W: the convention m + d·tan(α/2) for the limiting mask, never beyond F (as on the beam-mask page)
    var W = op.masks.length ? Math.min.apply(null, [F].concat(op.masks.map(function (m) { return 2 * m.a + (op.R - m.x) * op.T; }))) : half;
    // Which element sets F: compare F with each element acting alone (plus source and Soller)
    var alone = [{ id: 'source', F: footprint(op, []) }].concat(op.masks.map(function (m, i) { return { id: 'mask' + (i + 1), F: footprint(op, [m]) }; }));
    var tol = 1e-6 * Math.max(1, F), limiter = alone.filter(function (a) { return a.F <= F + tol; }).map(function (a) { return a.id; });
    if (limiter.length > 1 && limiter.indexOf('source') >= 0) limiter = limiter.filter(function (id) { return id !== 'source'; });
    if (!limiter.length) limiter = ['masks-together'];
    core = Math.min(core, W);   // the fully lit core can never be wider than W
    return { F: F, W: W, core: core, fwhm: half, centre: centre / full, alone: alone, limiter: limiter };
  }

  /* ── Whole check ── */
  function check(input) {
    var e = function (msg) { return { error: msg }; };
    var v = input;
    if (!(v.R > 0)) return e('Enter a goniometer radius R greater than zero.');
    if (!(v.D > 0)) return e('Enter a sample diameter D greater than zero.');
    if (!(v.start > 0) || !(v.stop >= v.start) || !(v.stop < 180)) return e('Enter scan angles with 0° < start ≤ stop < 180°.');
    if (!(v.source > 0)) return e('Enter a source length greater than zero.');
    if (!(v.soller > 0)) return e('Enter a Soller acceptance α greater than zero (without a Soller slit this model does not apply).');
    for (var i = 0; i < v.masks.length; i++) {
      var m = v.masks[i];
      if (!(m.m > 0)) return e('Enter a mask opening greater than zero.');
      if (!(m.d > 0) || !(m.d < v.R)) return e('Each mask must sit between the source and the sample (0 < d < R).');
    }
    if (v.masks.length === 2 && v.masks[0].d <= v.masks[1].d) return e('Mask 1 is the one nearer the source: its distance from the sample must be larger than Mask 2’s.');
    var wStart = v.start / 2, wStop = v.stop / 2, L, Lstop, dsStart, dsStop, capped = false;
    if (v.mode === 'fixed') {
      if (!(v.ds > 0)) return e('Enter a DS opening greater than zero.');
      dsStart = dsStop = v.ds;
      L = irradiatedLength(v.R, v.ds, wStart); Lstop = irradiatedLength(v.R, v.ds, wStop);
      if (!isFinite(L)) return e('At this start angle the DS opening is wider than 2ω: the beam no longer meets a flat sample.');
    } else {
      if (!(v.target > 0)) return e('Enter a target irradiated length greater than zero.');
      if (!(v.dsMax > 0)) return e('Enter the largest DS opening greater than zero.');
      var need0 = requiredOpening(v.R, v.target, wStart), need1 = requiredOpening(v.R, v.target, wStop);
      dsStart = Math.min(need0, v.dsMax); dsStop = Math.min(need1, v.dsMax);
      L = irradiatedLength(v.R, dsStart, wStart); Lstop = irradiatedLength(v.R, dsStop, wStop);
      capped = need1 > v.dsMax;
    }
    var ax = axial({ R: v.R, source: v.source, soller: v.soller, masks: v.masks });
    var F = ax.F, D = v.D;
    var Lmax = F > D ? null : Math.sqrt(D * D - F * F);
    var fits = Math.hypot(L, F) <= D + 1e-9;
    // Which direction limits: across (F alone wider than D), along (L longer than √(D² − F²)), or neither
    var limit = F > D ? 'across' : L > Lmax + 1e-9 ? 'along' : 'none';
    return { L: L, Lstop: Lstop, dsStart: dsStart, dsStop: dsStop, capped: capped, F: F, W: ax.W, core: ax.core,
      fwhm: ax.fwhm, limiter: ax.limiter, alone: ax.alone, Lmax: Lmax, fits: fits, limit: limit,
      diag: Math.hypot(L, F), uAlong: L / D, uAcross: F / D };
  }

  root.GenericCalc = { irradiatedLength: irradiatedLength, requiredOpening: requiredOpening, axial: axial, intensity: intensity, makeOptics: makeOptics, check: check };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GenericCalc;
  if (typeof document === 'undefined') return;

  /* ── Page ── */
  var $ = function (id) { return document.getElementById(id); };
  var f2 = function (v) { return isFinite(v) ? v.toFixed(2) : '∞'; };
  var mm = function (v) { return f2(v) + '<small>mm</small>'; };
  var num = function (id) { return parseFloat($(id).value); };
  var checked = function (name) { return document.querySelector('input[name="' + name + '"]:checked').value; };
  var NAME = { source: 'source size and Soller slit', mask1: 'Mask 1', mask2: 'Mask 2', 'masks-together': 'Mask 1 and Mask 2 together' };
  var NAME_SINGLE = { source: 'source size and Soller slit', mask1: 'the mask' };

  function readInput() {
    var mode = checked('g-mode'), mk = checked('g-masks');
    var masks = mk === 'none' ? [] : mk === 'single' ? [{ m: num('g-m2'), d: num('g-d2') }] : [{ m: num('g-m1'), d: num('g-d1') }, { m: num('g-m2'), d: num('g-d2') }];
    return { R: num('g-r'), D: num('g-dia'), start: num('g-start'), stop: num('g-stop'), mode: mode, ds: num('g-ds'),
      target: num('g-target'), dsMax: num('g-dsmax'), source: num('g-src'), soller: num('g-sol'), masks: masks, maskMode: mk };
  }

  function render() {
    var v = readInput();
    $('g-fixed').hidden = v.mode !== 'fixed';
    $('g-const').hidden = v.mode === 'fixed';
    $('g-mask1').hidden = v.maskMode !== 'double';
    $('g-mask2').hidden = v.maskMode === 'none';
    $('g-mask2-title').textContent = v.maskMode === 'single' ? 'Mask' : 'Mask 2 · nearer the sample';
    var r = check(v), st = $('status'), ids = ['g-o-fl', 'g-o-lmax', 'g-o-w', 'g-o-core', 'g-o-lstop', 'g-o-ds', 'g-o-lim'];
    st.className = 'status';
    if (r.error) {
      st.classList.add('warn'); $('status-text').textContent = 'Check input'; $('message').textContent = r.error;
      ids.forEach(function (id) { $(id).textContent = '—'; });
      draw(null, v);
      return;
    }
    var names = v.maskMode === 'single' ? NAME_SINGLE : NAME;
    var lim = r.limiter.map(function (id) { return names[id]; }).join(' / ');
    $('g-o-fl').innerHTML = f2(r.F) + ' × ' + f2(r.L) + '<small>mm</small>';
    $('g-o-lmax').innerHTML = r.Lmax === null ? 'F > D' : mm(r.Lmax);
    $('g-o-lmax').className = r.fits ? 'safe' : 'over';
    $('g-o-w').innerHTML = mm(r.W);
    $('g-o-core').innerHTML = r.core > 0 ? mm(r.core) : 'none';
    $('g-o-lstop').innerHTML = mm(r.Lstop);
    $('g-o-ds').innerHTML = (v.mode === 'fixed' ? f2(r.dsStart) : f2(r.dsStart) + '→' + f2(r.dsStop)) + '<small>°</small>';
    $('g-o-lim').textContent = lim;

    if (r.limit === 'across') {
      st.classList.add('bad'); $('status-text').textContent = 'Overfills across the beam by ' + (r.F - v.D).toFixed(1) + ' mm';
      $('message').textContent = 'F ' + f2(r.F) + ' mm is wider than D, set by ' + lim + '. No length fits; ' + (r.limiter[0] === 'source' ? 'add or narrow a beam mask.' : 'reduce that opening.');
    } else if (r.limit === 'along') {
      st.classList.add('bad'); $('status-text').textContent = 'Overfills along the beam by ' + (r.L - r.Lmax).toFixed(1) + ' mm';
      $('message').textContent = 'At the scan start (2θ = ' + v.start + '°) L ' + f2(r.L) + ' mm exceeds √(D² − F²) = ' + f2(r.Lmax) + ' mm' +
        (r.L > v.D ? ', and is longer than the sample on its own' : '') + '. ' + (v.mode === 'fixed' ? 'Use a smaller DS or a higher start angle.' : 'Lower the target length.');
    } else if (r.capped) {
      st.classList.add('warn'); $('status-text').textContent = 'Fits · DS at its largest by the stop';
      $('message').textContent = 'The opening reaches ' + f2(v.dsMax) + '° before 2θ = ' + v.stop + '°; L falls to ' + f2(r.Lstop) + ' mm there.';
    } else {
      st.classList.add('ok'); $('status-text').textContent = 'Fits sample';
      $('message').textContent = '√(L² + F²) = ' + f2(r.diag) + ' mm ≤ D · closer limit: ' + (r.uAlong >= r.uAcross ? 'along the beam (DS)' : 'across the beam (' + lim + ')');
    }
    draw(r, v);
  }

  // Top view at the scan start, to scale: sample circle D, patch F × L, band W
  function draw(r, v) {
    var svg = $('g-svg'), E = UI.el, n = UI.n;
    svg.querySelectorAll(':scope > :not(title)').forEach(function (x) { x.remove(); });
    if (!r) return;
    var D = v.D, L = r.L, F = r.F, W = r.W;
    var cx = 270, cy = 168, s = 236 / Math.max(D, r.diag, 1), rr = D * s / 2, hl = L * s / 2, hf = F * s / 2, hw = W * s / 2;
    var box = function (h, extra) { return E('rect', Object.assign({ x: n(cx - hl), y: n(cy - h), width: n(2 * hl), height: n(2 * h) }, extra)); };
    var below = Math.max(rr, hf), right = Math.max(rr, hl);
    svg.insertAdjacentHTML('beforeend', [
      '<defs><clipPath id="g-in"><circle cx="' + cx + '" cy="' + cy + '" r="' + n(rr) + '"/></clipPath><mask id="g-out"><rect width="540" height="340" fill="#fff"/><circle cx="' + cx + '" cy="' + cy + '" r="' + n(rr) + '" fill="#000"/></mask></defs>',
      E('circle', { cx: cx, cy: cy, r: rr + 9, fill: '#1e2026', stroke: '#2c2f37' }),
      E('circle', { cx: cx, cy: cy, r: rr, fill: '#2a2d35', stroke: '#4a4e58' }),
      box(hf, { class: 'f-beam', opacity: .3, 'clip-path': 'url(#g-in)' }),
      box(hf, { class: 'f-over', opacity: .55, mask: 'url(#g-out)' }),
      box(hw, { class: 'f-beam', opacity: .42, 'clip-path': 'url(#g-in)' }),
      box(hf, { class: r.fits ? 's-beam' : 's-over', fill: 'none', 'stroke-width': 1.4 }),
      E('path', { d: 'M' + n(cx - hl) + ' ' + n(cy + hf) + 'L' + n(cx + hl) + ' ' + n(cy - hf), class: r.fits ? 's-dim' : 's-over', 'stroke-dasharray': '2 4' }),
      E('path', { d: 'M28 ' + cy + 'H62', class: 's-beam', 'stroke-width': 1.2 }), E('path', { d: 'M62 ' + cy + 'l-6 -3.5v7z', class: 'f-beam' }),
      E('text', { x: 28, y: cy - 10, class: 't-dim' }, 'beam'),
      UI.dim(n(cx - hl), n(cy + below + 18), n(cx + hl), n(cy + below + 18)),
      E('text', { x: cx, y: n(cy + below + 36), 'text-anchor': 'middle' }, '<tspan class="t-sym" style="font-size:15px">L</tspan><tspan dx="6" class="t-num">' + f2(L) + '</tspan>'),
      UI.dim(n(cx + right + 20), n(cy - hf), n(cx + right + 20), n(cy + hf)),
      E('text', { x: n(cx + right + 30), y: cy + 5 }, '<tspan class="t-sym" style="font-size:15px">F</tspan><tspan dx="6" class="t-num">' + f2(F) + '</tspan>'),
      E('text', { x: n(cx + right + 30), y: cy + 24, class: 't-dim' }, 'W ' + f2(W)),
      E('text', { x: cx, y: n(cy - rr - 18), 'text-anchor': 'middle' }, '<tspan class="t-sym" style="font-size:15px">D</tspan><tspan dx="6" class="t-num">' + f2(D) + '</tspan>')
    ].join(''));
  }

  document.querySelectorAll('#g-form input').forEach(function (el) { el.addEventListener(el.type === 'radio' ? 'change' : 'input', render); });
  render();
})(typeof window !== 'undefined' ? window : globalThis);
