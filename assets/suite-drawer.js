/* Suite drawer: a shared "I-IV" switcher for the four companion sites.
   Copy this file unchanged into each repository and set CURRENT_VOLUME only.
   Load it with <script src="assets/suite-drawer.js" defer></script>; it attaches
   to the first <header> on the page (after its .brand link when there is one). */
(() => {
  const CURRENT_VOLUME = 3;

  const VOLUMES = [
    { n: 'I', title: 'Crystallography Simulators', sub: 'Real-to-reciprocal space & 3D Ewald sphere',
      url: 'https://jliu-science.github.io/crystallography-simulators/', live: true, art: 'ewald' },
    { n: 'II', title: 'Crystallographic Groups', sub: '7 crystal systems, 32 point & 230 space groups',
      url: 'https://jliu-science.github.io/crystallographic-groups/', live: false, art: 'groups' },
    { n: 'III', title: 'PXRD Optics', sub: 'Bragg–Brentano optics & sample-fit calculator',
      url: 'https://jliu-science.github.io/pxrd-optics/', live: true, art: 'optics' },
    { n: 'IV', title: 'XRD Data Bridge', sub: 'Self-driving lab conversion & autonomous QC',
      url: 'https://jliu-science.github.io/XRD-data-bridge/', live: true, art: 'peaks' },
  ];
  const SUITE = 'J. Liu · Crystallography & Diffraction Suite';

  const ART = {
    ewald: `<circle cx="100" cy="39" r="29" fill="none" stroke="#e5b567" stroke-opacity=".85"/>
      <g fill="#ebe8e0" fill-opacity=".28">${[30,48,66,84,102,120,138,156].map(x => [16,34,52,70].map(y => `<circle cx="${x}" cy="${y}" r="1"/>`).join('')).join('')}</g>
      <g stroke="#e5b567" stroke-opacity=".5"><path d="M71 39L120 18M71 39L126 52M71 39H129"/></g>
      <circle cx="71" cy="39" r="2" fill="#e5b567"/>`,
    groups: `<circle cx="100" cy="39" r="26" fill="none" stroke="#c8ccd4" stroke-opacity=".45"/>
      <circle cx="100" cy="39" r="16" fill="none" stroke="#c8ccd4" stroke-opacity=".25"/>
      <g stroke-opacity=".9"><path d="M68 39H132" stroke="#5a86ad"/><path d="M100 7V71" stroke="#5a86ad"/>
      <path d="M78 17L122 61M122 17L78 61" stroke="#6cb8a6"/></g>
      <circle cx="100" cy="39" r="2.4" fill="#ebe8e0"/>`,
    optics: `<path d="M20 31H78M20 47H78" stroke="#e5b567" stroke-opacity=".12"/>
      <path d="M30 39H72" stroke="#e5b567" stroke-width="1.2"/><path d="M72 35.5l7 3.5-7 3.5z" fill="#e5b567"/>
      <circle cx="112" cy="39" r="28" fill="#1d2027" stroke="#3a3f4a"/>
      <rect x="92" y="31" width="40" height="16" fill="rgba(229,181,103,.22)" stroke="#e5b567"/>
      <path d="M92 35H132M92 43H132" stroke="#e5b567" stroke-opacity=".4" stroke-dasharray="2 2"/>`,
    peaks: `<path d="M18 62H182" stroke="#5b5f66"/><path d="M18 14V62" stroke="#5b5f66" stroke-opacity=".6"/>
      <path d="M18 60L50 59L58 46L64 59L92 58L100 18L108 58L134 59L142 40L150 59L182 60" fill="none" stroke="#6cb8a6"/>
      <path d="M100 11l3 3-3 3-3-3z" fill="#e06a4f"/>`,
  };

  const CSS = `
.sd-trigger { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; margin-left: -24px;
  border: 1px solid rgba(20,21,24,.14); border-radius: 5px; background: transparent; cursor: pointer;
  font: 400 11px/1 "IBM Plex Mono", ui-monospace, monospace; color: #5b5f66; white-space: nowrap;
  transition: border-color .15s, color .15s, background .15s; }
.sd-trigger:hover, .sd-trigger:focus-visible { border-color: #141518; color: #141518; outline: none; }
.sd-trigger[aria-expanded="true"] { background: #f1f0ec; border-color: #141518; color: #141518; }
.sd-trigger svg { width: 10px; height: 10px; flex: none; }
.sd-trigger .sd-caret { display: inline-block; font-size: 9px; transition: transform .2s; }
.sd-trigger[aria-expanded="true"] .sd-caret { transform: rotate(180deg); }
.sd-drawer { position: absolute; left: 0; right: 0; top: 100%; z-index: 30; background: #fff;
  border-bottom: 1px solid rgba(20,21,24,.12); box-shadow: 0 10px 28px rgba(20,21,24,.06);
  opacity: 0; transform: translateY(-6px); visibility: hidden; max-height: calc(100vh - 56px); overflow-y: auto; overscroll-behavior: contain;
  transition: opacity .18s, transform .18s, visibility 0s linear .18s; }
.sd-drawer.open { opacity: 1; transform: none; visibility: visible; transition: opacity .18s, transform .18s; }
.sd-inner { max-width: var(--wrap, 1200px); margin: 0 auto; padding: 18px 32px 24px; box-sizing: border-box; }
.sd-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 14px; }
.sd-suite { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 11px/1 "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .08em; text-transform: uppercase; color: #6b7078; }
.sd-close { flex: none; white-space: nowrap; border: 0; background: transparent; padding: 4px 0; cursor: pointer; font: 400 11px/1 "IBM Plex Mono", ui-monospace, monospace; color: #6b7078; }
.sd-close:hover, .sd-close:focus-visible { color: #141518; outline: none; text-decoration: underline; text-underline-offset: 3px; }
.sd-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
.sd-card { display: block; height: 100%; box-sizing: border-box; border: 1px solid rgba(20,21,24,.1); border-radius: 8px; overflow: hidden;
  background: #fff; color: inherit; text-decoration: none; transition: border-color .15s, transform .15s; }
a.sd-card:hover, a.sd-card:focus-visible { border-color: rgba(20,21,24,.35); transform: translateY(-1px); outline: none; }
.sd-card.current { border: 1.5px solid #141518; }
.sd-card.soon { cursor: default; }
.sd-card.soon .sd-view svg { opacity: .45; }
.sd-view { display: block; height: 78px; background: #111317; }
.sd-view svg { display: block; width: 100%; height: 100%; }
.sd-text { display: block; padding: 10px 12px 12px; }
.sd-no { display: flex; justify-content: space-between; align-items: center; font: 400 11px/1 "IBM Plex Mono", ui-monospace, monospace; color: #6b7078; }
.sd-tag { font: 500 10px/1 "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .08em; text-transform: uppercase; color: #1f5e56; }
.sd-card.soon .sd-tag { color: #9e9fa4; }
.sd-title { display: block; margin-top: 8px; font: 600 14px/1.3 Inter, "Helvetica Neue", system-ui, sans-serif; color: #141518; }
.sd-sub { display: block; margin-top: 3px; font: 400 12px/1.4 Inter, "Helvetica Neue", system-ui, sans-serif; color: #5b5f66; }
@media (max-width: 960px) { .sd-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .sd-trigger { margin-left: -8px; } .sd-inner { padding: 16px 18px 20px; } }
@media (max-width: 560px) { .sd-grid { grid-template-columns: 1fr; } .sd-view { height: 64px; } }
@media (max-width: 420px) { .sd-trigger .sd-label { display: none; } }
@media (prefers-reduced-motion: reduce) { .sd-drawer, .sd-trigger .sd-caret, .sd-card { transition: none; } }`;

  function init() {
    const header = document.querySelector('header');
    if (!header || header.querySelector('.sd-trigger')) return;
    const total = VOLUMES.length;
    const cur = VOLUMES[CURRENT_VOLUME - 1];

    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    if (getComputedStyle(header).position === 'static') header.style.position = 'relative';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sd-trigger';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'suite-drawer');
    btn.setAttribute('aria-label', `${SUITE}: volume ${cur.n} of ${VOLUMES[total - 1].n}. Show all volumes`);
    btn.innerHTML = `<svg viewBox="0 0 10 10" aria-hidden="true"><g fill="none" stroke="currentColor"><rect x=".5" y=".5" width="3.6" height="3.6"/><rect x="5.9" y=".5" width="3.6" height="3.6"/><rect x=".5" y="5.9" width="3.6" height="3.6"/></g><rect x="5.9" y="5.9" width="3.6" height="3.6" fill="currentColor"/></svg><span class="sd-label">${cur.n} / ${VOLUMES[total - 1].n}</span><span class="sd-caret" aria-hidden="true">▾</span>`;
    const brand = header.querySelector('.brand');
    if (brand) brand.after(btn); else (header.firstElementChild || header).prepend(btn);

    const grid = VOLUMES.map((v, i) => {
      const current = i === CURRENT_VOLUME - 1;
      const tag = current ? '<span class="sd-tag">Current</span>' : v.live ? '' : '<span class="sd-tag">Coming soon</span>';
      const inner = `<span class="sd-view" aria-hidden="true"><svg viewBox="0 0 200 78" preserveAspectRatio="xMidYMid meet">
          <defs><pattern id="sd-grid-${i}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke="#fff" stroke-opacity=".035"/></pattern></defs>
          <rect x="-100" width="400" height="78" fill="url(#sd-grid-${i})"/>${ART[v.art]}</svg></span>
        <span class="sd-text"><span class="sd-no"><span>${v.n} / ${VOLUMES[total - 1].n}</span>${tag}</span>
          <span class="sd-title">${v.title}</span><span class="sd-sub">${v.sub.replace(/&/g, '&amp;')}</span></span>`;
      if (current) return `<li><a class="sd-card current" href="${v.url}" aria-current="page" data-sd-current>${inner}</a></li>`;
      if (!v.live) return `<li><div class="sd-card soon" aria-disabled="true">${inner}</div></li>`;
      return `<li><a class="sd-card" href="${v.url}">${inner}</a></li>`;
    }).join('');

    const drawer = document.createElement('div');
    drawer.className = 'sd-drawer';
    drawer.id = 'suite-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', SUITE);
    drawer.innerHTML = `<div class="sd-inner"><div class="sd-head"><span class="sd-suite">${SUITE.replace(/&/g, '&amp;')}</span>
      <button type="button" class="sd-close">Esc to close</button></div><ul class="sd-grid">${grid}</ul></div>`;
    header.append(drawer);
    drawer.inert = true;

    const focusables = () => [...drawer.querySelectorAll('a, button')];
    const open = () => {
      drawer.inert = false;
      drawer.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      (drawer.querySelector('[data-sd-current]') || focusables()[0]).focus({ preventScroll: true });
    };
    const close = (refocus = true) => {
      if (!drawer.classList.contains('open')) return;
      drawer.classList.remove('open');
      drawer.inert = true;
      btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus({ preventScroll: true });
    };
    btn.addEventListener('click', () => (drawer.classList.contains('open') ? close() : open()));
    drawer.querySelector('.sd-close').addEventListener('click', () => close());
    drawer.querySelector('[data-sd-current]')?.addEventListener('click', e => { e.preventDefault(); close(); });
    document.addEventListener('click', e => {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && !btn.contains(e.target)) close(false);
    });
    document.addEventListener('keydown', e => {
      if (!drawer.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {   // keep focus inside the open drawer
        const f = focusables(); const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
