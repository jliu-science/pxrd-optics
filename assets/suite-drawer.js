/* Suite drawer: a shared "I-IV" switcher for the four companion sites.
   Copy this file unchanged into each repository and set CURRENT_VOLUME only.
   Load it with <script src="assets/suite-drawer.js" defer></script>; it attaches
   to the first <header> on the page (after its .brand link when there is one). */
(() => {
  const CURRENT_VOLUME = 3;

  // comingSoon: true greys a card out and disables its link. Set it to false when that site goes live.
  // GitHub Pages URLs are case-sensitive.
  const VOLUMES = [
    { comingSoon: false, n: 'I',   title: 'Crystallography Simulators', sub: 'Real-to-reciprocal space & 3D Ewald sphere',
      url: 'https://jliu-science.github.io/crystallography-simulators/', art: 'ewald' },
    { comingSoon: false, n: 'II',  title: 'Crystallographic Groups', sub: '7 crystal systems, 32 point & 230 space groups',
      url: 'https://jliu-science.github.io/crystallographic-groups/', art: 'groups' },
    { comingSoon: false, n: 'III', title: 'Beam Geometry Lab', sub: 'Bragg–Brentano optics & sample illumination calculator',
      url: 'https://jliu-science.github.io/beam-geometry-lab/', art: 'optics' },
    { comingSoon: false, n: 'IV',  title: 'XRD Data Bridge', sub: 'Self-driving lab conversion & autonomous QC',
      url: 'https://jliu-science.github.io/XRD-data-bridge/', art: 'peaks' },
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
    peaks: `<path d="M16 10h8l4 4v11h-12z M24 10v4h4" fill="none" stroke="#ebe8e0" stroke-opacity=".55"/>
      <text x="32" y="21" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="8" fill="#ebe8e0" fill-opacity=".7">.raw</text>
      <path d="M66 17.5C88 17.5 92 39 110 39" fill="none" stroke="#e5b567" stroke-opacity=".45"/>
      <path d="M16 31h8l4 4v11h-12z M24 31v4h4" fill="none" stroke="#ebe8e0" stroke-opacity=".55"/>
      <text x="32" y="42" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="8" fill="#ebe8e0" fill-opacity=".7">.xrdml</text>
      <path d="M66 38.5C88 38.5 92 39 110 39" fill="none" stroke="#e5b567" stroke-opacity=".45"/>
      <path d="M16 52h8l4 4v11h-12z M24 52v4h4" fill="none" stroke="#ebe8e0" stroke-opacity=".55"/>
      <text x="32" y="63" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="8" fill="#ebe8e0" fill-opacity=".7">.brml</text>
      <path d="M66 59.5C88 59.5 92 39 110 39" fill="none" stroke="#e5b567" stroke-opacity=".45"/>
      <circle cx="112" cy="39" r="3" fill="none" stroke="#e5b567"/><circle cx="112" cy="39" r="1" fill="#e5b567"/>
      <path d="M115 39H130" stroke="#e5b567" stroke-opacity=".8"/><path d="M127 36l4 3-4 3" fill="none" stroke="#e5b567" stroke-opacity=".8"/>
      <path d="M136 14h30l4 4v38h-34z M166 14v4h4" fill="none" stroke="#6cb8a6" stroke-opacity=".9"/>
      <path d="M140.0 45.6 L140.7 45.6 L141.3 45.6 L141.9 45.6 L142.6 45.6 L143.2 45.6 L143.9 45.6 L144.6 45.6 L145.2 45.4 L145.8 44.7 L146.5 42.3 L147.2 38.6 L147.8 36.6 L148.4 38.6 L149.1 42.3 L149.8 44.7 L150.4 45.4 L151.1 45.5 L151.7 45.2 L152.3 43.5 L153.0 38.2 L153.7 30.0 L154.3 25.6 L154.9 30.0 L155.6 38.2 L156.2 43.5 L156.9 45.2 L157.6 45.5 L158.2 45.4 L158.8 44.3 L159.5 41.2 L160.2 36.3 L160.8 33.6 L161.4 36.3 L162.1 41.2 L162.8 44.3 L163.4 45.4 L164.1 45.6 L164.7 45.6 L165.3 45.6 L166.0 45.6" fill="none" stroke="#6cb8a6" stroke-width="1"/>
      <path d="M140 49H166" stroke="#6cb8a6" stroke-opacity=".35"/>
      <text x="153.0" y="68" text-anchor="middle" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="8" fill="#6cb8a6">.xy</text>`,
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
.sd-drawer { display: grid; grid-template-rows: 0fr; background: #fff; visibility: hidden;
  transition: grid-template-rows .22s ease, box-shadow .22s ease, visibility 0s linear .22s; }
.sd-drawer.open { grid-template-rows: 1fr; visibility: visible; border-bottom: 1px solid rgba(20,21,24,.1); box-shadow: 0 4px 12px rgba(20,21,24,.04);
  transition: grid-template-rows .22s ease, box-shadow .22s ease; }
.sd-drawer.sd-float { position: absolute; left: 0; right: 0; top: 100%; box-shadow: 0 10px 24px rgba(20,21,24,.10); }
.sd-drawer.sd-float.open { box-shadow: 0 10px 24px rgba(20,21,24,.10); }
.sd-clip { min-height: 0; overflow: hidden; }
.sd-clip > .sd-scroll { max-height: calc(100vh - 56px); overflow-y: auto; overscroll-behavior: contain; }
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
    // The drawer opens in the document flow, pushing the page down; keep the header (and drawer) sticky
    if (!['sticky', 'fixed'].includes(getComputedStyle(header).position)) Object.assign(header.style, { position: 'sticky', top: '0', zIndex: '20' });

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
      const tag = current ? '<span class="sd-tag">Current</span>' : !v.comingSoon ? '' : '<span class="sd-tag">Coming soon</span>';
      const inner = `<span class="sd-view" aria-hidden="true"><svg viewBox="0 0 200 78" preserveAspectRatio="xMidYMid meet">
          <defs><pattern id="sd-grid-${i}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke="#fff" stroke-opacity=".035"/></pattern></defs>
          <rect x="-100" width="400" height="78" fill="url(#sd-grid-${i})"/>${ART[v.art]}</svg></span>
        <span class="sd-text"><span class="sd-no"><span>${v.n} / ${VOLUMES[total - 1].n}</span>${tag}</span>
          <span class="sd-title">${v.title}</span><span class="sd-sub">${v.sub.replace(/&/g, '&amp;')}</span></span>`;
      if (current) return `<li><a class="sd-card current" href="${v.url}" aria-current="page" data-sd-current>${inner}</a></li>`;
      if (v.comingSoon) return `<li><div class="sd-card soon" aria-disabled="true">${inner}</div></li>`;
      return `<li><a class="sd-card" href="${v.url}">${inner}</a></li>`;
    }).join('');

    const drawer = document.createElement('div');
    drawer.className = 'sd-drawer';
    drawer.id = 'suite-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', SUITE);
    drawer.innerHTML = `<div class="sd-clip"><div class="sd-scroll"><div class="sd-inner"><div class="sd-head"><span class="sd-suite">${SUITE.replace(/&/g, '&amp;')}</span>
      <button type="button" class="sd-close">Esc to close</button></div><ul class="sd-grid">${grid}</ul></div></div></div>`;
    header.append(drawer);
    drawer.inert = true;

    const focusables = () => [...drawer.querySelectorAll('a, button')];
    // Scrolling the page closes the drawer. Opened at the very top it pushes the page down;
    // opened further down it floats under the sticky bar, so neither opening nor closing moves the text.
    let openScrollY = 0, openedAt = 0, floatTimer = 0;
    const onScroll = () => {
      if (performance.now() - openedAt < 120) return;   // ignore layout shifts from the opening animation itself
      if (Math.abs(window.scrollY - openScrollY) > 16) close(false);
    };
    const open = () => {
      clearTimeout(floatTimer);
      drawer.classList.toggle('sd-float', window.scrollY > 0);
      openScrollY = window.scrollY; openedAt = performance.now();
      window.addEventListener('scroll', onScroll, { passive: true });
      drawer.inert = false;
      // let the page move down with the drawer instead of scroll anchoring hiding content under it
      document.documentElement.style.overflowAnchor = 'none';
      drawer.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      (drawer.querySelector('[data-sd-current]') || focusables()[0]).focus({ preventScroll: true });
    };
    const close = (refocus = true) => {
      if (!drawer.classList.contains('open')) return;
      window.removeEventListener('scroll', onScroll);
      drawer.classList.remove('open');
      drawer.inert = true;
      floatTimer = setTimeout(() => drawer.classList.remove('sd-float'), 240);   // after the .22s collapse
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
