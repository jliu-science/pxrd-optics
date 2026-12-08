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

## Calculator

The calculator uses first-principles Bragg–Brentano geometry (flat sample, line focus). No manufacturer lookup tables or empirical relations are used.

### Sample-fit calculator

Checks whether the illuminated patch (irradiated length L × beam footprint F) fits a round sample at the scan start, for a fixed or automatic divergence slit and one or two beam masks. It starts from a generic goniometer; optional presets fill in only the geometric dimensions of an Empyrean-class (dual beam masks, R = 240 mm) or XRDynamic-class (single beam mask, R = 360/400 mm) instrument. It also gives the beam mask width: the relation between the mask opening m and the full axial width F behind the incident Soller slit, in both directions. With the XRDynamic-class preset only the beam mask is calculated, because the measurement software sets the divergence slit.

Results are geometric estimates and should be checked on the instrument.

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
| Calculator | Sample-fit calculator with beam mask width (generic, with instrument geometry presets) | `calculator.html`, `app.js`, `assets/mask-calc.js` |

The site is static HTML, CSS and JavaScript served by GitHub Pages; no build step is required.

## Attribution

Manufacturer names and trademarks remain the property of their respective owners.

Third-party documentation, images and technical data remain subject to their applicable rights and are not automatically covered by any licence applied to the original project code.

The software is intended for educational use and does not replace appropriate instrument training or experimental verification.

## Disclaimer

An independent educational project, not affiliated with or endorsed by Malvern Panalytical or Anton Paar. Product names are trademarks of their respective owners and are used only to describe instrument geometry. Verify final optical settings against the manufacturer's documentation and your local facility procedures.
