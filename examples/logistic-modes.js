// logistic modes — the lattice, its parameter range and its coupling.
//   o0 r range 3.4 → 4 (the chaotic end, magnified) as a bifurcation diagram
//   o1 logisticBy with a radial cv: rings of period 1, 2, 4 and chaos around the centre
//   o2 the bifurcation diagram of o0
//   o3 the window r 3.82 → 3.86 as a lattice: period 3 on the left, its cascade and chaos to the right
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()
const seed = () => gradient(0).g().color(0.8, 0.8, 0.8).add(solid(0.1, 0.1, 0.1))

src(o0).logisticBy(gradient(0).r(), 3.4, 4).grain(0.001).blend(seed(), k).out(o0)
columnHist(o0, 64, 0.004, 10).color(0.5, 1, 0.7).out(o2)
src(o1).logisticBy(shape(100, 0, 1.5), 2.9, 3.9).blend(seed(), k).out(o1)
src(o3).logisticBy(gradient(0).r(), 3.82, 3.86).blend(seed(), k).out(o3)

render()
