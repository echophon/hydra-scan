// …Data × Hydra — the other three figures, coloured by voice with built-in stages.
//   o0 arabesqueData: index → .colorize() palette × light (each of the n points keeps its colour as it moves)
//   o1 whitneyRoseData: phase → .color() ramp (b into red, 1 − b into blue via .invert()) × light
//   o2 whitneyLissajousData: .thresh() of the index picks the first 30% of the points (i/N < 0.3), lit in gold; where many
//      points overlap their mean index tends to 0.5, so a middle slice would pick dense areas instead
//   o3 whitneyData with .lightAlpha(): the index-coloured figure laid over an osc scene
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate
const r = tonic(1 / 150, 6, 0.95)
const A = () => arabesqueData(240, r, 0.3, 3, 1, 1, 0.005, 0.5, 2)
const R = () => whitneyRoseData(360, r, 2, 5, 0.45, 0.005, 0.5, 2)
const L = () => whitneyLissajousData(360, r, 3, 2, 1, 0, 0.33, 0.2, 0.005, 0.5, 2)
const W = () => whitneyData(720, r, 0.45, 1, 0.004, 0.5, 2)

A().g().colorize().mult(A().r()).out(o0)
R().b().color(1, 0.3, 0.2).add(R().b().invert().color(0.2, 0.4, 1)).mult(R().r()).out(o1)
const slice = () => L().g().thresh(0.3, 0).invert()   // 1 where i/N < 0.3: the first 30% of the points
L().r().color(0.25, 0.25, 0.3).add(slice().color(1, 0.8, 0.3).mult(L().r())).out(o2)
osc(5, 0.02, 1.2).color(0.4, 0.4, 0.4).layer(W().g().colorize().mult(W().r()).lightAlpha()).out(o3)

render()
