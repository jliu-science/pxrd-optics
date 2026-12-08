// Malvern Panalytical Empyrean iCore/MultiCore calculator.
// Reference values (mask tables, DS settings, automatic-mode relation) are from the manufacturer's
// instrument/software Help; irradiated length uses elementary diffraction geometry (R = 240 mm).
// They apply only to the documented iCore dual-mask configuration.
const PRIMARY_MASKS = [0.2, 0.3, 2, 14];
const SECONDARY_MASKS = [0.1, 0.3, 0.5, 2, 6, 14];
const FIXED_SLITS = [0.02, 0.03125, 0.0625, 0.125, 0.25, 0.5, 0.61];
const MAX_DIVERGENCE = 0.61;
const FIXED_SLIT_FRACTIONS = new Map([
  [0.02, '1/50'], [0.03125, '1/32'], [0.0625, '1/16'],
  [0.125, '1/8'], [0.25, '1/4'], [0.5, '1/2'], [0.61, '61/100']
]);
// Beam FWHM width W (mm) for each Mask 1 (rows) × Mask 2 (columns) pair.
const FWHM_WIDTHS = [
  [0.4, 0.9, 1.4, 2.5, 2.5, 2.5],
  [0.6, 0.9, 1.4, 2.6, 2.6, 2.6],
  [1.8, 2, 2.2, 3.7, 4.3, 4.3],
  [1.8, 2, 2.2, 3.7, 7.7, 15.7]
];
// Full axial beam footprint values from the iCore parameters table (mm).
// Rows and columns use the same primary and secondary mask order as FWHM_WIDTHS.
const AXIAL_FOOTPRINTS = [
  [0.7, 1.2, 1.8, 4.9, 4.9, 4.9],
  [0.8, 1.4, 2.0, 5.0, 5.0, 5.0],
  [3.5, 3.7, 3.9, 5.4, 6.7, 6.7],
  [3.5, 3.7, 3.9, 5.4, 9.4, 17.4]
];

const radians = value => value * Math.PI / 180;
const degrees = value => value * 180 / Math.PI;
const widthForMasks = (mask1, mask2) =>
  FWHM_WIDTHS[PRIMARY_MASKS.indexOf(mask1)]?.[SECONDARY_MASKS.indexOf(mask2)];
const footprintForMasks = (mask1, mask2) =>
  AXIAL_FOOTPRINTS[PRIMARY_MASKS.indexOf(mask1)]?.[SECONDARY_MASKS.indexOf(mask2)];

// Irradiated length (mm) for a fixed DS opening (degrees) at incident angle omega (degrees),
// point source at the 240 mm goniometer radius, flat sample on the axis.
function irradiatedLength(slit, omega) {
  const beamTerm = Math.sin(radians(omega)) / Math.tan(radians(slit) / 2);
  const cosine = Math.cos(radians(omega));
  return 240 / (beamTerm + cosine) + 240 / (beamTerm - cosine);
}

// Manufacturer's automatic-mode relation: DS opening (degrees) for a target length (mm).
function automaticSlitAngle(length, omega) {
  return 1.75 * degrees(Math.atan(Math.sin(radians(omega)) /
    (480 / length + Math.cos(radians(omega)))));
}

// Algebraic inverse of the automatic-mode relation at the largest opening (0.61°).
// This is a model estimate, not a measured instrument footprint.
function automaticLengthAtMax(omega) {
  const tangent = Math.tan(radians(MAX_DIVERGENCE / 1.75));
  return 480 / (Math.sin(radians(omega)) / tangent - Math.cos(radians(omega)));
}

function calculateSetup(input) {
  const { mode, diameter, startAngle, stopAngle, omegaOffset, fixedDS, targetLength, mask1, mask2 } = input;
  if (!Number.isFinite(diameter) || diameter <= 0) return { error: 'Enter a usable sample diameter greater than zero.' };
  if (!Number.isFinite(startAngle) || startAngle <= 0 || startAngle >= 180 ||
      !Number.isFinite(stopAngle) || stopAngle < startAngle || stopAngle >= 180)
    return { error: 'Enter scan angles with 0° < start ≤ stop < 180°.' };
  if (!Number.isFinite(omegaOffset)) return { error: 'Enter a valid ω offset.' };
  const omegaStart = startAngle / 2 + omegaOffset;
  const omegaStop = stopAngle / 2 + omegaOffset;
  if (omegaStart <= 0 || omegaStop >= 90) return { error: 'ω must remain between 0° and 90° across the scan.' };
  const width = widthForMasks(mask1, mask2);
  if (!Number.isFinite(width)) return { error: 'Choose listed values for both masks.' };
  const footprint = footprintForMasks(mask1, mask2);
  let length, dsStart, dsStop, nominalDsStart, nominalDsStop, estimatedLengthStop;
  if (mode === 'fixed') {
    if (!FIXED_SLITS.includes(fixedDS)) return { error: 'Choose a listed fixed DS.' };
    length = irradiatedLength(fixedDS, omegaStart);
    if (!Number.isFinite(length) || length <= 0)
      return { error: 'The fixed DS formula has no positive finite length at this scan start.' };
  } else if (mode === 'automatic') {
    if (!Number.isFinite(targetLength) || targetLength < 0.5 || targetLength > 20 ||
        Math.abs(targetLength * 2 - Math.round(targetLength * 2)) > 1e-9)
      return { error: 'Choose an automatic irradiated length from 0.5 to 20 mm in 0.5 mm steps.' };
    nominalDsStart = automaticSlitAngle(targetLength, omegaStart);
    nominalDsStop = automaticSlitAngle(targetLength, omegaStop);
    dsStart = Math.min(nominalDsStart, MAX_DIVERGENCE);
    dsStop = Math.min(nominalDsStop, MAX_DIVERGENCE);
    length = nominalDsStart > MAX_DIVERGENCE
      ? automaticLengthAtMax(omegaStart) : targetLength;
    estimatedLengthStop = nominalDsStop > MAX_DIVERGENCE
      ? automaticLengthAtMax(omegaStop) : targetLength;
  } else return { error: 'Choose fixed or automatic DS.' };

  // Sample-fit check uses the full axial footprint F (the whole beam on the sample); W (FWHM) is for reference
  const maxLength = footprint > diameter ? null : Math.sqrt(diameter ** 2 - footprint ** 2);
  const maxLengthFwhm = width > diameter ? null : Math.sqrt(diameter ** 2 - width ** 2);
  const maskWarning = footprint > diameter;
  const lengthWarning = maxLength !== null && length > maxLength;
  const capWarning = mode === 'automatic' && nominalDsStop > MAX_DIVERGENCE;
  return { width, footprint, length, maxLength, maxLengthFwhm, dsStart, dsStop, nominalDsStart, nominalDsStop,
    estimatedLengthStop, maskWarning, lengthWarning, capWarning,
    pass: mode === 'fixed' ? `Fixed at ${FIXED_SLIT_FRACTIONS.get(fixedDS)}°` : `Automatic at ${targetLength} mm` };
}
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const format = (value, digits = 2) => Number(value.toFixed(digits)).toString();
  const fixed2 = v => v.toFixed(2);
  const masksByMode = { fixed: [14, 6], automatic: [14, 2] };
  const state = { fixedDS: 0.125, mask1: 14, mask2: 6, soller: '0.04' };
  let previousMode = 'fixed';

  // Segmented button rows built from the reference lists
  function buildSeg(id, values, label, key) {
    const root = $(id);
    root.innerHTML = values.map(v => `<button type="button" role="radio" data-v="${v}">${label(v)}</button>`).join('');
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      state[key] = key === 'soller' ? b.dataset.v : Number(b.dataset.v);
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
  buildSeg('fixed-ds', FIXED_SLITS, v => v === MAX_DIVERGENCE ? 'Max' : FIXED_SLIT_FRACTIONS.get(v), 'fixedDS');
  buildSeg('mask1', PRIMARY_MASKS, v => v, 'mask1');
  buildSeg('mask2', SECONDARY_MASKS, v => v, 'mask2');
  buildSeg('soller', ['None', '0.02', '0.04'], v => v, 'soller');

  function renderCandidates(input, result) {
    const list = $('candidate-list');
    list.replaceChildren();
    if (result.error) { $('candidate-count').textContent = ''; return; }
    let count = 0;
    for (const mask1 of PRIMARY_MASKS) for (const mask2 of SECONDARY_MASKS) {
      const footprint = footprintForMasks(mask1, mask2);
      if (Math.hypot(footprint, result.length) > input.diameter + 1e-9) continue;
      count++;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (mask1 === input.mask1 && mask2 === input.mask2 ? ' active' : '');
      b.textContent = `${mask1} / ${mask2}`;
      b.title = `Mask 1 ${mask1} mm · Mask 2 ${mask2} mm · F ${format(footprint)} mm · W ${format(widthForMasks(mask1, mask2))} mm`;
      b.addEventListener('click', () => { state.mask1 = mask1; state.mask2 = mask2; render(); });
      list.append(b);
    }
    $('candidate-count').textContent = count ? `${count} of 24` : 'none';
    if (!count) list.innerHTML = '<p class="field-hint">No listed pair fits at these settings. Try a smaller DS or target length, a higher start angle, or a larger sample.</p>';
  }

  function sync(id, digits) {
    const v = Number($(id).value);
    $(id + '-out').textContent = digits === undefined ? String(v) : v.toFixed(digits);
  }

  function render() {
    const mode = $('mode-automatic').checked ? 'automatic' : 'fixed';
    if (mode !== previousMode) {
      masksByMode[previousMode] = [state.mask1, state.mask2];
      [state.mask1, state.mask2] = masksByMode[mode];
      previousMode = mode;
    }
    masksByMode[mode] = [state.mask1, state.mask2];
    $('fixed-ds-field').hidden = mode !== 'fixed';
    $('automatic-length-field').hidden = mode !== 'automatic';

    // keep stop ≥ start while dragging
    if (Number($('stop-angle').value) < Number($('start-angle').value)) { $('stop-angle').value = Math.ceil(Number($('start-angle').value)); UI.paintRange($('stop-angle')); }
    sync('diameter'); sync('start-angle'); sync('stop-angle'); sync('omega-offset', 1); sync('target-length', 1);
    paintSeg('fixed-ds', state.fixedDS); paintSeg('mask1', state.mask1); paintSeg('mask2', state.mask2); paintSeg('soller', state.soller);
    $('fixed-ds-out').textContent = state.fixedDS === MAX_DIVERGENCE ? 'Max · 0.61°' : `${FIXED_SLIT_FRACTIONS.get(state.fixedDS)}° · ${state.fixedDS}°`;
    $('mask1-out').textContent = state.mask1; $('mask2-out').textContent = state.mask2;
    $('soller-out').textContent = state.soller === 'None' ? 'none' : `${state.soller} rad`;

    const input = {
      mode, diameter: Number($('diameter').value), startAngle: Number($('start-angle').value),
      stopAngle: Number($('stop-angle').value), omegaOffset: Number($('omega-offset').value),
      fixedDS: state.fixedDS, targetLength: Number($('target-length').value),
      mask1: state.mask1, mask2: state.mask2
    };
    const result = calculateSetup(input);
    renderCandidates(input, result);
    drawFit(input, result);
    paintTables(input);
    $('pass-setting').textContent = mode === 'fixed'
      ? `Fixed at ${FIXED_SLIT_FRACTIONS.get(state.fixedDS)}°` : `Automatic at ${format(input.targetLength)} mm`;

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
    $('max-length-fwhm').innerHTML = result.maxLengthFwhm === null ? 'n/a' : `${fixed2(result.maxLengthFwhm)}<small>mm</small>`;
    $('max-length').className = result.lengthWarning || result.maskWarning ? 'over' : 'safe';
    const omegaStop = input.stopAngle / 2 + input.omegaOffset;
    if (mode === 'automatic') {
      $('ds-start').innerHTML = `${format(result.dsStart, 4)}°`;
      $('ds-stop').innerHTML = `${format(result.dsStop, 4)}°`;
      $('l-stop-label').textContent = 'Est. L at stop';
      $('actual-length-stop').innerHTML = `${fixed2(result.estimatedLengthStop)}<small>mm</small>`;
    } else {
      $('ds-start').innerHTML = $('ds-stop').innerHTML = `${state.fixedDS}°`;
      $('l-stop-label').textContent = 'L at stop';
      $('actual-length-stop').innerHTML = `${fixed2(irradiatedLength(state.fixedDS, omegaStop))}<small>mm</small>`;
    }

    if (result.maskWarning) {
      status.classList.add('bad');
      text.textContent = `Overfills by ${(result.footprint - input.diameter).toFixed(1)} mm`;
      msg.textContent = `Footprint F ${format(result.footprint)} mm is wider than D. Reduce the mask(s).`;
    } else if (result.lengthWarning) {
      status.classList.add('bad');
      text.textContent = `Overfills by ${(result.length - result.maxLength).toFixed(1)} mm`;
      msg.textContent = `L ${format(result.length)} mm exceeds √(D² − F²) = ${format(result.maxLength)} mm. ${mode === 'fixed' ? 'Use a smaller DS or a higher start angle.' : 'Lower the target length.'}`;
    } else if (result.capWarning) {
      status.classList.add('warn');
      text.textContent = 'Fits · DS at max by stop';
      msg.textContent = `DS demand reaches 0.61° before the stop; L falls to ${format(result.estimatedLengthStop)} mm there.`;
    } else {
      status.classList.add('ok');
      text.textContent = 'Fits sample';
      msg.textContent = `Diagonal √(L² + F²) = ${format(Math.hypot(result.length, result.footprint))} mm ≤ D`;
    }
  }

  // Top view at the scan start, to scale: sample circle D, patch F × L (beam along L), FWHM band W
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

  function renderReferenceTables() {
    const build = (id, caption, data) => {
      const head = '<tr><th scope="col">Mask 1 ↓ · Mask 2 →</th>' + SECONDARY_MASKS.map(m => `<th scope="col" class="n">${m}</th>`).join('') + '</tr>';
      const rows = PRIMARY_MASKS.map((m, i) => `<tr data-m1="${m}"><th scope="row">${m}</th>` + data[i].map((v, j) => `<td class="n" data-m2="${SECONDARY_MASKS[j]}">${v}</td>`).join('') + '</tr>').join('');
      $(id).innerHTML = `<caption>${caption}</caption><thead>${head}</thead><tbody>${rows}</tbody>`;
    };
    build('ref-fwhm', 'Beam width W (mm), listed as FWHM in the manual', FWHM_WIDTHS);
    build('ref-footprint', 'Full axial footprint F (mm)', AXIAL_FOOTPRINTS);
  }
  function paintTables(input) {
    document.querySelectorAll('#ref-fwhm td, #ref-footprint td').forEach(td => {
      const on = Number(td.parentNode.dataset.m1) === input.mask1 && Number(td.dataset.m2) === input.mask2;
      td.style.background = on ? 'var(--paper-2)' : '';
      td.style.fontWeight = on ? '600' : '';
    });
  }
  renderReferenceTables();

  for (const id of ['diameter', 'start-angle', 'stop-angle', 'omega-offset', 'target-length'])
    $(id).addEventListener('input', render);
  for (const id of ['mode-fixed', 'mode-automatic'])
    $(id).addEventListener('change', render);
  render();
}

if (typeof module !== 'undefined') module.exports = {
  PRIMARY_MASKS, SECONDARY_MASKS, FIXED_SLITS, FWHM_WIDTHS, AXIAL_FOOTPRINTS,
  FIXED_SLIT_FRACTIONS,
  irradiatedLength, automaticSlitAngle, automaticLengthAtMax, calculateSetup
};
