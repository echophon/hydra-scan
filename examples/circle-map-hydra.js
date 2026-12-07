// circleMap × Hydra.
//   o0 circleMap as a colour stage on video-like input: bends and wraps the tones (a phase-wrap look)
//   o1 circleMapBy with Ω from a drifting osc (0.2 … 0.45): bands where Ω is locked hold still, the rest shimmer
//   o2 circleMapBy with cv from a moving shape: Ω changes under it, so locking breaks where it passes
//   o3 the (Ω, K) plane seeded with a colour osc: each channel runs its own map, so locking shows as colour
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()

osc(4, 0.05, 1.2).modulate(noise(2, 0.1), 0.2).circleMap(1.2, () => time * 0.03).out(o0)
src(o1).circleMapBy(osc(3, 0.03), 0.95, 0.95, 0.2, 0.45).grain(0.002).blend(gradient(0).g(), k).out(o1)
src(o2).circleMapBy(shape(100, 0.25, 0.3).scrollX(() => 0.3 * Math.sin(time * 0.3)).add(solid(0.3, 0.9)), 0, 1, 0, 1).blend(gradient(0).g(), k).out(o2)
src(o3).circleMapBy(gradient(0), 0, 1.5, 0, 1).grain(0.002).blend(osc(10, 0, 1.5), k).out(o3)

render()
