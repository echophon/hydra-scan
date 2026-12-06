// stargate — closed-form Trumbull slit-scan corridor, all four walls, with an accelerator.
//   stargate(art, h, Hs, near, far, travel, phase, expo, vertical)
//   phase = position of the art along the track; its rate of change is the flight speed.
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')

// Art on the sliding glass. Fine detail along y is smeared into rays down the corridor;
// variation along x passes the slit over time and becomes colour shifts and flicker.
osc(80, 0, 0).rotate(Math.PI / 2).thresh(0.6, 0.05)   // thin horizontal lines → rays
  .mult(osc(5, 0, 1.6))                                 // hue changes along x → flight colour
  .add(noise(20, 0).thresh(0.75).color(1, 0.4, 0.1), 0.6)
  .out(o1)

// Accelerator: speed ramps up for 12 s, then resets. phase is the integral of speed.
const fly = () => { const t = time % 12; return 0.02 * t + 0.004 * t * t }

// h (distance from slit to the wall) sets the corridor width; animate it to make it breathe
const walls = stargate(o1, 0.02, 0.8, 0.008, 3, 1, fly, 0.6, 0)
const floors = stargate(o1, () => 0.02 + 0.008 * Math.sin(time * 0.5), 0.8, 0.008, 3, 1,
  () => fly() + 0.37, 0.6, 1)

walls.add(floors, 0.7).saturate(1.3).out(o0)
render(o0)
