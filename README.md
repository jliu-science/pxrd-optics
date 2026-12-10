# PXRD Optics Calculator

Instrument reference calculator for powder X-ray diffraction optics: sample fit, divergence slit and beam mask settings for two specific Bragg–Brentano instruments.

Website: <https://jliu-science.github.io/pxrd-optics/>

## Overview

PXRD Optics Calculator is an independently developed, browser-based calculator. It checks whether the illuminated patch (irradiated length L × beam footprint F) fits a round sample at the scan start, and gives the beam mask for a target width, using the dimensions and setting steps of two specific instruments as presets.

The resource has been used in researcher training at the University of Warwick.

## Instrument Reference Calculator

`calculator.html` uses the same geometry with the dimensions and setting steps of two specific instruments, as presets. Every value is listed with its source in [SOURCES.md](SOURCES.md).

The calculator uses first-principles Bragg–Brentano geometry (flat sample, line focus). No manufacturer lookup tables or empirical relations are used.

### Empyrean-class preset

Dual beam masks, R = 240 mm, fixed or automatic divergence slit. The mask steps, the mask distances (171.5 and 111 mm), the fixed DS steps, the 0.61° maximum, the 0.5–20 mm automatic range and the 14 / 6 mm default masks come from the Malvern Panalytical Data Collector Help; R = 240 mm and the diffracted Soller options come from the MultiCore Optics Optimization Guide workbook supplied by Malvern Panalytical. The incident Soller is fixed at 0.03 rad inside the dual-mask module.

### XRDynamic-class preset

Beam mask only, because the measurement software sets the divergence slit. F = m + 2 (R − 242.4 mm) tan(α/2), R = 360 or 400 mm and the Soller options come from an Anton Paar calculation workbook for line focus. The mask range (up to 13.7 mm) and the condition of a mask below 14 mm are Anton Paar's limits for this instrument and appear only in this preset.

These values apply only to the documented configurations and should not be assumed valid for other optics without verification.

## Intended Use

PXRD Optics Calculator is intended for postgraduate students, postdoctoral researchers, research technical professionals and other scientists using these instruments. It complements instrument training and technical documentation.

## Sources and Limitations

Every instrument value is listed with its source in [SOURCES.md](SOURCES.md) and in the calculator's "Model & limits" panel.

Geometrical calculations are applicable only within their stated assumptions. Users should verify calculated results against their actual instrument configuration and relevant manufacturer guidance.

## Site Contents

| Page | File |
|---|---|
| Instrument reference calculator (Empyrean-class and XRDynamic-class presets) | `calculator.html`, `app.js`, `assets/mask-calc.js` |
| Home: opens the calculator, keeping `?preset=` and `#…` | `index.html` |

The site is static HTML, CSS and JavaScript served by GitHub Pages; no build step is required.

## Attribution

Manufacturer names and trademarks remain the property of their respective owners.

This repository has no open-source licence: no permission is granted to copy, modify or redistribute its code or content. Third-party documentation, images and technical data remain subject to their own rights.

The software is intended for educational use and does not replace appropriate instrument training or experimental verification.

## Disclaimer

An independent educational project, not affiliated with or endorsed by Malvern Panalytical or Anton Paar. Product names are trademarks of their respective owners and are used only to describe instrument geometry. Verify final optical settings against the manufacturer's documentation and your local facility procedures.
