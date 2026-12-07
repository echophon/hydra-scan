// whitneyRoseBy — whitneyRose with a per-pixel ratio: ratio + depth·cv.r, cv any chain.
//   whitneyRoseBy(cv, n, ratio, depth, td, rd, radius, spot, glow, gain, expo, strobe, cx, cy)    src
//   Each region shows the rose at its own moment: petals bend and split across the frame.
//   o0 radial cv: inner petals lead the outer ones · o1 noise · o2 an osc wave · o3 a vertical ramp, td = rd (circles)
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate
const r = tonic(1 / 150, 6, 0.95)

whitneyRoseBy(shape(100, 0, 1.5), 360, r, 0.003, 1, 3).color(1, 0.4, 0.7).out(o0)
whitneyRoseBy(noise(1.5, 0.05), 360, r, 0.004, 2, 5).color(0.4, 1, 0.8).out(o1)
whitneyRoseBy(osc(3, 0.1).rotate(0.6), 480, r, 0.003, 2, 3).color(1, 0.9, 0.4).out(o2)
whitneyRoseBy(gradient().g(), 360, r, 0.004, 2, 2).color(0.5, 0.6, 1).out(o3)

render()
