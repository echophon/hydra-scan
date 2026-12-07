// tube modes — transfer curves plotted (input level across, output level up), one argument at a time.
//   o0 gamma 0.4 → 1.6 · o1 contrast 0.5 → 2.5 · o2 knee 0.3 → 1 (the soft ceiling) · o3 invert 0 → 1
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

// the curve: bright where |tube(x) − level| < 0.012, level rising upward
const curve = (...P) => gradient(0).r().tube(...P).diff(gradient(0).g().invert()).thresh(0.012, 0).invert()
const sw = (a, b) => () => a + (b - a) * (0.5 + 0.5 * Math.sin(time * 0.6))

curve(sw(0.4, 1.6), 1, 1).color(0.4, 1, 0.7).out(o0)
curve(1, 1, sw(0.5, 2.5)).color(1, 0.6, 0.2).out(o1)
curve(1, sw(0.3, 1), 1.3).color(0.4, 0.7, 1).out(o2)
curve(1, 1, 1, 0, sw(0, 1)).color(1, 0.5, 0.9).out(o3)

render()
