// stargate — closed-form Trumbull slit-scan corridor: a closed box of four walls, with an accelerator.
//   stargate(art, h, Hs, near, far, travel, phase, expo, vertical, smear, taps)
//   phase = position of the art along the track; its rate of change is the flight speed.
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')

// Backlit artwork on the sliding glass: thin bright lines on black, like transparencies on
// a lightbox. Art y becomes the rays down each wall; art x passes the slit as flight.
// noise(...).scale(1, k, 1) stretches noise k× along x: irregular horizontal lines.
noise(120, 0).scale(1, 240, 1).thresh(0.5, 0.15).color(0.3, 0.75, 1.8)                 // fine cool rays
  .add(noise(40, 0).scale(1, 90, 1).scrollY(0.37).thresh(0.62, 0.05).color(1.8, 0.6, 0.2)) // warm rays
  .add(noise(15, 0).scale(1, 50, 1).scrollY(0.71).thresh(0.7, 0.03).color(1.6, 1.4, 1.2), 0.7) // white-hot
  .mult(osc(25, 0, 0).thresh(0.15, 0.1), 0.4)          // breaks along the track → dashes in flight
  .mult(osc(9, 0, 1.4).saturate(1.6), 0.5)             // colour gels drift along the track
  .out(o1)

// Accelerator: speed ramps up for 12 s, then resets. phase is the integral of speed.
const fly = () => { const t = time % 12; return 0.02 * t + 0.004 * t * t }

// A closed box: the side walls sit W from the axis and are H tall; the floor and ceiling
// swap the two, so the four walls meet exactly on the diagonals. H/W = 9/16 puts the
// corners of the box on the corners of the screen.
const W = 0.02, H = W * 9 / 16, far = 3
const smear = 0.004, taps = 12            // smear: softer streaks · taps: cap on samples near the centre

stargate(o1, W, H, 0.008, far, 1, fly, 0.6, 0, smear, taps)
  .add(stargate(o1, H, W, 0.008, far, 1, () => fly() + 0.37, 0.6, 1, smear, taps))
  .out(o0)

// Light persistence: each frame keeps a slightly enlarged, dimmed copy of the last one,
// so streaks trail outward with the flight
src(o0).add(src(o2).scale(1.012).color(0.72, 0.72, 0.78), 0.6).out(o2)
render(o2)
