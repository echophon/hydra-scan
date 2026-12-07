// logistic — one step of the logistic map x' = r·x·(1 − x) per channel; a feedback loop iterates it.
//   <chain>.logistic(r)  color · <chain>.logisticBy(cv, r0, r1)  combine, r = mix(r0, r1, cv.r) per pixel
//   o0 the lattice: r from 2.8 (left) to 4 (right) across the screen, every pixel its own map, rows
//      seeded with different x (kick) · o1 its bifurcation diagram: columnHist of o0
//   o2 the lattice r 3.5 → 4 seeded with a colour osc: each channel runs its own map (4 colour bands, then chaos)
//   o3 logistic as a look on a still image: one pass folds the tones (r = 4 maps 0.5 → 1, 0 and 1 → 0)
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()

src(o0).logisticBy(gradient(0).r(), 2.8, 4).grain(0.002).blend(gradient(0).g().color(0.8, 0.8, 0.8).add(solid(0.1, 0.1, 0.1)), k).out(o0)
columnHist(o0, 64, 0.004).color(1, 0.8, 0.4).out(o1)

src(o2).logisticBy(gradient(0).r(), 3.5, 4).blend(osc(6, 0, 1.5).color(0.8, 0.8, 0.8).add(solid(0.1, 0.1, 0.1)), k).out(o2)

osc(6, 0.05, 1.2).logistic(4).out(o3)

render()
