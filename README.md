# PXRD Optics

Interactive education and geometry calculation tools for powder X-ray diffraction optics.

Website: <https://jliu-science.github.io/pxrd-optics/>

## Overview

PXRD Optics is an independently developed, browser-based educational resource designed to improve understanding of X-ray diffraction optics and their influence on experimental measurements.

The project draws on the developer's extensive experience in X-ray diffraction, including instrument operation, laboratory management and researcher training.

It addresses a recurring challenge in XRD education: although many researchers routinely use diffraction instruments, they may have limited opportunities to develop a detailed understanding of the optical components and geometrical conditions underlying their measurements.

PXRD Optics aims to make these concepts more accessible through interactive visualisations, educational explanations and practical calculation tools.

The resource has been used in researcher training at the University of Warwick.

## General XRD Optics

The educational modules introduce fundamental concepts including divergence slits, Soller slits, beam masks, programmable divergence slits, beam geometry and sample illumination.

Interactive diagrams help users explore how different optical components affect measurement conditions.

The diagrams are primarily intended for conceptual understanding and are not necessarily to scale.

Where a general page needs instrument-like numbers (radius, mask distances, source length, Soller acceptance), it uses fictional teaching values, labelled on the page, not the values of any real instrument.

## Generic Sample-Illumination Calculator

`generic.html` checks whether the illuminated patch fits a round sample for any Bragg–Brentano instrument. The user enters the radius, divergence slit (fixed opening, or constant length with a largest opening), source length, Soller acceptance and none, one or two beam masks with their distances from the sample. It reports the length L along the beam, the full width F across it, which element sets F (source and Soller slit, Mask 1, Mask 2, or both masks together) and whether the DS or the masks limit the fit. No instrument data are built in; the values filled in on load are fictional teaching values.

## Instrument Reference Calculator

`calculator.html` uses the same geometry with the dimensions and setting steps of two specific instruments, as presets. It is kept separate from the general pages and is not part of the Generic preview. Every value is listed with its source in [SOURCES.md](SOURCES.md).

The calculator uses first-principles Bragg–Brentano geometry (flat sample, line focus). No manufacturer lookup tables or empirical relations are used.

### Empyrean-class preset

Dual beam masks, R = 240 mm, fixed or automatic divergence slit. The mask steps, the mask distances (171.5 and 111 mm), the fixed DS steps, the 0.61° maximum, the 0.5–20 mm automatic range and the 14 / 6 mm default masks come from the Malvern Panalytical Data Collector Help; R = 240 mm and the diffracted Soller options come from the MultiCore Optics Optimization Guide workbook supplied by Malvern Panalytical. The incident Soller is fixed at 0.03 rad inside the dual-mask module.

### XRDynamic-class preset

Beam mask only, because the measurement software sets the divergence slit. F = m + 2 (R − 242.4 mm) tan(α/2), R = 360 or 400 mm and the Soller options come from an Anton Paar calculation workbook for line focus. The mask range (up to 13.7 mm) and the condition of a mask below 14 mm are Anton Paar's limits for this instrument and appear only in this preset.

These values apply only to the documented configurations and should not be assumed valid for other optics without verification.

## Educational Use

PXRD Optics is intended for postgraduate students, postdoctoral researchers, research technical professionals and other scientists using powder X-ray diffraction.

It is designed to complement instrument training and technical documentation by making important optical principles easier to visualise and understand.

## Scientific Sources and Limitations

The educational content draws on established diffraction principles, manufacturer documentation and practical experience in XRD training.

Some schematic diagrams were created with AI assistance and subsequently reviewed and corrected by the developer.

Geometrical calculations are applicable only within their stated assumptions.

Users should verify calculated results against their actual instrument configuration and relevant manufacturer guidance.

## Site Contents

| Layer | Page | File |
|---|---|---|
| General XRD optics | Soller slits | `soller.html` |
| General XRD optics | Divergence slit | `divergent-slit.html` |
| General XRD optics | Fixed, programmable and automatic DS | `slits.html` |
| General XRD optics | Beam masks | `training.html` |
| General XRD optics | Beam geometry and sample illumination | `beam-geometry.html` |
| Generic calculator | Sample illumination, any Bragg–Brentano instrument | `generic.html`, `generic.js` |
| Instrument reference | Empyrean-class and XRDynamic-class presets | `calculator.html`, `app.js`, `assets/mask-calc.js` |

The site is static HTML, CSS and JavaScript served by GitHub Pages; no build step is required.

## Generic Preview

A standalone preview with only the general pages and the generic calculator can be built with

```
py tools/build_generic.py
```

It writes `_generic/` (not tracked), adds the README and all-rights-reserved LICENSE from `tools/generic/`, leaves out `calculator.html`, `app.js` and `assets/mask-calc.js`, removes every `<!--model-->…<!--/model-->` block from the general pages, and stops with an error if any instrument name or instrument parameter is still present. Open `_generic/index.html` in a browser to view it. With `--into <folder>` it also replaces the contents of a separate git repository for the Generic site (everything except `.git`).

## Attribution

Manufacturer names and trademarks remain the property of their respective owners.

This repository has no open-source licence: no permission is granted to copy, modify or redistribute its code or content. Third-party documentation, images and technical data remain subject to their own rights.

The software is intended for educational use and does not replace appropriate instrument training or experimental verification.

## Disclaimer

An independent educational project, not affiliated with or endorsed by Malvern Panalytical or Anton Paar. Product names are trademarks of their respective owners and are used only to describe instrument geometry. Verify final optical settings against the manufacturer's documentation and your local facility procedures.
