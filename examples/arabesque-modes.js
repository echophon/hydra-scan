// arabesque modes — one argument at a time, all at ratio 1/3 ± a slow drift (three circles side by side).
//   o0 span 1.5 → 4: the field the points wrap in widens, so the three circles pull apart
//   o1 my 1 → −1 → 1: the vertical polarity switch squeezes the figure flat and reopens it upside down
//   o2 radius 0.15 → 0.35: the circle (and the field, span·radius) grows
//   o3 n stepping 60 → 120 → 240 → 480 (6 s each): points per circle, from dotted to a solid line
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.11.0/hydra-scanimate.js')

const r = () => 1 / 3 + 0.0008 * Math.sin(time * 0.15)
const sweep = (lo, hi, w) => () => lo + (hi - lo) * (0.5 - 0.5 * Math.cos(time * w))

arabesque(360, r, 0.25, sweep(1.5, 4, 0.25)).color(1, 0.75, 0.3).out(o0)
arabesque(360, r, 0.3, 3, 1, () => Math.cos(time * 0.3)).color(0.4, 0.9, 1).out(o1)
arabesque(360, r, sweep(0.15, 0.35, 0.25), 3).color(0.8, 1, 0.6).out(o2)
arabesque(() => [60, 120, 240, 480][Math.floor(time / 6) % 4], r, 0.3, 3).color(1, 0.5, 0.9).out(o3)

render()
