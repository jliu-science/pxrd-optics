(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const rad = d => d * Math.PI / 180;
  const E = UI.el, P = UI.path, n = UI.n;
  const f2 = v => v.toFixed(2);
  const R = 250;   // teaching value, not tied to an instrument

  // Same geometric model as the divergence slit page (point source at R, flat sample, ω = 2θ/2).
  // Returns the landing distances of the limiting rays from the centre (near = source side).
  function ends(alphaDeg, omegaDeg) {
    const c = 1 / Math.tan(rad(alphaDeg / 2)), s = Math.sin(rad(omegaDeg)), k = Math.cos(rad(omegaDeg));
    const near = R / (s * c + k), far = R / (s * c - k);
    return { near, far: far > 0 && Number.isFinite(far) ? far : Infinity };
  }
  const lengthFor = (a, w) => { const e = ends(a, w); return e.near + e.far; };

  // L grows monotonically with α for 0 < α < 2ω, so bisection finds the opening for a target L.
  function requiredOpening(targetL, omegaDeg) {
    let lo = 0, hi = 2 * omegaDeg;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2, L = lengthFor(mid, omegaDeg);
      if (!Number.isFinite(L) || L <= 0 || L > targetL) hi = mid; else lo = mid;
    }
    return (lo + hi) / 2;
  }

  /* ───────── fixed vs programmable ───────── */
  const FIXED = [[0.125, '1/8'], [0.25, '1/4'], [0.5, '1/2'], [1, '1']];
  let fixedDS = 0.25;
  const seg = $('p-fixed');
  seg.innerHTML = FIXED.map(f => `<button type="button" role="radio" data-v="${f[0]}">${f[1]}°</button>`).join('');
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fixedDS = Number(b.dataset.v); renderP(); } });

  // one side view panel: source, fan, sample bar of length S, landing points to scale (k px/mm)
  function sideView(o, cx, Y0, omega, e, S, k, colour, label, sub) {
    const w = rad(6 + 0.85 * omega), Dp = 170;
    const src = [cx - Dp * Math.cos(w), Y0 - Dp * Math.sin(w)];
    const clipX = x => Math.max(cx - 205, Math.min(cx + 205, x));
    const xN = clipX(cx - e.near * k), xF = Number.isFinite(e.far) ? clipX(cx + e.far * k) : cx + 205;
    o.push(E('path', { d: `M${cx - 210} ${Y0}H${cx + 210}`, class: 's-metal', 'stroke-width': 3 }));
    o.push(E('path', { d: `M${n(cx - S / 2 * k)} ${Y0}H${n(cx + S / 2 * k)}`, class: 's-safe', 'stroke-width': 3 }));
    o.push(E('path', { d: P([src, [xN, Y0], [xF, Y0]], true), class: 'f-beam', opacity: .16 }));
    o.push(E('path', { d: P([src, [xN, Y0]]) + P([src, [xF, Y0]]), class: 's-beam', 'stroke-width': 1.3 }));
    if (xN < cx - S / 2 * k) o.push(E('path', { d: `M${n(xN)} ${Y0}H${n(cx - S / 2 * k)}`, class: 's-over', 'stroke-width': 3 }));
    if (xF > cx + S / 2 * k) o.push(E('path', { d: `M${n(cx + S / 2 * k)} ${Y0}H${n(xF)}`, class: 's-over', 'stroke-width': 3 }));
    o.push(E('circle', { cx: n(src[0]), cy: n(src[1]), r: 4.5, class: 'f-beam' }));
    o.push(E('text', { x: cx - 205, y: 40, class: 't-ink', style: 'font-size:13px' }, label));
    o.push(E('text', { x: cx - 205, y: 58, class: colour }, sub));
    const L = e.near + e.far;
    o.push(UI.dim(xN, Y0 + 18, xF, Y0 + 18));
    o.push(E('text', { x: n((xN + xF) / 2), y: Y0 + 36, 'text-anchor': 'middle' },
      `<tspan class="t-sym" style="font-size:14px">L</tspan><tspan dx="5" class="t-num">${Number.isFinite(L) ? f2(L) + ' mm' : '∞'}${(xN <= cx - 205 || xF >= cx + 205) ? ' · off scale' : ''}</tspan>`));
  }

  function renderP() {
    const tth = Number($('p-tth').value), target = Number($('p-target').value), maxA = Number($('p-max').value), omega = tth / 2;
    $('p-tth-out').textContent = tth; $('p-target-out').textContent = target.toFixed(1); $('p-max-out').textContent = maxA.toFixed(2);
    const lab = FIXED.find(f => f[0] === fixedDS)[1];
    $('p-fixed-out').textContent = `${lab}° · ${fixedDS}°`;
    seg.querySelectorAll('button').forEach(b => { const on = Number(b.dataset.v) === fixedDS; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); });

    const eFix = ends(fixedDS, omega), Lfix = eFix.near + eFix.far;
    const need = requiredOpening(target, omega), capped = need > maxA, aUse = Math.min(need, maxA);
    const eProg = ends(aUse, omega), Lprog = eProg.near + eProg.far;

    const o = [], k = 7.6, Y0 = 176;
    sideView(o, 240, Y0, omega, eFix, target, k, 't-dim', 'Fixed DS', `opening ${fixedDS}° at every angle`);
    o.push(E('path', { d: 'M480 30V214', class: 's-hair' }));
    sideView(o, 720, Y0, omega, eProg, target, k, capped ? 't-over' : 't-safe', 'Programmable DS · automatic',
      capped ? `at its largest opening ${maxA.toFixed(2)}° · needs ${need.toFixed(2)}°` : `opened to ${need.toFixed(3)}° for L = ${target.toFixed(1)} mm`);

    // L across the scan
    const gx0 = 70, gx1 = 920, gy0 = 392, gy1 = 258, Lmax = target * 3;
    const X = t => gx0 + (t - 2) / 148 * (gx1 - gx0), Y = L => gy0 - Math.min(L, Lmax) / Lmax * (gy0 - gy1);
    o.push(E('path', { d: 'M24 228H936', class: 's-hair' }));
    o.push(E('path', { d: `M${gx0} ${gy0}H${gx1}M${gx0} ${gy0}V${gy1 - 6}`, class: 's-dim' }));
    o.push(E('path', { d: `M${gx0} ${n(Y(target))}H${gx1}`, class: 's-safe', 'stroke-dasharray': '2 4', opacity: .6 }));
    o.push(E('text', { x: gx0 - 8, y: n(Y(target) + 4), 'text-anchor': 'end', class: 't-num' }, target.toFixed(0)));
    o.push(E('text', { x: gx0 - 8, y: gy1 + 4, 'text-anchor': 'end', class: 't-num' }, Lmax.toFixed(0)));
    o.push(E('text', { x: gx0 - 8, y: gy0 + 4, 'text-anchor': 'end', class: 't-num' }, '0'));
    o.push(E('text', { x: 24, y: 248, class: 't-dim' }, 'L across the scan, mm'));
    [2, 30, 60, 90, 120, 150].forEach(t => o.push(E('text', { x: n(X(t)), y: gy0 + 16, 'text-anchor': 'middle', class: 't-num', style: 'fill:var(--o-muted)' }, t + '°')));
    const fx = [], px = [];
    let capAt = null;
    for (let t = 2; t <= 150.01; t += 1) {
      const w = t / 2, lf = lengthFor(fixedDS, w);
      fx.push([X(t), Y(Number.isFinite(lf) && lf > 0 ? lf : Lmax)]);
      const nd = requiredOpening(target, w);
      if (nd > maxA && capAt === null) capAt = t;
      px.push([X(t), Y(nd > maxA ? lengthFor(maxA, w) : target)]);
    }
    if (capAt !== null) o.push(E('rect', { x: n(X(capAt)), y: gy1 - 6, width: n(gx1 - X(capAt)), height: gy0 - gy1 + 6, class: 'f-over', opacity: .07 }));
    if (capAt !== null) o.push(E('text', { x: n(X(capAt) + 6), y: gy1 + 6, class: 't-over', style: 'font-size:11px' }, `largest opening reached · 2θ ≥ ${capAt}°`));
    o.push(E('path', { d: P(fx), class: 's-beam', 'stroke-width': 1.6 }));
    o.push(E('path', { d: P(px), class: 's-safe', 'stroke-width': 2 }));
    o.push(E('text', { x: n(fx[6][0] + 8), y: n(Math.max(fx[6][1], gy1 + 16)), class: 't-beam', style: 'font-size:11px' }, 'fixed'));
    o.push(E('text', { x: n(X(40)), y: n(Y(target) - 8), class: 't-safe', style: 'font-size:11px' }, 'programmable'));
    o.push(E('path', { d: `M${n(X(tth))} ${gy1 - 6}V${gy0}`, class: 's-dim', 'stroke-dasharray': '3 3' }));
    o.push(E('circle', { cx: n(X(tth)), cy: n(Y(Number.isFinite(Lfix) ? Lfix : Lmax)), r: 4, class: 'f-beam' }));
    o.push(E('circle', { cx: n(X(tth)), cy: n(Y(Lprog)), r: 4, class: capped ? 'f-over' : 'f-safe' }));

    const svg = $('pds-svg');
    svg.querySelectorAll(':scope > :not(title):not(desc)').forEach(x => x.remove());
    svg.insertAdjacentHTML('beforeend', o.join(''));

    $('r-omega').innerHTML = `${omega.toFixed(2)}<small>°</small>`;
    $('r-fixed-l').innerHTML = Number.isFinite(Lfix) ? `${f2(Lfix)}<small>mm</small>` : 'not intercepted';
    $('r-fixed-l').className = Lfix > target + 1e-6 ? 'over' : '';
    $('r-alpha').innerHTML = `${aUse.toFixed(3)}<small>°</small>`;
    $('r-alpha').className = capped ? 'over' : '';
    $('r-prog-l').innerHTML = `${f2(Lprog)}<small>mm</small>`;
    const aLo = Math.min(requiredOpening(target, 1), maxA), aHi = requiredOpening(target, 75);
    $('r-range').innerHTML = `${aLo.toFixed(3)} → ${Math.min(aHi, maxA).toFixed(2)}<small>°${aHi > maxA ? ' · capped' : ''} · 2–150°</small>`;
    const st = $('pds-status');
    st.className = 'status ' + (capped ? 'warn' : 'ok');
    $('pds-status-text').textContent = capped ? 'Largest opening reached' : 'Programmable DS holds L';
    $('pds-message').textContent = capped
      ? `Needs ${need.toFixed(2)}° > ${maxA.toFixed(2)}°; L falls to ${f2(Lprog)} mm`
      : `Fixed ${lab}° gives ${Number.isFinite(Lfix) ? f2(Lfix) + ' mm' : 'no intercept'} at this angle`;
  }

  /* ───────── anti-scatter matching ───────── */
  const DS = 0.25, TTH_AS = 30;
  function renderAS() {
    const beta = Number($('as-open').value), w = TTH_AS / 2;
    $('as-open-out').textContent = beta.toFixed(2);
    const ei = ends(DS, w), eo = ends(beta, w);    // the receiving side is the mirror image
    const Li = ei.near + ei.far, Lo = eo.near + eo.far;
    // irradiated span [−near, far] (source on the left); observed span mirrored [−far, near]
    const i0 = -ei.near, i1 = ei.far, o0 = -eo.far, o1 = eo.near;
    const ov = Math.max(0, Math.min(i1, o1) - Math.max(i0, o0));
    const o = [], cx = 250, Y0 = 220, k = 14, wd = rad(24), Dp = 200;
    const src = [cx - Dp * Math.cos(wd), Y0 - Dp * Math.sin(wd)], det = [cx + Dp * Math.cos(wd), Y0 - Dp * Math.sin(wd)];
    o.push(E('text', { x: 24, y: 40, class: 't-dim' }, 'Side view'));
    o.push(E('path', { d: `M30 ${Y0}H470`, class: 's-metal', 'stroke-width': 3 }));
    o.push(E('path', { d: P([src, [cx + i0 * k, Y0], [cx + i1 * k, Y0]], true), class: 'f-beam', opacity: .2 }));
    o.push(E('path', { d: P([det, [cx + o0 * k, Y0], [cx + o1 * k, Y0]], true), class: 'f-safe', opacity: .16 }));
    o.push(E('path', { d: P([src, [cx + i0 * k, Y0]]) + P([src, [cx + i1 * k, Y0]]), class: 's-beam', 'stroke-width': 1.2 }));
    o.push(E('path', { d: P([det, [cx + o0 * k, Y0]]) + P([det, [cx + o1 * k, Y0]]), class: 's-safe', 'stroke-width': 1.2 }));
    o.push(E('circle', { cx: n(src[0]), cy: n(src[1]), r: 4.5, class: 'f-beam' }) + E('rect', { x: n(det[0] - 5), y: n(det[1] - 8), width: 10, height: 16, rx: 2, class: 'f-safe' }));
    o.push(E('text', { x: n(src[0]), y: n(src[1] - 14), 'text-anchor': 'middle' }, 'source · DS'));
    o.push(E('text', { x: n(det[0]), y: n(det[1] - 14), 'text-anchor': 'middle' }, 'detector · anti-scatter'));
    o.push(E('path', { d: 'M480 30V280', class: 's-hair' }));

    // top view
    const tx = 720, ty = 160, r = 104, h = 52;
    o.push(E('text', { x: 504, y: 40, class: 't-dim' }, 'Top view'));
    o.push(`<defs><clipPath id="as-c"><circle cx="${tx}" cy="${ty}" r="${r}"/></clipPath></defs>`);
    o.push(E('circle', { cx: tx, cy: ty, r: r + 8, fill: '#1e2026', stroke: '#2c2f37' }) + E('circle', { cx: tx, cy: ty, r, fill: '#2a2d35', stroke: '#4a4e58' }));
    o.push(`<g clip-path="url(#as-c)">` +
      E('rect', { x: n(tx + i0 * k), y: ty - h, width: n((i1 - i0) * k), height: 2 * h, class: 'f-beam', opacity: .4 }) +
      E('rect', { x: n(tx + o0 * k), y: ty - h, width: n((o1 - o0) * k), height: 2 * h, class: 'f-safe', opacity: .22 }) +
      (ov > 0 ? E('rect', { x: n(tx + Math.max(i0, o0) * k), y: ty - h, width: n(ov * k), height: 2 * h, class: 'f-safe', opacity: .55 }) : '') + '</g>');
    o.push(E('rect', { x: n(tx + o0 * k), y: ty - h, width: n((o1 - o0) * k), height: 2 * h, class: 's-safe', fill: 'none', 'stroke-width': 1.4 }));
    o.push(E('rect', { x: n(tx + i0 * k), y: ty - h, width: n((i1 - i0) * k), height: 2 * h, class: 's-beam', fill: 'none', 'stroke-width': 1, 'stroke-dasharray': '4 3' }));
    // legend
    const lg = (y, cls, op, txt) => E('rect', { x: 870, y: y - 9, width: 12, height: 10, rx: 2, class: cls, opacity: op }) + E('text', { x: 888, y, style: 'font-size:11px' }, txt);
    o.push(lg(110, 'f-beam', .6, 'irradiated') + lg(132, 'f-safe', .3, 'observed') + lg(154, 'f-safe', .8, 'measured'));
    o.push(E('text', { x: 560, y: 80, class: 't-dim' }, 'beam →'));
    const svg = $('as-svg');
    svg.querySelectorAll(':scope > :not(title):not(desc)').forEach(x => x.remove());
    svg.insertAdjacentHTML('beforeend', o.join(''));

    $('as-l-irr').innerHTML = `${f2(Li)}<small>mm</small>`;
    $('as-l-obs').innerHTML = `${f2(Lo)}<small>mm</small>`;
    $('as-frac').innerHTML = `${(ov / Li * 100).toFixed(0)}<small>%</small>`;
    const st = $('as-status'), d = beta - DS;
    if (Math.abs(d) < 0.015) { st.className = 'status ok'; $('as-status-text').textContent = 'Slits matched'; $('as-message').textContent = 'irradiated ≈ observed area (mirror images on a flat sample)'; }
    else if (d > 0) { st.className = 'status warn'; $('as-status-text').textContent = 'Anti-scatter slit wider'; $('as-message').textContent = 'the detector also sees scatter from outside the irradiated area'; }
    else { st.className = 'status bad'; $('as-status-text').textContent = 'Anti-scatter slit narrower'; $('as-message').textContent = 'part of the irradiated area is not measured'; }
  }

  for (const id of ['p-tth', 'p-target', 'p-max']) $(id).addEventListener('input', renderP);
  $('as-open').addEventListener('input', renderAS);
  renderP();
  renderAS();
})();
