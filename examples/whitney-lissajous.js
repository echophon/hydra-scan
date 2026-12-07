// whitneyLissajous — points clustering and dispersing along an invisible 3D Lissajous (Matrix, 1971).
//   whitneyLissajous(n, ratio, a, b, c, phase, radius, persp, spot, glow, gain, expo, strobe, cx, cy)
//   Point i at curve parameter φ = 2π·ratio·i on (sin aφ, sin(bφ + π/4 + 2π·phase), sin cφ);
//   phase sweeps the x:y phase, so the figure tumbles.
//   persp > 0 shrinks and dims the far side (the near side grows by 1/(1−persp): keep radius/(1−persp) < 0.5). At ratio = p/q the points bunch into q clusters.
//   o0 3:2:1 · o1 tumbling (phase sweep) · o2 5:4:3 deep perspective · o3 1:1:2 open shutter
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate

whitneyLissajous(360, tonic(1 / 120, 6, 0.95)).color(0.5, 1, 0.9).out(o0)
whitneyLissajous(360, tonic(1 / 160, 6, 0.9, 0.2), 3, 2, 1, () => time * 0.02).color(1, 0.6, 0.3).out(o1)
whitneyLissajous(500, tonic(1 / 200, 7, 0.9, 0.5), 5, 4, 3, 0, 0.28, 0.4, 0.003, 1, 1.5).color(0.8, 0.5, 1).out(o2)
whitneyLissajous(120, () => time / 500, 1, 1, 2, 0, 0.33, 0.2, 0.0025, 0, 1, 0.003, 6).color(1, 1, 0.6).out(o3)

render()
