// Scanimate-style logo move: lightbox artwork → forward raster → 5-level colorizer → glow.
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')

// Artwork on the lightbox (s0 canvas)
const art = s0.initCanvas(1024, 512)
art.fillStyle = 'black'; art.fillRect(0, 0, 1024, 512)
art.fillStyle = 'white'; art.font = 'bold 200px sans-serif'
art.textAlign = 'center'; art.textBaseline = 'middle'
art.fillText('HYDRA', 512, 256)

// Animation ramp: initial → final over 6 s (repeats every 8 s); wobble multiplied off by the ramp
const ramp = () => Math.min((time % 8) / 6, 1)
const ease = () => 0.5 - 0.5 * Math.cos(Math.PI * ramp())

scanBeam(s0, 140,
  () => 0.15 + 0.75 * ease(),          // size: zoom on from a hot sliver
  () => 0.12 * (1 - ease()) + 0.01,    // bend amplitude settles
  1.5, () => 0.06 * (1 - ease()), 1.0, 1.0, 1.0)
  .out(o1)

src(o1).colorize().out(o2)             // Scanimate 5-band colorizer

src(o2).add(src(o3).scale(1.004).color(0.6, 0.6, 0.66), 0.4).out(o3)   // rescan lag / bloom
render(o3)
