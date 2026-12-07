// columnHist modes — one argument at a time on images whose column histograms are known.
//   o0 K = 8 vs 128 every 2 s, on a lattice (r 3.4 → 4) kept in o1 · o1 the lattice
//   o2 (gain 40) sigma 0.002 → 0.03 on gradient(0) (o3): each column holds a range of values, drawn as a band whose
//      edges soften with sigma · o3 the gradient
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()

columnHist(o1, () => (time % 4 < 2 ? 8 : 128), 0.004, 10).color(1, 0.8, 0.4).out(o0)
src(o1).logisticBy(gradient(0).r(), 3.4, 4).grain(0.001).blend(gradient(0).g().color(0.8, 0.8, 0.8).add(solid(0.1, 0.1, 0.1)), k).out(o1)
gradient(0).out(o3)
columnHist(o3, 64, () => 0.016 + 0.014 * Math.sin(time * 0.6), 40).color(0.5, 1, 0.7).out(o2)

render()
