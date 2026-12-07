// lissajous — an XY oscilloscope figure drawn as a moving beam (Laposky, Bute).
//   lissajous(a, b, phase, rot, size, n, beam, dwell, gain, cx, cy)
//   x = sin(a·t + phase), y = sin(b·t). Brightness per unit length ∝ time the beam spends there,
//   so turning points glow. Output is linear light: chain .phosphor(k, r, g, b) to display it.
//   o0 3:2 drifting · o1 5:4 on P11 blue · o2 1:1 near unison (ellipse ↔ line) · o3 dwell 0 vs light
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

lissajous(3, 2, () => time * 0.4).phosphor().out(o0)

lissajous(5, 4, () => time * 0.25, 0, 0.85, 320, 1.2).phosphor(1.2, 0.3, 0.5, 1).out(o1)

// A phase sweep on 1:1 turns a circle into a line and back: the scope's classic phase meter
lissajous(1, 1, () => time * 0.6, 0.785, 0.65, 120, 2).phosphor(1.5, 1, 0.55, 0.15).out(o2)

// dwell 0 (ink): even line weight. Compare the hot corners in o0.
lissajous(3, 4, () => time * 0.3, 0, 0.85, 240, 1.5, 0, 1).phosphor(1, 1, 1, 1).out(o3)

render()
