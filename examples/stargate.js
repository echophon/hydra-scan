// stargate — 2001: A Space Odyssey. Two tall planes of light rushing past a vertical seam.
//   stargate(art, h, Hs, near, far, travel, phase, expo, vertical, smear, taps)
//   phase = position of the art along the track; increasing it flies forward.
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')

// Backlit artwork on the sliding glass, mostly black.
//   art y → rays down the planes (fine, irregular rows of light)
//   art x → flight: the segments of each row are the shapes you see rush at the camera
// noise(f).scale(1, k, 1) stretches noise k× along x; scale(1, 1, k) squeezes it along y.
noise(80, 0).scale(1, 160, 1).thresh(0.3, 0.15)                  // dense irregular rows → rays
  .mult(noise(40, 0).scale(1, 1, 0.2).thresh(0.4, 0.05))         // on/off segments → motion
  .mult(osc(4, 0, 2.4).rotate(1.5).saturate(2).brightness(0.4))  // gels: colour per band of rows
  .add(voronoi(60, 0, 0.3).thresh(0.93, 0.02).color(1.4, 1.2, 1), 0.6)   // sparks
  .out(o1)

// travel = art widths per unit of depth. Depth maps to the screen as 1/x, so most of the
// screen shows only the last ~10% of it: travel 4 puts 40% of the art there, enough
// segments along each ray to read the flight. Speed scales with travel too.
const travel = 4
// Accelerator: speed ramps up for 12 s, then resets. phase is the integral of speed.
const fly = () => { const t = time % 12; return travel * (0.03 * t + 0.003 * t * t) }

// One wall pair (left and right), open above and below. On screen a wall shows
// |art y| ≤ h·|p.y/p.x|, so Hs ≈ h × 0.75 spreads the art's rows over the whole fan
// (the screen's 9/16 slope, slightly overfilled). The planes meet at a vertical seam.
const h = 0.02
stargate(o1, h, h * 0.75, 0.008, 3, travel, fly, 0.7, 0, 0, 12)
  .out(o0)

// Light persistence: each frame keeps a slightly enlarged, dimmed copy of the last one,
// so streaks trail outward, the same way as the flight
src(o0).add(src(o2).scale(1.01).color(0.7, 0.7, 0.75), 0.5).out(o2)
render(o2)
