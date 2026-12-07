// circleMap modes — two lattices with their bifurcation diagrams (Ω 0 → 1 across the screen).
//   (.grain keeps rows from merging: in 8 bits a near-rotation is not invertible, so without noise
//   all rows round onto one orbit and the diagram collapses to a single line)
//   o0 lattice at K = 1 (the critical line: mode-locked tongues fill it, the devil's staircase)
//   o1 its diagram: locked columns are a few sharp lines, the gaps between them are quasi-periodic bands
//   o2 lattice with K sweeping 0.3 → 1.6 → 0.3 · o3 its diagram: tongues widen with K, chaos appears above 1
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()
const L = (o, K) => src(o).circleMapBy(gradient(0).r(), K, K, 0, 1).grain(0.002).blend(gradient(0).g(), k).out(o)

L(o0, 1)
columnHist(o0, 64, 0.004).color(0.5, 0.8, 1).out(o1)
L(o2, () => 0.95 + 0.65 * Math.sin(time * 0.2))
columnHist(o2, 64, 0.004).color(1, 0.7, 0.4).out(o3)

render()
