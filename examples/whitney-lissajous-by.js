// whitneyLissajousBy — whitneyLissajous with a per-pixel ratio: ratio + depth·cv.r, cv any chain.
//   whitneyLissajousBy(cv, n, ratio, depth, a, b, c, phase, radius, persp, spot, glow, gain, expo, strobe, cx, cy)   src
//   The points cluster and disperse along the 3D curve at a different moment in each region.
//   o0 horizontal ramp · o1 noise · o2 radial cv on a 5:4:3 curve · o3 a thresholded osc (two phases)
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate
const r = tonic(1 / 120, 6, 0.95)

whitneyLissajousBy(gradient().r(), 360, r, 0.004).color(0.5, 1, 0.9).out(o0)
whitneyLissajousBy(noise(1.5, 0.05), 360, r, 0.005, 3, 2, 1, () => time * 0.02).color(1, 0.6, 0.3).out(o1)
whitneyLissajousBy(shape(100, 0, 1.5), 500, r, 0.004, 5, 4, 3, 0, 0.28, 0.4, 0.003, 1, 1.5).color(0.8, 0.5, 1).out(o2)
whitneyLissajousBy(osc(6, 0.02).thresh(0.5, 0), 360, r, 0.003).color(1, 1, 0.6).out(o3)

render()
