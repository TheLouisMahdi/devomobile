<p align="center">
  <img src="assets/logo.png" width="64" alt="Fartak Control logo">
</p>

<h1 align="center">devomobile</h1>

<p align="center">
  Browser-based protection curve visualization and trip-time calculation for Fartak Control systems.
</p>

<p align="center">
  <strong><a href="https://thelouismahdi.github.io/devomobile/">Open the online edition on GitHub Pages</a></strong>
</p>

## Offline downloads

- [Download Mobile Edition](https://github.com/TheLouisMahdi/devomobile/releases/download/v1.0.0/devomobile-mobile.html)
- [Download Windows Edition](https://github.com/TheLouisMahdi/devomobile/releases/download/v1.0.0/devomobile-windows.html)

Both downloads are standalone HTML files. Open the file in a browser to use it offline, with no installation.

## Features

- Phase Overcurrent (OC), Earth Fault (EF), Negative Phase Sequence (NPS), and Sensitive Earth Fault (SEF).
- Definite Time (TD) and IEC and ANSI inverse-time curves. Available curves depend on the selected protection element.
- Pickup and test current in amperes and calculated trip time in milliseconds.
- Time multiplier, minimum and maximum trip times, time adder, and current multipliers where supported by the selected element.
- Overlay multiple protection elements within a function and compare their trip times at the same test current.
- Independent linear or logarithmic axes, interactive zoom with buttons, mouse wheel or pinch, and SVG export.

## Getting started

1. Download an edition and open the HTML file in your browser, or open the web edition.
2. Select a protection function.
3. Select an element and choose its TCC type when the selector is available. Enable the element to plot its curve.
4. Enter the protection settings and a test current in amperes.
5. Review the calculated trip time and the plotted curve.

## Preview

<p align="center">
  <a href="https://thelouismahdi.github.io/devomobile/">
    <img src="assets/preview.png" width="780" alt="devomobile in its Graphite theme, showing example phase overcurrent curves and calculated trip times">
  </a>
</p>

## Company

devomobile is a Fartak Control product. The curves and trip times are calculated protection characteristics. Verify physical breaker operation separately through equipment testing.

## License

Copyright © 2026 Fartak Control. All rights reserved. devomobile is proprietary commercial software. See the [LICENSE](LICENSE) for the terms of authorized use.
