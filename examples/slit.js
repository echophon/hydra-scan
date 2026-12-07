// slit — a 1-pixel column (or row) mask for feedback accumulators. No frame history needed.
//   slit(x0, w, vertical)       mask is 1 where x0 ≤ x ≤ x0 + w (with vertical=1, y instead of x)
//   o0 source · o1 photo-finish (column, scrolls left) · o2 row strip (scrolls) · o3 sweeping scanner
await loadScript(window.HYDRA_SCANIMATE_URL || 'https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')

// Source: a bouncing ball and a spinning colour bar
shape(40, 0.12, 0.01)
  .scrollX(() => 0.35 * Math.sin(time * 1.1)).scrollY(() => 0.3 * Math.sin(time * 0.7))
  .add(osc(10, 0.1, 1.2).mask(shape(4, 0.6, 0.01).scale(1, 0.05, 1).rotate(() => time)))
  .out(o0)

// Photo-finish: each frame, shift o1 one pixel and write the source's centre column at the edge
src(o1).scrollX(() => 1 / width)
  .layer(src(o0).scrollX(-0.5).mask(slit(() => 1 - 1 / width, () => 1 / width)))
  .out(o1)

// The same thing turned 90°: rows instead of columns
src(o2).scrollY(() => 1 / height)
  .layer(src(o0).scrollY(-0.5).mask(slit(() => 1 - 1 / height, () => 1 / height, 1)))
  .out(o2)

// No scroll: a slit sweeps across the frame (like a flatbed scanner) and leaves each column it passes
src(o3)
  .layer(src(o0).mask(slit(() => (time * 0.1) % 1, () => 4 / width)))
  .out(o3)

render()
