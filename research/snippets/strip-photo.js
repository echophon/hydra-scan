// strip-photo.js — tier 1 (built-ins + one tiny setFunction mask). Photo-finish / strip
// camera (Levin's 15-line sketch, Rozin's Time Scan Mirror) with NO frame history:
// the feedback buffer scrolls 1 px/frame and the slit column of the live input is
// written at the right edge. Nearest filtering makes the 1-px shift lossless.
// Swap o1 for src(s0) after s0.initCam() to use a camera.

setFunction({
  name: 'colMask', type: 'src',
  inputs: [{ type: 'float', name: 'x0', default: 0.99 }, { type: 'float', name: 'w', default: 0.01 }],
  glsl: `float m = step(x0, _st.x) * step(_st.x, x0 + w); return vec4(vec3(m), 1.0);`,
})

// "Camera": things moving past the slit (stand-in for live video)
shape(3, 0.25, 0.01).rotate(() => time * 1.5).scrollY(() => Math.sin(time * 0.7) * 0.25)
  .add(osc(20, 0.2, 1).mask(shape(40, 0.15).scrollY(() => Math.cos(time) * 0.3)))
  .out(o1)

const px = () => 1 / width   // `width` is the canvas width global in the Hydra editor
src(o0).scrollX(px)                                   // history moves left 1 px/frame
  .layer(src(o1).scrollX(-0.5)                        // input's centre column lands at x≈1
    .mask(colMask(() => 1 - px(), px)))               // write only the rightmost column
  .out(o0)

render(o0)
