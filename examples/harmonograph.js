// harmonograph — two damped pendulums drawing one decaying figure (19th c.; Goold 1909).
//   harmonograph(f1, f2, f3, f4, p1, p2, p3, p4, damp, turns, size, n, beam, dwell, gain, cx, cy)
//   x = e^(−damp·u)(sin(2πf1u + p1) + sin(2πf2u + p2))/2, y likewise with f3, f4; u = 0 … turns.
//   dwell 0 = pen on paper (default), 1 = light pendulum (open shutter: the slow centre burns in).
//   o0 ink, p2 drifting · o1 light, near-unison detune · o2 2:3 rotary · o3 same as o0, as light
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

const drift = () => 0.3 + time * 0.05
harmonograph(2, 3, 3, 2, 0, drift).phosphor(1.6, 1, 0.9, 0.75).out(o0)

harmonograph(2, 2.01, 3, 3.005, 0, () => time * 0.1, 1.5708, 0, 0.15, 12, 0.9, 1536, 1.2, 1, 0.5)
  .phosphor(1, 0.25, 1, 0.35).out(o1)

harmonograph(3, 2, 2, 3, 0, 1, 1.5708, () => 0.5 + time * 0.04, 0.18, 10, 0.9, 1024, 1.2, 0.3, 0.8)
  .phosphor(1.2, 1, 0.45, 0.2).out(o2)

harmonograph(2, 3, 3, 2, 0, drift, 1.5708, 0.9, 0.18, 10, 0.9, 1024, 1.5, 1, 0.5)
  .phosphor(1, 0.3, 0.5, 1).out(o3)

render()
