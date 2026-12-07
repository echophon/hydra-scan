// whitneyLissajousBy × Hydra.
//   o0 .vidicon() memory: the moving points smear and diffuse · o1 cv from a whitney figure in o2 (one Whitney drives another)
//   o2 the driving whitney · o3 .lightAlpha() over voronoi, spun with .spin()
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate
const r = tonic(1 / 150, 6, 0.95)

whitneyLissajousBy(noise(1, 0.05), 240, r, 0.004).color(0.5, 1, 0.9).vidicon(o0, 0.5, 0.4, 0.004).out(o0)
whitneyLissajousBy(src(o2), 360, r, 0.008, 3, 2, 1).color(1, 0.6, 0.3).out(o1)
whitney(720, () => time / 300, 0.45, 1, 0.006, 1, 3).out(o2)
voronoi(4, 0.2, 0.3).color(0.3, 0.3, 0.4).layer(whitneyLissajousBy(shape(100, 0, 1.5), 360, r, 0.004).spin(() => time * 0.1).color(1, 1, 0.6).lightAlpha()).out(o3)

render()
