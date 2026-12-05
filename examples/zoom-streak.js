// zoomStreak — box-integral streak: the camera trucks in while the shutter is open.
//   zoomStreak(tex, K, Z, fade, cx, cy)
//   K taps (≤128) · Z < 0 trails outward, Z > 0 inward · fade 0 = hard box … 1 = fade to black
//   o0 outward · o1 inward · o2 hard box, pumping · o3 centre follows the mouse
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')

const art = s0.initCanvas(1024, 512)
art.fillStyle = 'black'; art.fillRect(0, 0, 1024, 512)
art.fillStyle = 'white'; art.font = 'bold 190px sans-serif'
art.textAlign = 'center'; art.textBaseline = 'middle'
art.fillText('SCAN', 512, 256)

// The clean artwork goes on top of each streak, as in a double exposure
zoomStreak(s0, 96, -0.5, 0.85).color(0.5, 1, 3).add(src(s0)).out(o0)

zoomStreak(s0, 96, 0.6, 0.6).color(3, 0.8, 0.3).add(src(s0)).out(o1)

// fade 0: every tap weighs the same, so the streak is a flat-edged box
zoomStreak(s0, 64, () => -0.8 * (0.5 + 0.5 * Math.sin(time * 1.5)), 0).out(o2)

// Mouse y is measured from the top of the screen; _st.y runs upward
zoomStreak(s0, 96, -0.6, 0.9, () => mouse.x / width, () => 1 - mouse.y / height)
  .color(1, 0.5, 0.2).add(src(s0)).out(o3)

render()
