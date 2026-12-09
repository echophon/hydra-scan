// oscillon modes — the control groups one at a time. Each output walks three controls in turn, 12 s each:
// a control eases from its rest value out and back (or turns once round), then the next one starts.
//   oscillon(fx, fy, phase, rot, size, damp, turns, fx2, fy2, px2, py2, py,
//            shape, modf, am, fm, circ, drive, expo, wheel, n, beam, dwell, gain, cx, cy)
//   o0 pendulums on 2:3 with second pendulums 3:2 over 3 turns: px2 turns once round (the figure re-knots) ·
//      damp 0 → 0.45 → 0 (the 3 turns spiral inward) · dwell 1 → 0 → 1 (light, slow turns glow → ink, even weight)
//   o1 waveform on 3:2: shape 0 → 3 → 0 (sine → triangle → saw → square: corners sharpen, square jumps go faint) ·
//      circ 0 → 1 → 0 (the XY figure bends into a polar rosette) · beam 1.2 → 5 → 1.2 px (the spot widens)
//   o2 modulation on 2:3, modulator at 6 cycles per period: am 0 → 0.5 → 0 (the outline ripples in and out) ·
//      fm 0 → 0.08 → 0 (the path wobbles along itself) · drive 0 → 3 → 0 (tanh: the figure squares off at the edges)
//   o3 exposure on 1:2: expo 0 → 1 → 0 (the drifting phase fans one curve into a translucent sheet) ·
//      wheel on for 12 s (Laposky's R/B/G filter wheel turning: colour sectors sweep the figure; white again after) ·
//      beam 1.2 → 3.5 → 1.2 px (the line softens and widens)
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.11.0/hydra-scanimate.js')

// seg(i, lo, hi): lo → hi → lo during segment i of 3 (12 s each, eased), lo the rest of the cycle
const T = 12
const seg = (i, lo, hi) => () => {
  const u = time / T % 3 - i
  return u >= 0 && u < 1 ? lo + (hi - lo) * Math.sin(Math.PI * u) ** 2 : lo
}
// turn(i): 0 → 2π during segment i (one full turn, eased), held at 0 otherwise (2π ≡ 0, so no jump)
const turn = (i) => () => {
  const u = time / T % 3 - i
  return u >= 0 && u < 1 ? Math.PI * (1 - Math.cos(Math.PI * u)) : 0
}
const ph = () => time * 0.2

// Argument groups, spread into the calls:
const free = [0, 1, 0, 0, 0, 0, 0]          // damp, turns, fx2, fy2, px2, py2, py: one undamped period, one pendulum per axis
const plain = [0, 0, 0, 0, 0, 0, 0, 0]      // shape, modf, am, fm, circ, drive, expo, wheel: pure sines

oscillon(2, 3, ph, 0, 0.65, seg(1, 0, 0.45), 3, 3, 2, turn(0), 0.9, 1.5708, ...plain, 384, 1.4, seg(2, 1, 0), 0.6)
  .phosphor(1.4, 1, 0.8, 0.5).out(o0)

oscillon(3, 2, ph, 0, 0.6, ...free, seg(0, 0, 3), 0, 0, 0, seg(1, 0, 1), 0, 0, 0, 256, seg(2, 1.2, 5))
  .phosphor(1.2).out(o1)

oscillon(2, 3, ph, 0, 0.6, ...free, 0, 6, seg(0, 0, 0.5), seg(1, 0, 0.08), 0, seg(2, 0, 3), 0, 0, 256)
  .phosphor(1.2, 0.3, 0.5, 1).out(o2)

oscillon(1, 2, () => time * 0.1, 0, 0.65, ...free, 0, 0, 0, 0, 0, 0, seg(0, 0, 1),
  () => (time / T % 3 >= 1 && time / T % 3 < 2 ? 0.001 + time * 0.03 : 0), 320, seg(2, 1.2, 3.5))
  .phosphor(1.3, 1, 1, 1).out(o3)

render()
