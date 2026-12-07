// whitneyRoseBy modes — one argument at a time, cv a horizontal ramp.
//   o0 depth 0 → 0.008 · o1 rd stepping 2 → 5 (petal counts) · o2 td stepping 1 → 3 · o3 radius breathing
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const r = () => 1 / 5 + 0.001 * Math.sin(time * 0.2)
const cv = () => gradient().r()

whitneyRoseBy(cv(), 360, r, () => 0.004 + 0.004 * Math.sin(time * 0.5), 1, 3).color(1, 0.4, 0.7).out(o0)
whitneyRoseBy(cv(), 360, r, 0.003, 1, () => 2 + Math.floor(time / 2) % 4).color(0.4, 1, 0.8).out(o1)
whitneyRoseBy(cv(), 360, r, 0.003, () => 1 + Math.floor(time / 2) % 3, 4).color(1, 0.9, 0.4).out(o2)
whitneyRoseBy(cv(), 360, r, 0.003, 1, 3, () => 0.3 + 0.15 * Math.sin(time)).color(0.5, 0.6, 1).out(o3)

render()
