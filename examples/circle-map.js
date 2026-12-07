// circleMap — one step of the sine circle map θ' = θ + Ω − (K/2π)·sin 2πθ (mod 1), per channel.
//   <chain>.circleMap(K, omega)  color · <chain>.circleMapBy(cv, K0, K1, w0, w1)  combine
//   By: Ω = mix(w0, w1, cv.r), K = mix(K0, K1, cv.g); with gradient(0) as cv the screen is the (Ω, K) plane.
//   K < 1: in the Arnold tongues around each rational Ω the phase locks (a still pattern); outside it
//   rotates quasi-periodically (shimmer). K > 1: tongues overlap and chaos appears.
//   o0 the (Ω, K) plane, Ω 0 → 1 across, K 0 → 1.5 up the screen (flipped so K grows upward)
//   o1 its column histogram at fixed K (K = 1): locked columns are lines
//   o2 circleMap on a gradient, Ω turning: a single pass is a hue-like rotation with a bend
//   o3 the K = 1 lattice that o1 histograms (rows seeded with different θ)
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()
const seed = () => gradient(0).g()

src(o0).circleMapBy(gradient(0).scale(1, 1, -1), 0, 1.5, 0, 1).grain(0.002).blend(seed(), k).out(o0)
src(o3).circleMapBy(gradient(0).r(), 1, 1, 0, 1).grain(0.002).blend(seed(), k).out(o3)
columnHist(o3, 64, 0.004).color(0.5, 0.8, 1).out(o1)
gradient(0).circleMap(0.9, () => time * 0.05).out(o2)

render()
