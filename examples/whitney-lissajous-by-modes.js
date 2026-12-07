// whitneyLissajousBy modes — one argument at a time, cv a vertical ramp.
//   o0 depth 0 → 0.01 · o1 phase turning (the curve tumbles) · o2 persp 0 → 0.6 · o3 a:b:c stepping through 3:2:1, 5:4:3, 1:1:2
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const r = () => 1 / 3 + 0.001 * Math.sin(time * 0.2)
const cv = () => gradient().g()
const ABC = [[3, 2, 1], [5, 4, 3], [1, 1, 2]]
const k = (i) => () => ABC[Math.floor(time / 3) % 3][i]

whitneyLissajousBy(cv(), 360, r, () => 0.005 + 0.005 * Math.sin(time * 0.5)).color(0.5, 1, 0.9).out(o0)
whitneyLissajousBy(cv(), 360, r, 0.004, 3, 2, 1, () => time * 0.05).color(1, 0.6, 0.3).out(o1)
whitneyLissajousBy(cv(), 360, r, 0.004, 3, 2, 1, 0, 0.33, () => 0.3 + 0.3 * Math.sin(time * 0.5)).color(0.8, 0.5, 1).out(o2)
whitneyLissajousBy(cv(), 360, r, 0.004, k(0), k(1), k(2)).color(1, 1, 0.6).out(o3)

render()
