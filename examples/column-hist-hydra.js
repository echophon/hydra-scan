// columnHist × Hydra.
//   o0 a waveform-monitor view of live Hydra video: osc + modulate, each column's tones
//   o1 the diagram composited over its own lattice with .lightAlpha() (parameter space and attractor together)
//   o2 the logistic lattice (r 2.8 → 4) for o1 · o3 the video that o0 reads
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.8.0/hydra-scanimate.js')
const k = hydraScanimate.kick()

osc(8, 0.05, 1.2).modulate(noise(2, 0.2), 0.2).out(o3)
columnHist(o3, 64, 0.01, 8).color(0.5, 1, 0.6).out(o0)
src(o2).logisticBy(gradient(0).r(), 2.8, 4).grain(0.002).blend(gradient(0).g().color(0.8, 0.8, 0.8).add(solid(0.1, 0.1, 0.1)), k).out(o2)
src(o2).color(0.3, 0.3, 0.4).layer(columnHist(o2, 64, 0.004).color(1, 0.8, 0.4).lightAlpha()).out(o1)

render()
