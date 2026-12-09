// crosstalk modes — one coupling at a time, each swinging slowly, on six colour bars (top) over a grey ramp 0 → 0.6 (bottom: room to brighten).
//   o0 rg 0 ↔ 0.8: red gains a share of green, so green → yellow, cyan → white, and grey turns warm
//   o1 br 0 ↔ 0.8: blue gains a share of red, so red → magenta, yellow → white
//   o2 gb 0 ↔ −0.8: negative, green loses a share of blue, so cyan → blue and the grey ramp → magenta
//   o3 all six equal, c −0.3 ↔ 0.3: c > 0 washes every colour toward grey (and brightens it), c < 0 strips it to primaries
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.11.0/hydra-scanimate.js')
const bars = () => osc(2 * Math.PI, 0, 2.094).contrast(4)
  .layer(gradient(0).r().color(0.6, 0.6, 0.6, 0).add(solid(0, 0, 0, 1)).mask(gradient(0).g().thresh(0.5, 0)))   // grey ramp, alpha 1 (mult would ramp the alpha too)
const swing = (a, b, f = 0.3) => () => a + (b - a) * (0.5 - 0.5 * Math.cos(time * f))

bars().crosstalk(swing(0, 0.8)).out(o0)
bars().crosstalk(0, 0, 0, 0, swing(0, 0.8)).out(o1)
bars().crosstalk(0, 0, 0, swing(0, -0.8)).out(o2)
const c = swing(-0.3, 0.3)
bars().crosstalk(c, c, c, c, c, c).out(o3)

render()
