// persist / afterglow — phosphor trails that actually fade to black in 8 bits.
//   <light>.persist(prev, kr, kg?, kb?, floor, dither)    keep factor per frame (kg, kb default to kr)
//   <light>.hyperDecay(prev, tau, n, dither)              power-law tail (1 + t/τ)^(−n), fps-independent
//   <light>.afterglow(prev, 'P1' | 'P39' | 'P31' | 'P7' | 'P4', dither)   measured phosphor data (note 08)
//   Plain feedback freezes where one frame's loss is under half a step (0.98 → a 25/255 haze).
//   dither 1 adds ±½ step of noise before the store, so the average keeps falling to 0.
//   o0 plain feedback (grey haze) · o1 .persist, same k · o2 P39 green · o3 P7-style power-law amber
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

// A small figure wandering around the quad: every place it has been is a test of the tail
const fig = () => oscillon(3, 2, () => time * 2, () => time * 0.5, 0.25, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 120, 1.5, 1, 1, () => 0.5 + 0.3 * Math.sin(time * 0.53), () => 0.5 + 0.3 * Math.sin(time * 0.71))

fig().add(src(o0).color(0.98, 0.98, 0.98)).out(o0)
fig().persist(o1, 0.98).out(o1)

oscillon(2, 3, () => time * 2, 0, 0.765, 0, 1, 0, 0, 0, 0, 0, 0, 5, 0.3, 0, 1, 0, 0, 0, 300, 1.3)
  .phosphor(1.2, 0.35, 1, 0.3).afterglow(o2, 'P39').out(o2)

// Power-law tails: bright points drop fast, dim ones linger (a long faint skirt)
whitney(240, () => time * 0.004, 0.45, 1, 0.005, 0.3, 2)
  .color(1, 0.55, 0.15).afterglow(o3, 'P7').out(o3)

render()
