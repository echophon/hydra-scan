// columnHist — a histogram of each column's values, drawn up the column (value 1 at the top).
//   columnHist(tex, K, sigma, gain)     src    K rows sampled (≤ 128), sigma = line width in value units
//   With a parameter laid across x it is a bifurcation diagram. Without one, it is a per-column
//   waveform-monitor view of any image.
//   o0 the logistic lattice r 2.8 → 4 · o1 its bifurcation diagram
//   o2 a time diagram: one r for the whole screen sweeps 2.8 → 4 once per screen width; the centre column of
//      its histogram is strip-charted (slit), so x is time and so r · o3 the map that o2 charts
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const T = width / 60   // one sweep per screen width at 60 fps (the strip moves 1 px a frame)
const k = hydraScanimate.kick(), k2 = hydraScanimate.kick(T)
const seed = () => gradient(0).g().color(0.8, 0.8, 0.8).add(solid(0.1, 0.1, 0.1))

src(o0).logisticBy(gradient(0).r(), 2.8, 4).grain(0.002).blend(seed(), k).out(o0)
columnHist(o0, 64, 0.004).color(1, 0.8, 0.4).out(o1)

src(o3).logistic(() => 2.8 + 1.2 * ((time % T) / T)).blend(seed(), k2).out(o3)
src(o2).scrollX(() => 1 / width).layer(columnHist(o3, 64, 0.004).mask(slit(() => 1 - 1 / width, () => 1 / width))).out(o2)

render()
