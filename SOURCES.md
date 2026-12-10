# Parameter sources

Inventory of every instrument value and formula in the site, made before the generic / instrument split.
Line numbers refer to commit `d854dbc` (main before the split). "Site author" means the attribution was given by
the site author. Nothing has been guessed: a value without a documentary source says so.

Categories:

1. **Generic** — formulas and geometry that hold for any Bragg–Brentano instrument (including the two-mask model).
2. **Instrument options** — real DS / mask settings and geometry of a specific instrument.
3. **Vendor guidance** — recommended combinations, screenshots or direct excerpts from vendor documents.

Documents checked (kept locally, not part of the repository and not published):

- **Help** — Malvern Panalytical Data Collector Help, "Use the iCore" (printed to PDF, 4 pages).
- **MultiCore workbook** — "MultiCore Optics Optimization Guide" (.xlsx), sheets Slit Guide, Tables, PDSCalc. Its file
  properties do not name the manufacturer; supplied by Malvern Panalytical (site author).
- **AP workbook** — "Calculate the illuminated width for XRDynamic 500 in LINE focus" (.xlsx); file properties: Anton Paar GmbH.
- **AP Reference Guide** — XRDynamic 500 Reference Guide, E29IB009EN-K.

## 1 · Generic

| File:line | What | Source |
|---|---|---|
| `app.js:33-38`, `divergent-slit.js:20`, `slits.js:12-18` | Fixed-DS irradiated length L(R, α, ω) | Elementary geometry; IUCr education article Part II, Eq. 52 (cited on the divergence-slit page) |
| `app.js:41-48`, `slits.js:20-28` | Opening for a target L (bisection) | Same geometry, solved numerically |
| `app.js:52-55`, `assets/mask-calc.js:6-19` | Single mask: F = m + 2·L_mask·tan(α/2), W = m + L_mask·tan(α/2) | Geometry |
| `app.js:60-76`, `training.html:149-169` | Two-mask axial model: line source, Soller acceptance, masks → core, W, F | Own geometric model |
| `app.js:123`, `beam-geometry.html:133-143` | Sample fit L² + F² ≤ D² | Own rectangle-on-circle check |
| `soller.html` peak model | Axial-divergence peak shift ∝ ψ² cot 2θ | Standard axial-divergence geometry |
| `app.js:27-29`, `divergent-slit.js:5-12`, `slits.js:30` | Fractional DS series 1/50°–2° | Conventional series offered by many manufacturers, not one instrument's list (site author). Generic; kept |

## 2 · Instrument options and geometry

| File:line | Value | Source | Status |
|---|---|---|---|
| `app.js:18`, `training.html:117` | Mask steps: Mask 1 0.2, 0.3, 2, 14 mm; Mask 2 0.1, 0.3, 0.5, 2, 6, 14 mm | Help p. 1; MultiCore workbook, Tables | Confirmed |
| `app.js:19` | Fixed DS 1/50°–1/2° and Max 0.61° | Help p. 3; MultiCore workbook, Tables | Confirmed |
| `app.js:17`, `training.html:114` | Mask distances 171.5 and 111 mm from the sample | Help p. 1 | Confirmed |
| `app.js:16`, `slits.js:8`, `slits.html:69,101`, `training.html:114` | R = 240 mm | MultiCore workbook, PDSCalc formulas | Confirmed; Malvern Panalytical (site author) |
| `app.js:16`, `training.html:114`, `calculator.html:95` | Incident Soller 0.03 rad | — | Fixed incident Soller inside the iCore (site author). As a bare value also usable as a generic demonstration example, without the iCore name |
| `app.js:16`, `training.html:114`, `calculator.html:95` | 12 mm line source | — | Usable as a generic demonstration example (site author), without the iCore name |
| `calculator.html:138` | Automatic target L 0.5–20 mm | Help p. 3 | Confirmed |
| `app.js:182` | Diffracted Soller None / 0.02 / 0.04 rad | MultiCore workbook, Tables | Confirmed; Malvern Panalytical (site author) |
| `training.html:62-65,117` | "Instrument steps" mode of the beam-mask sliders | Help p. 1 | Confirmed; removed from the general page |
| `slits.html:58,69` | "An Empyrean-class programmable DS stops at 0.61°" | Help p. 3 | Confirmed; removed from the general page |
| `slits.html:101` | Programmable anti-scatter slit called PASS | MultiCore workbook, Slit Guide ("Programmable Anti-Scatter Slit") | Malvern Panalytical's own term (site author); wrapped as instrument material |
| `app.js:23`, `assets/mask-calc.js:3`, `calculator.html:234` | F = m + 2(R − 242.4)·tan(α/2) | AP workbook | Confirmed |
| `app.js:23`, `calculator.html:231-232` | R = 360 / 400 mm | AP workbook (Daten sheet) | Confirmed |
| `app.js:23`, `calculator.html:239-241` | Soller 0.05 / 0.025 / 0.0125 rad | AP workbook; AP Reference Guide p. 21 (dual Soller slits) | Confirmed |
| `app.js:24`, `assets/mask-calc.js:3`, `calculator.html:263` | Mask range 0–13.7 mm | Anton Paar's own limit (site author); the Reference Guide p. 71 gives "0 mm to about 13 mm" | XRDynamic-class preset only |
| — | "Valid only for line focus and a mask below 14 mm" | Anton Paar's own condition (site author); the AP workbook title gives line focus | Added to the XRDynamic-class preset description |

The automatic-mode relation α = 1.75·atan(…) from the PDSCalc sheet (instrument-specific, Malvern Panalytical) is no
longer used at `d854dbc`: automatic mode solves the geometric relation instead.

## 3 · Vendor guidance, screenshots, excerpts

| File:line | What | Source | Status |
|---|---|---|---|
| `app.js:150,153` | Default masks 14 / 6 mm in fixed mode | Help p. 2: 14 / 6 mm recommended for a 16 mm holder | Confirmed |
| `app.js:153` | Default masks 14 / 2 mm in automatic mode | — | Changed to 14 / 6 mm, the Help recommendation (site author) |
| `calculator.html:180` | "0.04 rad usual; 0.02 rad for organics or high resolution" | — | Removed (site author) |
| `slits.html:76` | Link to the Empyrean MultiCore brochure (no content copied) | Public vendor PDF | Link only; wrapped as instrument material |
| — | Screenshots or images from vendor documents | None in the repository at `d854dbc` | — |

## After the split

- The general pages and `generic.html` contain only category 1. Geometry on the beam-mask and DS pages that came
  from the Empyrean-class module (12 mm source, 171.5 / 111 mm, 0.03 rad, R = 240 mm) is replaced by fictional teaching
  values (10 mm source, 160 / 100 mm, 0.02 rad, R = 250 mm), labelled as such.
- The Generic preset of `calculator.html` moved to `generic.html`, which also handles two masks. `calculator.html`
  keeps only the two instrument presets and lists their sources in its "Model & limits" panel.
- Instrument mentions inside general pages are wrapped in `<!--model-->…<!--/model-->`; `tools/build_generic.py`
  removes them, leaves the instrument calculator out and fails if any instrument name or parameter remains.
