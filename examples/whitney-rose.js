// whitneyRose — Whitney's two "differential parameters" TD (angle) and RD (radius).
//   whitneyRose(n, ratio, td, rd, radius, spot, glow, gain, expo, strobe, cx, cy)
//   Point i at angle 2π·td·ratio·i and radius radius·sin(2π·rd·ratio·i).
//   td = rd: a circle tangent to the centre (Whitney's diagonal); otherwise roses r = sin((rd/td)θ).
//   o0 td 1 rd 3 · o1 td = rd (the circle) · o2 td 2 rd 5 with glow · o3 td 3 rd 4, open shutter
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
const { tonic } = hydraScanimate

whitneyRose(360, tonic(1 / 150, 6, 0.95), 1, 3).color(1, 0.4, 0.7).out(o0)
whitneyRose(360, tonic(1 / 150, 6, 0.95, 0.3), 2, 2).color(0.4, 1, 0.8).out(o1)
whitneyRose(480, tonic(1 / 200, 7, 0.9, 0.6), 2, 5, 0.45, 0.003, 1.5, 1).color(1, 0.9, 0.4).out(o2)
whitneyRose(120, () => time / 600, 3, 4, 0.45, 0.0025, 0, 1, 0.003, 6).color(0.5, 0.6, 1).out(o3)

render()
