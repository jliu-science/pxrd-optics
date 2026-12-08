// PXRD Optics: Bragg–Brentano sample-fit calculator (flat sample, line focus).
// Everything is computed from first-principles geometry. Presets only fill in a few
// geometric dimensions of a lab instrument (radius, Soller acceptance, mask positions, slit steps).

const radians = value => value * Math.PI / 180;
const degrees = value => value * 180 / Math.PI;

// Instrument geometry presets: dimensions only, no lookup tables.
const PRESETS = {
  generic: {
    label: 'Generic Bragg–Brentano',
    masks: 'single', dsSteps: null, maskMax: 20
  },
  empyrean: {
    label: 'Empyrean-class, dual beam masks',
    radius: 240, soller: 0.03, sourceLength: 12,
    masks: 'dual', mask1Distance: 171.5, mask2Distance: 111,   // mask-to-sample distances, mm
    mask1Steps: [0.2, 0.3, 2, 14], mask2Steps: [0.1, 0.3, 0.5, 2, 6, 14],
    dsSteps: [0.02, 0.03125, 0.0625, 0.125, 0.25, 0.5, 0.61], maxDivergence: 0.61
  },
  xrdynamic: {
    label: 'XRDynamic-class, single beam mask',
    radii: [360, 400], sollers: [0.05, 0.025, 0.0125], maskOffset: 242.4,   // L_mask = R − 242.4 mm
    masks: 'single', dsSteps: null, maskMax: 13.7
  }
};
const DS_FRACTIONS = new Map([
  [0.02, '1/50'], [0.03125, '1/32'], [0.0625, '1/16'], [0.125, '1/8'], [0.25, '1/4'], [0.5, '1/2'], [1, '1'], [2, '2']
]);

// Irradiated length L (mm) for a DS opening (degrees) at incidence ω (degrees),
// point source at goniometer radius R, flat sample on the axis. Infinite once the beam passes the sample plane.
function irradiatedLength(slit, omega, radius = 240) {
  const beamTerm = Math.sin(radians(omega)) / Math.tan(radians(slit) / 2);
  const cosine = Math.cos(radians(omega));
  if (beamTerm - cosine <= 0) return Infinity;
  return radius / (beamTerm + cosine) + radius / (beamTerm - cosine);
}

// Geometric inverse: the DS opening (degrees) that gives a target L at ω. L rises monotonically with the opening.
function openingForLength(length, omega, radius = 240) {
  let lo = 0, hi = 2 * omega;   // at 2ω the far edge runs parallel to the sample
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (irradiatedLength(mid, omega, radius) > length) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

// Single mask behind an incident Soller slit of full acceptance α (rad):
// full footprint F = m + 2·L_mask·tan(α/2), beam width W = m + L_mask·tan(α/2).
function singleMaskBeam(opening, maskDistance, soller) {
  const t = Math.tan(soller / 2);
  return { footprint: opening + 2 * maskDistance * t, width: opening + maskDistance * t };
}

// Two masks behind a finite line source and a Soller slit: trace the rays that pass every aperture and
// the Soller acceptance, and take the outermost lit point on the sample as F/2.
// W follows the same convention as the single-mask case for the limiting mask, never beyond F.
function dualMaskBeam(mask1, mask2, g) {
  const R = g.radius, S = g.sourceLength / 2, T = Math.tan(g.soller / 2);
  const apertures = [[R - g.mask1Distance, mask1 / 2], [R - g.mask2Distance, mask2 / 2]];   // distance from source, half opening
  const lit = y => {
    let lo = Math.max(-S, y - R * T), hi = Math.min(S, y + R * T);
    for (const [x, a] of apertures) {
      const f = x / R, zA = (-a - y * f) / (1 - f), zB = (a - y * f) / (1 - f);
      lo = Math.max(lo, Math.min(zA, zB)); hi = Math.min(hi, Math.max(zA, zB));
    }
    return hi - lo > 1e-9;
  };
  let half = 0;
  for (let y = 0; y <= 30; y += 0.005) if (lit(y)) half = y;
  const footprint = 2 * half;
  const width = Math.min(footprint, mask1 + g.mask1Distance * T, mask2 + g.mask2Distance * T);
  return { footprint, width };
}

function geometryFor(preset, choice) {
  const p = PRESETS[preset];
  if (preset === 'empyrean') return Object.assign({}, p);
  if (preset === 'xrdynamic') {
    const radius = choice.radius, soller = choice.soller;
    return { radius, soller, masks: 'single', maskDistance: radius - p.maskOffset, maskMax: p.maskMax, maxDivergence: choice.maxDivergence };
  }
  return { radius: choice.radius, soller: choice.soller, masks: 'single', maskDistance: choice.maskDistance, maskMax: p.maskMax, maxDivergence: choice.maxDivergence };
}

function beamFor(g, input) {
  return g.masks === 'dual' ? dualMaskBeam(input.mask1, input.mask2, g) : singleMaskBeam(input.mask, g.maskDistance, g.soller);
}

function calculateSetup(g, input) {
  const { mode, diameter, startAngle, stopAngle, omegaOffset, fixedDS, targetLength } = input;
  const R = g.radius, maxDS = g.maxDivergence;
  if (!Number.isFinite(diameter) || diameter <= 0) return { error: 'Enter a usable sample diameter greater than zero.' };
  if (!Number.isFinite(startAngle) || startAngle <= 0 || startAngle >= 180 ||
      !Number.isFinite(stopAngle) || stopAngle < startAngle || stopAngle >= 180)
    return { error: 'Enter scan angles with 0° < start ≤ stop < 180°.' };
  if (!Number.isFinite(omegaOffset)) return { error: 'Enter a valid ω offset.' };
  const omegaStart = startAngle / 2 + omegaOffset;
  const omegaStop = stopAngle / 2 + omegaOffset;
  if (omegaStart <= 0 || omegaStop >= 90) return { error: 'ω must remain between 0° and 90° across the scan.' };
  const { width, footprint } = beamFor(g, input);
  if (!Number.isFinite(footprint)) return { error: 'Choose a valid beam mask.' };
  let length, lengthStop, dsStart, dsStop, nominalDsStart, nominalDsStop;
  if (mode === 'fixed') {
    if (!(fixedDS > 0)) return { error: 'Choose a divergence slit opening.' };
    length = irradiatedLength(fixedDS, omegaStart, R);
    lengthStop = irradiatedLength(fixedDS, omegaStop, R);
    if (!Number.isFinite(length)) return { error: 'At this scan start the beam runs past the sample plane: use a smaller DS or a higher start angle.' };
    dsStart = dsStop = fixedDS;
  } else if (mode === 'automatic') {
    if (!Number.isFinite(targetLength) || targetLength <= 0) return { error: 'Choose a target irradiated length.' };
    nominalDsStart = openingForLength(targetLength, omegaStart, R);
    nominalDsStop = openingForLength(targetLength, omegaStop, R);
    dsStart = Math.min(nominalDsStart, maxDS);
    dsStop = Math.min(nominalDsStop, maxDS);
    length = nominalDsStart > maxDS ? irradiatedLength(maxDS, omegaStart, R) : targetLength;
    lengthStop = nominalDsStop > maxDS ? irradiatedLength(maxDS, omegaStop, R) : targetLength;
  } else return { error: 'Choose fixed or automatic DS.' };

  // The fit check uses the full footprint F so the whole beam stays on a centred round sample; W is for reference
  const maxLength = footprint > diameter ? null : Math.sqrt(diameter ** 2 - footprint ** 2);
  const maxLengthWidth = width > diameter ? null : Math.sqrt(diameter ** 2 - width ** 2);
  const maskWarning = footprint > diameter;
  const lengthWarning = maxLength !== null && length > maxLength;
  const capWarning = mode === 'automatic' && nominalDsStop > maxDS;
  return { width, footprint, length, lengthStop, maxLength, maxLengthWidth, dsStart, dsStop, nominalDsStart, nominalDsStop,
    maskWarning, lengthWarning, capWarning };
}

// Largest single-mask opening whose footprint still fits with irradiated length L on a sample of diameter D
function largestSingleMask(g, diameter, length) {
  if (length >= diameter) return null;
  return Math.sqrt(diameter ** 2 - length ** 2) - 2 * g.maskDistance * Math.tan(g.soller / 2);
}

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const format = (value, digits = 2) => Number(value.toFixed(digits)).toString();
  const fixed2 = v => v.toFixed(2);
  const dsLabel = v => DS_FRACTIONS.has(v) ? `${DS_FRACTIONS.get(v)}°` : `${format(v, 3)}°`;
  // A preset can be opened with ?preset=empyrean|xrdynamic|generic or with #empyrean / #xrdynamic
  const presetFromUrl = () => {
    const q = new URLSearchParams(location.search).get('preset');
    const h = location.hash.slice(1);
    return [q, h].find(v => ['generic', 'empyrean', 'xrdynamic'].includes(v));
  };
  const state = {
    preset: presetFromUrl() || 'generic', fixedStep: 0.125, mask1: 14, mask2: 6,
    genSoller: 0.04, diffSoller: '0.04', pairsAll: false
  };
  const masksByMode = { fixed: [14, 6], automatic: [14, 2] };
  let previousMode = 'fixed';

  function buildSeg(id, values, label, onPick) {
    const root = $(id);
    root.innerHTML = values.map(v => `<button type="button" role="radio" data-v="${v}">${label(v)}</button>`).join('');
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      onPick(b.dataset.v);
      render();
    });
  }
  function paintSeg(id, value) {
    $(id).querySelectorAll('button').forEach(b => {
      const on = b.dataset.v === String(value);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on);
    });
  }
  const E = PRESETS.empyrean;
  buildSeg('preset', ['generic', 'empyrean', 'xrdynamic'], v => ({ generic: 'Generic', empyrean: 'Empyrean-class', xrdynamic: 'XRDynamic-class' })[v], v => {
    state.preset = v;
    try { history.replaceState(null, '', location.pathname + (v === 'generic' ? '' : '#' + v)); } catch (e) { /* sandboxed frame */ }   // shareable link to a preset
  });
  buildSeg('gen-soller', [0.0125, 0.02, 0.025, 0.03, 0.04, 0.05], v => v, v => { state.genSoller = Number(v); });
  buildSeg('fixed-ds', E.dsSteps, v => v === E.maxDivergence ? 'Max' : DS_FRACTIONS.get(v), v => { state.fixedStep = Number(v); });
  buildSeg('mask1', E.mask1Steps, v => v, v => { state.mask1 = Number(v); });
  buildSeg('mask2', E.mask2Steps, v => v, v => { state.mask2 = Number(v); });
  buildSeg('soller', ['None', '0.02', '0.04'], v => v, v => { state.diffSoller = v; });

  function sync(id, digits) {
    const v = Number($(id).value);
    $(id + '-out').textContent = digits === undefined ? String(v) : v.toFixed(digits);
  }

  function currentGeometry() {
    return geometryFor(state.preset, {
      radius: Number($('gen-radius').value),
      soller: state.genSoller,
      maskDistance: Number($('gen-mask-distance').value),
      maxDivergence: Number($('ds-max').value)
    });
  }

  function renderCandidates(g, input, result) {
    const list = $('candidate-list');
    list.replaceChildren();
    if (result.error) { $('candidate-count').textContent = ''; $('largest-mask').textContent = '—'; return; }
    if (g.masks !== 'dual') {
      const m = largestSingleMask(g, input.diameter, result.length);
      $('largest-mask').innerHTML = m === null || m <= 0 ? 'none fits' : `${fixed2(Math.min(m, g.maskMax))}<small>mm</small>${m > g.maskMax ? ' (full range)' : ''}`;
      return;
    }
    // Group the fitting pairs by footprint: in series the narrower mask limits F, so many pairs are equivalent
    const groups = new Map();
    let count = 0;
    for (const mask1 of E.mask1Steps) for (const mask2 of E.mask2Steps) {
      const beam = dualMaskBeam(mask1, mask2, g);
      if (Math.hypot(beam.footprint, result.length) > input.diameter + 1e-9) continue;
      count++;
      const key = fixed2(beam.footprint);
      if (!groups.has(key)) groups.set(key, { footprint: beam.footprint, pairs: [] });
      groups.get(key).pairs.push({ mask1, mask2, width: beam.width });
    }
    const rows = [...groups.values()].sort((p, q) => q.footprint - p.footprint);
    $('candidate-count').textContent = count ? `${count} of 24 pairs · ${rows.length} F` : 'none';
    if (!count) { list.innerHTML = '<p class="field-hint">No mask pair fits at these settings. Try a smaller DS or target length, a higher start angle, or a larger sample.</p>'; return; }
    const SHOWN = 4;   // the recommended footprint and the next three
    rows.forEach((row, i) => {
      const r = document.createElement('div');
      r.className = 'pair-row' + (i === 0 ? ' best' : '') + (i >= SHOWN ? ' extra' : '');
      if (i >= SHOWN && !state.pairsAll) r.hidden = true;
      const f = document.createElement('span');
      f.className = 'pair-f';
      f.innerHTML = `F ${fixed2(row.footprint)}<small> mm</small>` + (i === 0 ? '<span class="pair-tag">Recommended</span>' : '');
      const pills = document.createElement('span');
      pills.className = 'pills';
      for (const p of row.pairs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill' + (p.mask1 === input.mask1 && p.mask2 === input.mask2 ? ' active' : '');
        btn.textContent = `${p.mask1} / ${p.mask2}`;
        btn.title = `Mask 1 ${p.mask1} mm · Mask 2 ${p.mask2} mm · F ${fixed2(row.footprint)} mm · W ${fixed2(p.width)} mm`;
        btn.addEventListener('click', () => { state.mask1 = p.mask1; state.mask2 = p.mask2; render(); });
        pills.append(btn);
      }
      r.append(f, pills);
      list.append(r);
    });
    if (rows.length > SHOWN) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'pair-more';
      more.textContent = state.pairsAll ? 'Show fewer' : `Show all (${rows.length - SHOWN} more)`;
      more.addEventListener('click', () => { state.pairsAll = !state.pairsAll; render(); });
      list.append(more);
    }
  }

  function render() {
    const preset = state.preset, dual = preset === 'empyrean', stepped = dual;
    // XRDynamic-class: the measurement software sets the DS, so only the beam mask is calculated (assets/mask-calc.js)
    const xrd = preset === 'xrdynamic';
    $('fit-bench').hidden = xrd; $('fit-after').hidden = xrd; $('xrd-bench').hidden = !xrd;
    paintSeg('preset', preset);
    if (xrd) {
      $('spec-text').textContent = 'XRDynamic-class geometry · line focus · beam mask only; the measurement software sets the divergence slit';
      return;
    }
    const mode = $('mode-automatic').checked ? 'automatic' : 'fixed';
    if (dual) {
      if (mode !== previousMode) {
        masksByMode[previousMode] = [state.mask1, state.mask2];
        [state.mask1, state.mask2] = masksByMode[mode];
      }
      masksByMode[mode] = [state.mask1, state.mask2];
    }
    previousMode = mode;

    // show the controls that belong to this preset
    $('gen-geometry').hidden = preset !== 'generic';
    $('emp-geometry').hidden = preset !== 'empyrean';
    $('dual-masks').hidden = !dual;
    $('single-mask').hidden = dual;
    $('fixed-ds-steps').hidden = !(mode === 'fixed' && stepped);
    $('fixed-ds-free').hidden = !(mode === 'fixed' && !stepped);
    $('automatic-length-field').hidden = mode !== 'automatic';
    $('ds-max-field').hidden = stepped || mode !== 'automatic';
    $('mask').max = PRESETS.generic.maskMax;
    if (Number($('mask').value) > Number($('mask').max)) $('mask').value = $('mask').max;
    UI.paintRange($('mask'));

    if (Number($('stop-angle').value) < Number($('start-angle').value)) { $('stop-angle').value = Math.ceil(Number($('start-angle').value)); UI.paintRange($('stop-angle')); }
    ['diameter', 'start-angle', 'stop-angle', 'gen-radius', 'gen-mask-distance'].forEach(id => sync(id));
    sync('omega-offset', 1); sync('target-length', 1); sync('mask', 1); sync('ds-free', 3); sync('ds-max', 2);
    paintSeg('gen-soller', state.genSoller);
    paintSeg('fixed-ds', state.fixedStep); paintSeg('mask1', state.mask1); paintSeg('mask2', state.mask2); paintSeg('soller', state.diffSoller);
    $('gen-soller-out').textContent = `${state.genSoller} rad`;
    $('fixed-ds-out').textContent = state.fixedStep === E.maxDivergence ? 'Max · 0.61°' : `${DS_FRACTIONS.get(state.fixedStep)}° · ${state.fixedStep}°`;
    $('mask1-out').textContent = state.mask1; $('mask2-out').textContent = state.mask2;
    $('soller-out').textContent = state.diffSoller === 'None' ? 'none' : `${state.diffSoller} rad`;

    const g = currentGeometry();
    $('spec-text').textContent = preset === 'empyrean'
      ? 'Empyrean-class geometry · R = 240 mm · incident Soller 0.03 rad · dual beam masks at 171.5 and 111 mm'
      : `Generic geometry · R = ${g.radius} mm · incident Soller ${g.soller} rad · beam mask ${format(g.maskDistance, 1)} mm before the sample`;

    const input = {
      mode, diameter: Number($('diameter').value), startAngle: Number($('start-angle').value),
      stopAngle: Number($('stop-angle').value), omegaOffset: Number($('omega-offset').value),
      fixedDS: stepped ? state.fixedStep : Number($('ds-free').value), targetLength: Number($('target-length').value),
      mask1: state.mask1, mask2: state.mask2, mask: Number($('mask').value)
    };
    const result = calculateSetup(g, input);
    renderCandidates(g, input, result);
    drawFit(input, result);
    $('pass-setting').textContent = mode === 'fixed' ? `Fixed at ${dsLabel(input.fixedDS)}` : `Automatic at ${format(input.targetLength)} mm`;

    const status = $('status'), text = $('status-text'), msg = $('message');
    status.className = 'status';
    const dash = ['fxl', 'width', 'max-length', 'max-length-fwhm', 'ds-start', 'ds-stop', 'actual-length-stop'];
    if (result.error) {
      status.classList.add('warn'); text.textContent = 'Check input'; msg.textContent = result.error;
      dash.forEach(id => { $(id).textContent = '—'; });
      return;
    }
    $('fxl').innerHTML = `${fixed2(result.footprint)} × ${fixed2(result.length)}<small>mm</small>`;
    $('width').innerHTML = `${fixed2(result.width)}<small>mm</small>`;
    $('max-length').innerHTML = result.maxLength === null ? 'n/a' : `${fixed2(result.maxLength)}<small>mm</small>`;
    $('max-length-fwhm').innerHTML = result.maxLengthWidth === null ? 'n/a' : `${fixed2(result.maxLengthWidth)}<small>mm</small>`;
    $('max-length').className = result.lengthWarning || result.maskWarning ? 'over' : 'safe';
    $('ds-start').innerHTML = `${format(result.dsStart, 4)}°`;
    $('ds-stop').innerHTML = `${format(result.dsStop, 4)}°`;
    $('l-stop-label').textContent = mode === 'automatic' ? 'Est. L at stop' : 'L at stop';
    $('actual-length-stop').innerHTML = Number.isFinite(result.lengthStop) ? `${fixed2(result.lengthStop)}<small>mm</small>` : '∞';

    const fix = g.masks === 'dual' ? 'Reduce the mask(s).' : 'Reduce the mask opening.';
    if (result.maskWarning) {
      status.classList.add('bad');
      text.textContent = `Overfills by ${(result.footprint - input.diameter).toFixed(1)} mm`;
      msg.textContent = `Footprint F ${format(result.footprint)} mm is wider than D. ${fix}`;
    } else if (result.lengthWarning) {
      status.classList.add('bad');
      text.textContent = `Overfills by ${(result.length - result.maxLength).toFixed(1)} mm`;
      msg.textContent = `L ${format(result.length)} mm exceeds √(D² − F²) = ${format(result.maxLength)} mm. ${mode === 'fixed' ? 'Use a smaller DS or a higher start angle.' : 'Lower the target length.'}`;
    } else if (result.capWarning) {
      status.classList.add('warn');
      text.textContent = 'Fits · DS at max by stop';
      msg.textContent = `DS demand reaches ${format(g.maxDivergence)}° before the stop; L falls to ${format(result.lengthStop)} mm there.`;
    } else {
      status.classList.add('ok');
      text.textContent = 'Fits sample';
      msg.textContent = `Diagonal √(L² + F²) = ${format(Math.hypot(result.length, result.footprint))} mm ≤ D`;
    }
  }

  // Top view at the scan start, to scale: sample circle D, patch F × L (beam along L), width band W
  function drawFit(input, result) {
    const svg = $('fit-svg');
    svg.querySelectorAll(':scope > :not(title)').forEach(node => node.remove());
    if (result.error) return;
    const E = UI.el, n = UI.n;
    const D = input.diameter, F = result.footprint, W = result.width, L = result.length;
    const s = 236 / Math.max(D, Math.hypot(L, F), 1);
    const cx = 270, cy = 168, r = D * s / 2, hl = L * s / 2, hf = F * s / 2, hw = W * s / 2;
    const fits = !result.maskWarning && !result.lengthWarning;
    const below = Math.max(r, hf), left = Math.max(r, hl);
    const box = (h, cls, extra) => E('rect', Object.assign({ x: cx - hl, y: cy - h, width: 2 * hl, height: 2 * h, class: cls }, extra || {}));
    svg.insertAdjacentHTML('beforeend', [
      `<defs><clipPath id="fit-in"><circle cx="${cx}" cy="${cy}" r="${n(r)}"/></clipPath><mask id="fit-out"><rect width="520" height="340" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${n(r)}" fill="#000"/></mask></defs>`,
      E('circle', { cx, cy, r: r + 9, fill: '#1e2026', stroke: '#2c2f37' }),
      E('circle', { cx, cy, r, fill: '#2a2d35', stroke: '#4a4e58', 'stroke-width': 1 }),
      box(hf, 'f-beam', { opacity: .3, 'clip-path': 'url(#fit-in)' }),
      box(hf, 'f-over', { opacity: .55, mask: 'url(#fit-out)' }),
      box(hw, 'f-beam', { opacity: .42, 'clip-path': 'url(#fit-in)' }),
      E('path', { d: `M${n(cx - hl)} ${n(cy - hw)}H${n(cx + hl)}M${n(cx - hl)} ${n(cy + hw)}H${n(cx + hl)}`, class: 's-beam', 'stroke-dasharray': '4 4', 'stroke-width': 1 }),
      box(hf, fits ? 's-beam' : 's-over', { 'stroke-width': 1.4, fill: 'none' }),
      E('path', { d: `M${n(cx - hl)} ${n(cy + hf)}L${n(cx + hl)} ${n(cy - hf)}`, class: fits ? 's-dim' : 's-over', 'stroke-dasharray': '2 4' }),
      E('path', { d: `M28 ${cy}H62`, class: 's-beam', 'stroke-width': 1.2 }), E('path', { d: `M62 ${cy}l-6 -3.5v7z`, class: 'f-beam' }),
      E('text', { x: 28, y: cy - 10, class: 't-dim' }, 'beam'),
      UI.dim(cx - hl, n(cy + below + 18), cx + hl, n(cy + below + 18)),
      E('text', { x: cx, y: n(cy + below + 36), 'text-anchor': 'middle' }, `<tspan class="t-sym" style="font-size:15px">L</tspan><tspan dx="6" class="t-num">${fixed2(L)}</tspan>`),
      UI.dim(n(cx + left + 20), cy - hf, n(cx + left + 20), cy + hf),
      E('text', { x: n(cx + left + 30), y: cy + 5 }, `<tspan class="t-sym" style="font-size:15px">F</tspan><tspan dx="6" class="t-num">${fixed2(F)}</tspan>`),
      E('text', { x: n(cx + left + 30), y: cy + 24, class: 't-dim' }, `W ${fixed2(W)}`),
      E('text', { x: cx, y: n(cy - r - 18), 'text-anchor': 'middle' }, `<tspan class="t-sym" style="font-size:15px">D</tspan><tspan dx="6" class="t-num">${fixed2(D)}</tspan>`)
    ].join(''));
  }

  for (const id of ['diameter', 'start-angle', 'stop-angle', 'omega-offset', 'target-length', 'gen-radius', 'gen-mask-distance', 'mask', 'ds-free', 'ds-max'])
    $(id).addEventListener('input', render);
  window.addEventListener('hashchange', () => {
    const p = ({ '#empyrean': 'empyrean', '#xrdynamic': 'xrdynamic' })[location.hash];
    if (p) { state.preset = p; render(); }
  });
  for (const id of ['mode-fixed', 'mode-automatic'])
    $(id).addEventListener('change', render);
  render();
}

if (typeof module !== 'undefined') module.exports = {
  PRESETS, DS_FRACTIONS, irradiatedLength, openingForLength, singleMaskBeam, dualMaskBeam,
  geometryFor, calculateSetup, largestSingleMask
};
