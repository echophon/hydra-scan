// oscillon — Ben Laposky's Oscillons (1952–): waveforms, modulation and a rotating colour wheel.
//   oscillon(fx, fy, phase, rot, size, damp, turns, fx2, fy2, px2, py2, py,
//            shape, modf, am, fm, circ, drive, expo, wheel, n, beam, dwell, gain, cx, cy)
//   shape 0 sine · 1 triangle · 2 saw · 3 square · modf/am/fm third-oscillator modulation ·
//   circ 1 = polar sweep · drive = tanh distortion · expo = long exposure over a drifting phase ·
//   wheel = filter-wheel rotation (0 = off). Square waves jump: the jumps are faint, the plateaus hot.
//   o0 wave morph · o1 polar AM rosette · o2 long-exposure sheet + wheel · o3 FM + drive
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

// shape sweeps sine → triangle → saw and back; push it to 3 for the square wave's bright corners
oscillon(1, 2, () => time * 0.3, 0, 0.81, 0, 1, 0, 0, 0, 0, 0, () => 1 - Math.cos(time * 0.2), 0, 0, 0, 0, 0, 0, 0).phosphor().out(o0)

oscillon(5, 7, () => time * 0.2, 0, 0.81, 0, 1, 0, 0, 0, 0, 0, 0, 7, 0.4, 0, 1, 0, 0, 0, 300, 1.2).phosphor(1.2, 1, 0.5, 0.25).out(o1)

oscillon(2, 3, () => time * 0.1, 0, 0.81, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, () => time * 0.03, 384, 1.2, 1, 0.35)
  .phosphor(1.3, 1, 1, 1).out(o2)

oscillon(3, 2, () => time * 0.15, 0, 0.765, 0, 1, 0, 0, 0, 0, 0, 0.5, 6, 0, () => 0.08 * Math.sin(time * 0.5), 0, 2.5, 0.2, 0, 300, 1.3)
  .phosphor(1, 0.3, 0.6, 1).out(o3)

render()
