(() => {
  'use strict';

  // Common fractional DS openings (degrees). The sizes fitted to a given instrument vary.
  const openings = [
    { degrees: 0.03125, label: '1/32°' },
    { degrees: 0.0625, label: '1/16°' },
    { degrees: 0.125, label: '1/8°' },
    { degrees: 0.25, label: '1/4°' },
    { degrees: 0.5, label: '1/2°' },
    { degrees: 1, label: '1°' }
  ];
  const $ = id => document.getElementById(id);
  const rad = d => d * Math.PI / 180;
  const E = UI.el, P = UI.path, n = UI.n;
  const f2 = v => v.toFixed(2);

  // Landing distances of the two limiting rays from the goniometer centre: point source at R,
  // flat sample on the axis, opening alpha (deg), incidence omega (deg). near = source side.
  function ends(alpha, omega, R) {
    const c = 1 / Math.tan(rad(alpha / 2)), s = Math.sin(rad(omega)), k = Math.cos(rad(omega));
    const near = R / (s * c + k), far = R / (s * c - k);
    return { near, far: far > 0 && Number.isFinite(far) ? far : Infinity };
  }

  let selected = 0.125;
  const seg = $('ds-fixed');
  seg.innerHTML = openings.map(o => `<button type="button" role="radio" data-v="${o.degrees}">${o.label.replace('°', '')}</button>`).join('');
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { selected = Number(b.dataset.v); render(); } });

  function render() {
    const twoTheta = Number($('ds-angle').value), R = Number($('ds-radius').value), S = Number($('ds-sample').value);
    const omega = twoTheta / 2;
    $('ds-angle-out').textContent = twoTheta;
    $('ds-radius-out').textContent = R;
    $('ds-sample-out').textContent = S.toFixed(1);
    $('ds-table-angle').textContent = `2θ = ${twoTheta}°`;
    const cur = openings.find(o => o.degrees === selected);
    $('ds-fixed-out').textContent = `${cur.label} · ${cur.degrees}°`;
    seg.querySelectorAll('button').forEach(b => { const on = Number(b.dataset.v) === selected; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); });

    // table of every opening
    const rows = openings.map(o => { const e = ends(o.degrees, omega, R); return { o, L: e.near + e.far }; });
    const maxL = Math.max(...rows.filter(r => Number.isFinite(r.L)).map(r => r.L), 1);
    $('ds-rows').innerHTML = rows.map(r => `<tr data-v="${r.o.degrees}"${r.o.degrees === selected ? ' class="sel" aria-current="true"' : ''}>
      <th scope="row">${r.o.label}</th><td class="n">${Number.isFinite(r.L) ? f2(r.L) : '—'}</td>
      <td class="bar"><span class="b" style="width:${Number.isFinite(r.L) ? Math.max(2, 100 * r.L / maxL) : 100}%"></span></td></tr>`).join('');

    const e = ends(selected, omega, R), L = e.near + e.far, finite = Number.isFinite(L);
    $('ds-omega').innerHTML = `${omega.toFixed(2)}<small>°</small>`;
    $('ds-length').innerHTML = finite ? `${f2(L)}<small>mm</small>` : 'not intercepted';
    $('ds-sample-v').innerHTML = `${S.toFixed(1)}<small>mm</small>`;
    const oNear = Math.max(0, e.near - S / 2), oFar = Math.max(0, e.far - S / 2);
    $('ds-over').innerHTML = finite ? `${f2(oNear)} / ${f2(oFar)}<small>mm</small>` : '—';
    $('ds-over').className = finite && (oNear > 0 || oFar > 0) ? 'over' : '';

    const status = $('status');
    status.className = 'status';
    if (!finite) {
      status.classList.add('bad');
      $('status-text').textContent = 'Beam not intercepted';
      $('message').textContent = 'ω is smaller than half the opening: the lower limiting ray misses the sample plane.';
    } else if (oNear > 0 || oFar > 0) {
      status.classList.add('bad');
      $('status-text').textContent = `Beyond the sample by ${f2(oNear + oFar)} mm`;
      $('message').textContent = 'The beam reaches the holder at this angle. Use a smaller DS or start higher.';
    } else {
      status.classList.add('ok');
      $('status-text').textContent = 'Within the sample';
      $('message').textContent = `L ${f2(L)} mm ≤ ${S.toFixed(1)} mm · weak tails may extend farther`;
    }
    draw(e, S, omega, finite);
  }

  function draw(e, S, omega, finite) {
    const svg = $('ds-svg');
    svg.querySelectorAll(':scope > :not(title):not(desc)').forEach(x => x.remove());
    const cx = 330, Y0 = 232, TY = 410, hs = S / 2;
    const reach = finite ? Math.max(hs, e.near, e.far) : Math.max(hs * 1.6, e.near);
    const k = Math.min(286 / reach, 92 / hs);
    const xN = cx - e.near * k, xF = finite ? cx + e.far * k : 640;
    const w = (6 + 0.85 * omega) * Math.PI / 180, Dp = 300;   // incidence drawn exaggerated; lengths to scale
    const src = [cx - Dp * Math.cos(w), Y0 - Dp * Math.sin(w)];
    const o = [];

    // ── side view ──
    o.push(E('text', { x: 24, y: 40, class: 't-dim' }, 'Side view · scattering plane'));
    o.push(E('path', { d: P([src, [xN, Y0], [Math.min(xF, 640), Y0]], true), class: 'f-beam', opacity: .16 }));
    o.push(E('path', { d: P([src, [xN, Y0]]) + P([src, [Math.min(xF, 640), Y0]]), class: 's-beam', 'stroke-width': 1.3 }));
    o.push(E('path', { d: P([src, [cx, Y0]]), class: 's-beam', 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: .6 }));
    // DS blades at 40 % of the way, perpendicular to the central ray, just outside the fan
    const t = 0.33, px = src[0] + (cx - src[0]) * t, py = src[1] + (Y0 - src[1]) * t;
    const aN = Math.atan2(Y0 - src[1], xN - src[0]), aF = Math.atan2(Y0 - src[1], Math.min(xF, 640) - src[0]);
    const half = Math.max(Math.abs(aN - aF) / 2 * Dp * t, 1.5);
    const nx = -Math.sin(w), ny = -Math.cos(w);  // unit normal to the central ray (pointing up-left)
    const blade = (sgn) => P([[px + nx * sgn * (half + 1), py + ny * sgn * (half + 1)], [px + nx * sgn * (half + 13), py + ny * sgn * (half + 13)]]);
    o.push(E('path', { d: blade(1) + blade(-1), class: 's-metal', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    o.push(E('text', { x: n(px + nx * 26 - 4), y: n(py + ny * 26 - 4), 'text-anchor': 'end' }, 'DS'));
    o.push(E('circle', { cx: n(src[0]), cy: n(src[1]), r: 5, class: 'f-beam' }));
    o.push(E('text', { x: n(src[0] + 10), y: n(src[1] - 10) }, 'source'));
    // holder and sample along the surface
    o.push(E('path', { d: `M14 ${Y0}H626`, class: 's-metal', 'stroke-width': 4 }));
    o.push(E('path', { d: `M${n(cx - hs * k)} ${Y0}H${n(cx + hs * k)}`, class: 's-safe', 'stroke-width': 4 }));
    if (xN < cx - hs * k) o.push(E('path', { d: `M${n(xN)} ${Y0}H${n(cx - hs * k)}`, class: 's-over', 'stroke-width': 4 }));
    if (xF > cx + hs * k) o.push(E('path', { d: `M${n(cx + hs * k)} ${Y0}H${n(Math.min(xF, 626))}`, class: 's-over', 'stroke-width': 4 }));
    o.push(E('text', { x: 626, y: Y0 - 10, 'text-anchor': 'end', class: 't-dim' }, 'holder'));
    o.push(E('text', { x: n(cx - hs * k + 2), y: Y0 + 17, class: 't-safe', style: 'font-size:11px' }, 'sample'));
    // ω arc
    const ar = 46;
    o.push(E('path', { d: `M${cx - ar} ${Y0}A${ar} ${ar} 0 0 1 ${n(cx - ar * Math.cos(w))} ${n(Y0 - ar * Math.sin(w))}`, class: 's-dim' }));
    o.push(E('text', { x: cx - ar - 8, y: Y0 - 8, 'text-anchor': 'end', class: 't-sym', style: 'font-size:14px' }, 'ω'));
    // L dimension
    if (finite) {
      o.push(UI.dim(xN, Y0 + 30, xF, Y0 + 30));
      o.push(E('text', { x: n((xN + xF) / 2), y: Y0 + 50, 'text-anchor': 'middle' }, `<tspan class="t-sym" style="font-size:15px">L</tspan><tspan dx="6" class="t-num">${f2(e.near + e.far)} mm</tspan>`));
    }

    // ── top view ──
    o.push(E('path', { d: 'M24 298H616', class: 's-hair' }));
    o.push(E('text', { x: 24, y: 322, class: 't-dim' }, 'Top view · round sample'));
    const r = hs * k, hw = r * 0.42;
    o.push(`<defs><clipPath id="tv-in"><circle cx="${cx}" cy="${TY}" r="${n(r)}"/></clipPath><mask id="tv-out"><rect width="640" height="540" fill="#fff"/><circle cx="${cx}" cy="${TY}" r="${n(r)}" fill="#000"/></mask></defs>`);
    o.push(E('rect', { x: n(cx - r - 26), y: n(TY - r - 14), width: n(2 * r + 52), height: n(2 * r + 28), rx: 8, fill: '#1e2026', stroke: '#2c2f37' }));
    o.push(E('circle', { cx, cy: TY, r, fill: '#2a2d35', stroke: '#4a4e58' }));
    const pr = { x: n(xN), y: n(TY - hw), width: n(Math.min(xF, 640) - xN), height: n(2 * hw) };
    o.push(E('rect', Object.assign({ class: 'f-beam', opacity: .34, 'clip-path': 'url(#tv-in)' }, pr)));
    o.push(E('rect', Object.assign({ class: 'f-over', opacity: .55, mask: 'url(#tv-out)' }, pr)));
    o.push(E('rect', Object.assign({ class: finite && xN >= cx - r - 0.5 && xF <= cx + r + 0.5 ? 's-beam' : 's-over', fill: 'none', 'stroke-width': 1.2 }, pr)));
    o.push(E('path', { d: `M${n(xN)} ${n(TY - hw)}V${n(TY + hw)}`, class: 's-hair' }));
    o.push(E('path', { d: `M40 ${TY}H84`, class: 's-beam', 'stroke-width': 1.2 }), E('path', { d: `M84 ${TY}l-6 -3.5v7z`, class: 'f-beam' }));
    o.push(E('text', { x: 40, y: TY - 10, class: 't-dim' }, 'beam'));
    o.push(UI.dim(n(cx + r + 40), n(TY - hw), n(cx + r + 40), n(TY + hw)));
    o.push(E('text', { x: n(cx + r + 48), y: TY + 4 }, '<tspan class="t-sym" style="font-size:14px">W</tspan><tspan dx="5" class="t-dim">beam mask</tspan>'));
    o.push(E('text', { x: cx, y: n(TY + r + 32), 'text-anchor': 'middle', class: 't-dim' }, `sample ${S.toFixed(1)} mm`));
    svg.insertAdjacentHTML('beforeend', o.join(''));
  }

  $('ds-rows').addEventListener('click', e => { const tr = e.target.closest('tr[data-v]'); if (tr) { selected = Number(tr.dataset.v); render(); } });
  for (const id of ['ds-angle', 'ds-radius', 'ds-sample']) $(id).addEventListener('input', render);
  render();
})();
