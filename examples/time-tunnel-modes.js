// timeTunnel modes — one argument at a time, each flying slowly forward over the same art (o0).
//   o0 the art: rows of light (→ streaks around the wall) cut into segments (→ the shapes that fly at you)
//   o1 twist −0.04 ↔ 0.04: a straight tunnel ↔ a log spiral, its hand reversing as twist passes 0
//   o2 smear 0 ↔ 0.12: sharp segments ↔ streaks along the tunnel
//   o3 far 0.8 ↔ 4: where the tunnel ends; the black hole at the centre (radius R/far) shrinks as far grows
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

noise(120, 0).scale(1, 240, 1).thresh(0.3, 0.15).color(0.35, 0.55, 1.6)          // blue rows
  .add(noise(50, 0).scale(1, 120, 1).scrollY(0.4).thresh(0.45, 0.08).color(1, 0.4, 1.4))  // violet rows
  .mult(noise(30, 0).scale(1, 1, 0.2).thresh(0.3, 0.05))                       // segments → flight
  .out(o0)

const travel = 3
const fly = () => (time * 0.03 * travel) % 1
const sweep = (lo, hi, w = 0.12) => () => lo + (hi - lo) * (0.5 - 0.5 * Math.cos(time * w))

timeTunnel(o0, 0.02, 0.008, 3, travel, fly, 0.7, sweep(-0.04, 0.04, 0.1), 0, 0, 12).out(o1)

timeTunnel(o0, 0.02, 0.008, 3, travel, fly, 0.7, 0.02, 0, sweep(0, 0.12), 12).out(o2)

timeTunnel(o0, 0.02, 0.008, sweep(0.8, 4, 0.08), travel, fly, 0.7, 0.02, 0, 0, 12).out(o3)

render()
