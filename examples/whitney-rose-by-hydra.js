// whitneyRoseBy × Hydra.
//   o0 .tube() + .lightAlpha() over a gradient · o1 the cv is a feedback copy of itself (the rose bends by its own past)
//   o2 kaleid-free symmetry: .spin() and .add() of a mirrored copy (scale(1, −1, 1)) · o3 into .colorize-like colour with .colorama
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate
const r = tonic(1 / 150, 6, 0.95)

gradient(1).color(0.5, 0.5, 0.5).layer(whitneyRoseBy(osc(2, 0.1), 360, r, 0.003, 1, 3, 0.45, 0.003, 1, 3).tube(0.7, 0.7, 1.2).color(1, 0.8, 0.5).lightAlpha()).out(o0)
whitneyRoseBy(src(o1).scale(1.02), 360, r, 0.006, 2, 5).color(0.4, 1, 0.8).out(o1)
const R = () => whitneyRoseBy(noise(1, 0.05), 360, r, 0.004, 2, 3).spin(() => time * 0.1)
R().add(R().scale(1, -1, 1)).color(1, 0.9, 0.4).out(o2)
whitneyRoseBy(shape(100, 0, 1.5), 480, r, 0.003, 1, 4).colorama(() => time * 0.01).out(o3)

render()
