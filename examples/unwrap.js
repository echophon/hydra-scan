// unwrap — polar → rectangular: x is the angle round (cx, cy), y the radius (r0 at the top, r1 at the bottom).
//   <chain>.unwrap(cx, cy, r0, r1, turns)    coord    aspect-correct, so rings stay circles on any canvas
//   Crutchfield's pseudo-time probes: unwrapped, a rotating loop's rotation becomes sideways motion.
//   o0 a camera loop (40° a pass, b = 0.98) whose gain sweeps 1.05 → 1.45 once every T seconds (T = width/30, ≈ 40 s):
//      a flash that dies, then a ninefold flower, then a saturated disc
//   o1 o0 unwrapped (radius 0.02 at the top → 0.3 at the bottom): the nine petals are nine periods across the width
//   o2 the probe over time: the column histogram of o1 (the values along one radius), one column a frame (slit),
//      so x is time and so the gain: the loop's own route from dying out to a flower to saturation
//   o3 one ring (r = 0.1) of o0, one row a frame (newest at the bottom): a space–time diagram of the ring
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.9.0/hydra-scanimate.js')
fps = 30   // one pass per video frame: the symmetry depends on the angle per pass
const T = width / 30   // one gain sweep per screen width (the strip moves 1 px a frame)
const gain = () => 1.05 + 0.4 * ((time % T) / T)

const flash = () => shape(100, 0.1, 0.05).scroll(() => 0.2 * Math.sin(time * 0.3), () => 0.12 * Math.cos(time * 0.4)).color(0.15, 0.2, 0.25)
monitor(o0, 0.003, 8).spin(0.698, 0.98).color(gain, gain, gain).tube(1, 0.7, 1.2).add(flash()).vidicon(o0, 0, 0).out(o0)

src(o0).unwrap(0.5, 0.5, 0.02, 0.3).out(o1)

src(o2).scrollX(() => 1 / width).layer(columnHist(o1, 64, 0.01, 16).color(1, 0.8, 0.4).mask(slit(() => 1 - 1 / width, () => 1 / width))).out(o2)

src(o3).scrollY(() => 1 / height).layer(src(o0).unwrap(0.5, 0.5, 0.1, 0.1).mask(slit(() => 1 - 1 / height, () => 1 / height, 1))).out(o3)

render()
