// Trumbull Stargate corridor (o0) and a Superman-style truck streak (o2), side by side.
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')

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

const txt = s0.initCanvas(1024, 512)
txt.fillStyle = 'black'; txt.fillRect(0, 0, 1024, 512)
txt.fillStyle = 'white'; txt.font = 'bold 170px serif'
txt.textAlign = 'center'; txt.textBaseline = 'middle'
txt.fillText('SUPER', 512, 256)
zoomStreak(s0, 96, () => -0.4 - 0.3 * Math.sin(time), 0.85)
  .color(0.6, 1.2, 4.0).add(src(s0), 1)
  .out(o2)

render()
