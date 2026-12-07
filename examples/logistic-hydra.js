// logistic × Hydra — coupled lattices (f∘f per step) with built-in Hydra stages.
//   o0 duotone: the lattice through .color() twice (value → amber, 1 − value → blue via .invert())
//   o1 the lattice that o0 colours (r = 3.56)
//   o2 r from a moving shape (logisticBy): the edge of chaos follows the shape around
//   o3 the lattice (o1) as a key: an osc .mask()ed by its thresholded domains, so the domains become windows
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const k = hydraScanimate.kick()                // seed: 1 for the first 0.1 s
const s = hydraScanimate.step(8, 3)             // clock: 8 steps a second (every frame for the first 3 s)
const seed = () => noise(1.5, 0).color(0.4, 0.4, 0.4).add(solid(0.5, 0.5, 0.5))   // smooth, 0.1 … 0.9
const lat = (o, f, pre = (c) => c) => src(o).blend(f(pre(src(o)).diffuse(o, 0.12)), s).blend(seed(), k).out(o)
const ff = (r) => (c) => c.logistic(r).logistic(r)

lat(o1, ff(3.56))
src(o1).color(1, 0.6, 0.2).add(src(o1).invert().color(0.1, 0.3, 0.8)).out(o0)
osc(30, 0.05, 1.3).mask(src(o1).thresh(0.6, 0.05)).out(o3)
const shp = () => shape(4, 0.35, 0.3).rotate(() => time * 0.1).scrollX(() => 0.2 * Math.sin(time * 0.1))
lat(o2, (c) => c.logisticBy(shp(), 3.3, 3.65).logisticBy(shp(), 3.3, 3.65))

render()
