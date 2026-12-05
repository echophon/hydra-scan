// Trumbull Stargate corridor (o0) and a Superman-style truck streak (o2) of the title in o3.
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')
await loadScript('https://cdn.jsdelivr.net/gh/geikha/hyper-hydra@2c62e3f244091a121c5aa6aa6237c2b723ed6a21/hydra-text.js')

// Op-art on the sliding glass: height variation → rays, width variation → flight
osc(90, 0, 1.4).rotate(Math.PI / 2).thresh(0.55, 0.05)
  .mult(osc(4, 0, 2).color(1, 0.6, 1.2))
  .add(voronoi(6, 0, 0).thresh(0.85).color(1, 0.5, 0.1), 0.8)
  .saturate(1.6)
  .out(o1)

const fly = () => time * 0.04          // constant flight; ramp d(fly)/dt for Trumbull's accelerator
stargate(o1, 0.02, 0.8, 0.008, 3, 1, fly, 0.6, 0)
  .add(stargate(o1, 0.02, 0.8, 0.008, 3, 1, () => fly() + 0.5, 0.6, 1), 0.5)
  .out(o0)

text('SUPER', { font: 'serif', fontStyle: 'bold', fontSize: '70%' }).out(o3)
zoomStreak(o3, 96, () => -0.4 - 0.3 * Math.sin(time), 0.85)
  .color(0.6, 1.2, 4.0).add(src(o3), 1)
  .out(o2)

render()
