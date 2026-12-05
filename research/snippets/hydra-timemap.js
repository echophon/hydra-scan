// hydra-timemap.js — tier-3 runtime extension (no fork).
// Records an output into a K-frame history atlas and adds `.timeMap(depth)`,
// a colour-type function: the *incoming chain's red channel* is the time map
// (0 = now, 1 = `depth` frames ago). Any Hydra chain becomes a live-codeable
// slit-scan / time-displacement surface t = f(x, y).
//
//   await loadScript('<url>/hydra-timemap.js')
//   timeHistory.record(o0, { frames: 64 })            // s0/camera -> o0 -> history
//   src(s0).out(o0)
//   gradient().r().timeMap(60).out(o1)                 // row-wise slit-scan... (x here)
//   osc(4,0.1).timeMap(60).out(o1)                     // oscillating time surface
//   noise(2,0.1).timeMap(60).out(o1)                   // organic time-warp
//
// Storage is RGBA8 (Hydra's regl has no float targets enabled).
// Memory: frames * W * H * 4 bytes (64 * 1280*720*4 ≈ 236 MB).
;(() => {
  const H = window.hydraSynth || window._hydra
  const regl = (H && H.regl) || (window.o0 && window.o0.regl)
  if (!regl || !regl.framebuffer) throw new Error('hydra-timemap: cannot reach regl (needs hydra-synth 1.x with regl)')

  const state = { atlas: null, K: 0, cols: 1, rows: 1, tw: 0, th: 0, head: 0, frames: 0, src: null, orig: null }

  const copy = regl({
    vert: `precision highp float; attribute vec2 position; varying vec2 uv;
           void main(){ uv = position; gl_Position = vec4(2.0*position-1.0, 0.0, 1.0); }`,
    frag: `precision highp float; varying vec2 uv; uniform sampler2D s;
           void main(){ gl_FragColor = texture2D(s, uv); }`,
    attributes: { position: [[-2, 0], [0, -2], [2, 2]] },
    count: 3,
    depth: { enable: false },
    uniforms: { s: regl.prop('s') },
    framebuffer: regl.prop('fbo'),
    viewport: regl.prop('vp'),
    scissor: { enable: true, box: regl.prop('vp') },
  })

  function stop () {
    if (state.src && state.orig) state.src.tick = state.orig
    state.src = state.orig = null
  }

  function record (output, opts = {}) {
    stop()
    const K = opts.frames || 64
    const scale = opts.scale || 1 // tile resolution relative to the output
    const W = Math.round((output.fbos[0].width || H.width) * scale)
    const Ht = Math.round((output.fbos[0].height || H.height) * scale)
    const cols = Math.ceil(Math.sqrt(K))
    const rows = Math.ceil(K / cols)
    const max = regl.limits.maxTextureSize
    if (cols * W > max || rows * Ht > max) throw new Error(`hydra-timemap: atlas ${cols * W}x${rows * Ht} exceeds maxTextureSize ${max}; lower frames or scale`)
    if (state.atlas) state.atlas.destroy()
    state.atlas = regl.framebuffer({
      color: regl.texture({ width: cols * W, height: rows * Ht, min: 'linear', mag: 'linear' }),
      depthStencil: false,
    })
    Object.assign(state, { K, cols, rows, tw: W, th: Ht, head: 0, frames: 0, src: output })
    // Run after the output has rendered this tick.
    state.orig = Object.prototype.hasOwnProperty.call(output, 'tick') ? output.tick : null
    const base = state.orig || Object.getPrototypeOf(output).tick
    output.tick = function (props) {
      base.call(this, props)
      state.head = (state.head + 1) % K
      state.frames = Math.min(state.frames + 1, K)
      const i = state.head
      const vp = { x: (i % cols) * W, y: Math.floor(i / cols) * Ht, width: W, height: Ht }
      copy({ s: output.getCurrent(), fbo: state.atlas, vp })
    }
    return { frames: K, atlas: [cols * W, rows * Ht], megabytes: +(cols * W * rows * Ht * 4 / 1e6).toFixed(1) }
  }

  const atlasTex = { getTexture: () => state.atlas || H.o[0].getTexture() }

  // NB: function-valued *defaults* are stringified into GLSL by hydra-synth 1.4
  // (only function *arguments* become dynamic uniforms), so the public
  // `.timeMap(depth)` method below passes the dynamic values explicitly.
  setFunction({
    name: '_timeMapRaw',
    type: 'color',
    inputs: [
      { type: 'float', name: 'depth', default: 30 },
      { type: 'sampler2D', name: 'atlas', default: H.o[0] },
      { type: 'float', name: 'head', default: 0 },
      { type: 'float', name: 'K', default: 1 },
      { type: 'float', name: 'cols', default: 1 },
      { type: 'float', name: 'rows', default: 1 },
      { type: 'float', name: 'avail', default: 0 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy;
      vec2 inset = clamp(st, 0.5/resolution, 1.0 - 0.5/resolution);
      float f = clamp(_c0.r, 0.0, 1.0) * min(min(depth, avail), K - 2.0);
      float f0 = floor(f);
      float a = f - f0;
      float i0 = mod(head - f0 + K, K);
      float i1 = mod(head - f0 - 1.0 + K, K);
      vec2 t0 = vec2(mod(i0, cols), floor(i0 / cols));
      vec2 t1 = vec2(mod(i1, cols), floor(i1 / cols));
      vec4 c0 = texture2D(atlas, (t0 + inset) / vec2(cols, rows));
      vec4 c1 = texture2D(atlas, (t1 + inset) / vec2(cols, rows));
      return mix(c0, c1, a);
    `,
  })

  const proto = Object.getPrototypeOf(window.osc())
  proto.timeMap = function (depth = 30) {
    return this._timeMapRaw(depth, atlasTex,
      () => state.head, () => Math.max(state.K, 1), () => state.cols, () => state.rows,
      () => Math.max(state.frames - 1, 0))
  }

  window.timeHistory = { record, stop, state }
})()
