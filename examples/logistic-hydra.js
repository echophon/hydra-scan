// logistic × Hydra.
//   o0 + o1 a coupled map lattice, x' = (1 − ε)·f(x) + (ε/4)·Σ f(neighbours), r 3.3 → 4 across:
//      o1 holds f(x) (the map), o0 couples it with .diffuse(o1, ε/4 = 0.1). Ordered domains and
//      eddies on the left melt into turbulence on the right.
//   o2 logistic inside a camera loop (monitor + spin): the map folds the loop's tones every pass
//   o3 logisticBy with cv from a moving shape: r is high under the shape, so chaos follows it
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()
const seed = () => noise(2, 0).color(0.4, 0.4, 0.4).add(solid(0.5, 0.5, 0.5))   // 0.1 … 0.9

src(o0).logisticBy(gradient(0).r(), 3.3, 4).blend(seed(), k).out(o1)
src(o1).diffuse(o1, 0.1).out(o0)
monitor(o2, 0.002, 8).spin(0.5, 1).logistic(3.6).color(0.9, 0.95, 1).blend(seed(), k).out(o2)
src(o3).logisticBy(shape(4, 0.3, 0.2).rotate(() => time * 0.5).scrollX(() => 0.2 * Math.sin(time * 0.3)), 2.9, 3.95).blend(seed(), k).out(o3)

render()
