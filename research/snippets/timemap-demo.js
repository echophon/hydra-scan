// timemap-demo.js — tier 3 demo. Requires hydra-timemap.js (runtime extension, no fork).
// Host hydra-timemap.js somewhere reachable (GitHub Pages, a gist CDN, localhost) and set URL.
const URL = window.__base ? window.__base + 'hydra-timemap.js' : 'https://YOUR-HOST/hydra-timemap.js'
await loadScript(URL)

// Source (swap for s0.initCam(); src(s0)): a spinning bar + a sweeping oscillator blob.
shape(4, 0.5, 0.002).scale(1, 0.06, 1).rotate(() => time * 1.5)
  .add(osc(25, 0.1, 1.2).mask(shape(30, 0.18).scrollX(() => Math.sin(time * 1.3) * 0.3)))
  .out(o0)

timeHistory.record(o0, { frames: 64 })   // 64-frame atlas, RGBA8

gradient().g().timeMap(60).out(o1)                         // row delay (Rybczynski / rolling shutter)
noise(2.5, 0.15).add(solid(0.5, 0.5, 0.5)).timeMap(60).out(o2)  // drifting organic time surface
shape(64, 0.0, 1.0).invert().timeMap(60).out(o3)           // radial "tree rings" (centre = now)

render()   // quad view: o0 top-left (source), o1 bottom-left (row), o2 top-right (noise), o3 bottom-right (radial)
