// logistic — one step of the logistic map x' = r·x·(1 − x) per channel; a feedback loop iterates it.
//   <chain>.logistic(r)  color · <chain>.logisticBy(cv, r0, r1)  combine, r = mix(r0, r1, cv.r) per pixel
//   Every pixel runs its own map. Two things make that watchable:
//     • coupling: src(o).diffuse(o, D).logistic(r) averages each pixel with its neighbours before the
//       map (a coupled map lattice). Uncoupled chaos is per-pixel noise; coupled, it forms structures.
//     • pace: hydraScanimate.step gates the update (8 steps a second here), and the map runs twice per
//       step (f∘f), so period-2 regions hold still instead of flipping every step.
//   o0 r 3.3 (left) → 3.65 (right): smooth on the left, eddies and filaments toward the edge of chaos
//   o1 r = 3.55 everywhere: domains of the 4-cycle with nested contour lines
//   o2 the same lattice with r set per pixel by a slow osc: the pattern follows the r field
//   o3 logistic as a one-pass look on an image (r = 4 folds the tones: 0.5 → 1, 0 and 1 → 0)
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.11.0/hydra-scanimate.js')
const k = hydraScanimate.kick()                // seed: 1 for the first 0.1 s
const s = hydraScanimate.step(8, 3)             // clock: 8 steps a second (every frame for the first 3 s)
const seed = () => noise(1.5, 0).color(0.4, 0.4, 0.4).add(solid(0.5, 0.5, 0.5))   // smooth, 0.1 … 0.9
const lat = (o, f) => src(o).blend(f(src(o).diffuse(o, 0.12)), s).blend(seed(), k).out(o)

lat(o0, (c) => c.logisticBy(gradient(0).r(), 3.3, 3.65).logisticBy(gradient(0).r(), 3.3, 3.65))
lat(o1, (c) => c.logistic(3.55).logistic(3.55))
lat(o2, (c) => c.logisticBy(osc(2, 0.02), 3.3, 3.62).logisticBy(osc(2, 0.02), 3.3, 3.62))
osc(6, 0.05, 1.2).logistic(4).out(o3)

render()
