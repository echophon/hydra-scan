/*!
 * hydra-scanimate.js — analog scan-processor and slit-scan primitives for Hydra
 * https://hydra.ojack.xyz  (tested against hydra-synth 1.4.0, WebGL1/regl)
 *
 * Load in the editor (served by jsDelivr from the tagged GitHub release):
 *   await loadScript('https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.1.2/hydra-scanimate.js')
 * loadScript resolves even when the URL fails to load, so check that
 * `hydraScanimate.version` exists afterwards.
 *
 * ─── Scan processing (Scanimate / Rutt-Etra) ────────────────────────────────
 *   scanBeam(tex, lines, size, amp, kx, bx, ky, beam, gain)        src
 *       Forward-mapped raster: each source scan line is drawn along its deflected
 *       path as a Gaussian beam and light ADDS — folds glow, stretches open gaps,
 *       size→0 collapses to a hot line. Cost ≈ (2·amp/size + 1)·lines reads/px.
 *         y' = 0.5 + (v-0.5)·size + amp·sin(2π·kx·u + 1.3t)   (bend along a line)
 *         x' = 0.5 + (u-0.5)·size + bx·sin(2π·ky·v + 0.7t)    (bend down the raster)
 *   ruttEtra(tex, lines, depth, width, intensity, bright)        src
 *       Luminance lifts each scan line (the "Vasulka effect"), additive crossings,
 *       brightness ∝ 1/beam speed. Vertical displacement only. ≈ 2·depth·lines reads/px.
 *   .band(th, soft, r, g, b)                                      color
 *       One colorizer slice: soft-edged luminance band → flat colour + alpha.
 *   .colorize(levels?, bg?)                                       chain method
 *       Scanimate 5-level colorizer: stacks band() slices with layer().
 *       levels = [[th, soft, r, g, b], ...], bg = [r, g, b].
 *
 * ─── Optical slit-scan & streak (Trumbull, Doctor Who, Superman titles) ─────
 *   stargate(art, h, Hs, near, far, travel, phase, expo, vertical, smear, taps, fan)  src
 *       Closed-form slit-scan exposure: one wall pair of the Stargate corridor.
 *       By default (fan 1) that is the 2001 look: two planes whose rays fill the frame
 *       top to bottom, meeting at a vertical seam about 2·h/far wide (vertical=1 turns it 90°).
 *       Art y → rays down the wall, art x → flight along the track.
 *       Each pixel integrates its own footprint along the track (about one tap per texel,
 *       at most `taps` ≤ 32, default 8, 4 reads each), so the vanishing point glows
 *       instead of aliasing while magnified areas cost a single filtered read.
 *       smear widens that integral (slit width / shutter time) for softer streaks.
 *       Increasing phase flies forward: art features rush out of the vanishing point.
 *       fan (default 1) spaces the art's rows evenly in ray angle. fan 0 instead gives a
 *       flat wall of height Hs (Hs is ignored at fan 1), leaving black above and below.
 *       For a closed box use fan 0 with a second call at vertical=1, swapping h and Hs
 *       between the calls so the walls meet on the diagonals.
 *   timeTunnel(art, R, near, far, travel, phase, expo, twist, spin, smear, taps)  src
 *       The same exposure on a cylinder of radius R (Doctor Who, 1973 titles).
 *       Art y wraps around the tunnel; twist = turns per e-fold of depth (a log spiral),
 *       spin rotates the whole tunnel. Same footprint integration as stargate.
 *   zoomStreak(tex, K, Z, fade, cx, cy)                           src
 *       Box-integral truck streak: K taps (≤128), Z<0 trails outward,
 *       fade 0 = hard box … 1 = variac fade to black.
 *
 * ─── Digital slit-scan / time displacement ──────────────────────────────────
 *   timeHistory.record(o0, { frames: 64, scale: 0.5 })      (defaults)
 *       Keeps the last N frames of an output in a texture atlas (RGBA8).
 *       Memory ≈ frames · W · H · scale² · 4 bytes. Returns the atlas size in MB.
 *       If the atlas would exceed MAX_TEXTURE_SIZE, scale is lowered to fit (with a warning).
 *   <any chain>.timeMap(depth)                                    chain method
 *       Uses the chain's RED channel as a time map (0 = now, 1 = `depth` frames ago)
 *       and samples the recorded history with temporal interpolation.
 *       Reads at the screen position; transforms upstream shape the map, not the lookup.
 *   timeHistory.stop()                                            stop recording
 *   slit(x0, w, vertical)                                         src
 *       Column (or row) mask for strip-photo / photo-finish accumulators:
 *         src(o0).scrollX(()=>1/width)
 *           .layer(src(s0).scrollX(-0.5).mask(slit(()=>1-1/width, ()=>1/width))).out(o0)
 *
 * Everything except timeHistory/.timeMap is plain setFunction GLSL and works in any
 * Hydra embed. timeHistory needs the regl instance (window.hydraSynth.regl in the
 * editor, or o0.regl). The editor loads hydra-synth unpinned, so this file checks
 * what it needs and throws a clear error if the engine changes.
 */
;(() => {
  const NAME = 'hydra-scanimate'
  const VERSION = '0.1.2'
  const fail = (msg) => { throw new Error(`${NAME}: ${msg}`) }

  // ── environment ──────────────────────────────────────────────────────────
  const G = window
  if (typeof G.setFunction !== 'function' || typeof G.osc !== 'function') {
    fail('Hydra globals not found (setFunction/osc). Load this inside the Hydra editor or a makeGlobal embed.')
  }
  const H = G.hydraSynth || G._hydra || null
  const out0 = (H && H.o && H.o[0]) || G.o0
  const regl = (H && H.regl) || (out0 && out0.regl) || null
  const proto = Object.getPrototypeOf(G.osc())

  // Re-loading: undo the previous instance's output hook first.
  if (G.hydraScanimate && typeof G.hydraScanimate.timeHistory?.stop === 'function') {
    try { G.hydraScanimate.timeHistory.stop() } catch (e) { /* ignore */ }
  }

  // NB (hydra-synth 1.4): function-valued *defaults* in setFunction are stringified
  // into the GLSL and break compilation; only function *arguments* become dynamic
  // uniforms. Wrapper methods below therefore pass dynamic values explicitly.
  // Also: every src()/sampler argument gets its own texture unit, so many-tap
  // effects are written as GLSL loops over ONE sampler instead of chained src() calls.

  // ── scan processing ──────────────────────────────────────────────────────
  setFunction({
    name: 'scanBeam',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'lines', default: 140 },
      { type: 'float', name: 'size', default: 0.8 },
      { type: 'float', name: 'amp', default: 0.05 },
      { type: 'float', name: 'kx', default: 1.5 },
      { type: 'float', name: 'bx', default: 0.0 },
      { type: 'float', name: 'ky', default: 1.0 },
      { type: 'float', name: 'beam', default: 1.0 },
      { type: 'float', name: 'gain', default: 1.0 },
    ],
    glsl: `
      float TAU = 6.2831853;
      float dy = 1.0 / lines;
      float sz = max(size, 1e-3);
      float sig = beam / resolution.y;
      float vlo = (_st.y - 0.5 - abs(amp) - 3.0*sig) / sz + 0.5;
      float vhi = (_st.y - 0.5 + abs(amp) + 3.0*sig) / sz + 0.5;
      float j0 = max(floor(vlo / dy), 0.0);
      float j1 = min(ceil(vhi / dy), lines - 1.0);
      float acc = 0.0;
      for (int i = 0; i < 400; i++) {
        float j = j0 + float(i);
        if (j > j1) break;
        float v = (j + 0.5) * dy;
        float xo = bx * sin(TAU * ky * v + time * 0.7);
        float u = (_st.x - 0.5 - xo) / sz + 0.5;
        if (u < 0.0 || u > 1.0) continue;
        float ph = TAU * kx * u + time * 1.3;
        float yb = 0.5 + (v - 0.5) * sz + amp * sin(ph);
        float slope = amp * TAU * kx * cos(ph) / sz;
        float d = (_st.y - yb) / sqrt(1.0 + slope * slope);
        float z = dot(texture2D(tex, vec2(u, v)).rgb, vec3(0.299, 0.587, 0.114));
        acc += z * exp(-0.5 * d * d / (sig * sig));
      }
      return vec4(vec3(acc * gain), 1.0);
    `,
  })

  setFunction({
    name: 'ruttEtra',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'lines', default: 90 },
      { type: 'float', name: 'depth', default: 0.15 },
      { type: 'float', name: 'width', default: 1.2 },
      { type: 'float', name: 'intensity', default: 1.2 },
      { type: 'float', name: 'bright', default: 0.05 },
    ],
    glsl: `
      float dy = 1.0 / lines;
      vec2 px = 1.0 / resolution;
      float base = (floor(_st.y / dy) + 0.5) * dy;
      float acc = 0.0;
      for (int i = -1; i < 128; i++) {
        float yi = base - float(i) * dy;
        if (yi < 0.0 || float(i) > depth / dy + 1.0) break;
        float l0 = dot(texture2D(tex, vec2(_st.x, yi)).rgb, vec3(0.299, 0.587, 0.114));
        float l1 = dot(texture2D(tex, vec2(_st.x + px.x, yi)).rgb, vec3(0.299, 0.587, 0.114));
        float s = depth * (l1 - l0) / px.x;
        float n = sqrt(1.0 + s * s);
        float d = abs(_st.y - (yi + depth * l0)) / n;
        acc += (intensity * l0 + bright) * smoothstep(width * px.y, 0.0, d) / n;
      }
      return vec4(vec3(acc), 1.0);
    `,
  })

  setFunction({
    name: 'band',
    type: 'color',
    inputs: [
      { type: 'float', name: 'th', default: 0.2 },
      { type: 'float', name: 'soft', default: 0.05 },
      { type: 'float', name: 'r', default: 1 },
      { type: 'float', name: 'g', default: 1 },
      { type: 'float', name: 'b', default: 1 },
    ],
    glsl: `
      float l = dot(_c0.rgb, vec3(0.299, 0.587, 0.114));
      return vec4(r, g, b, smoothstep(th - soft, th + soft, l));
    `,
  })

  const DEFAULT_LEVELS = [
    [0.08, 0.05, 0.10, 0.00, 0.60],
    [0.30, 0.08, 0.00, 0.50, 1.00],
    [0.55, 0.08, 0.20, 1.00, 0.60],
    [0.80, 0.08, 1.00, 0.90, 0.20],
    [1.20, 0.10, 1.00, 1.00, 1.00],
  ]
  // Hydra chain methods mutate the chain in place and return it, so a chain used
  // more than once must be copied first.
  const cloneChain = (chain) => {
    const c = Object.create(Object.getPrototypeOf(chain))
    Object.assign(c, chain)
    c.transforms = chain.transforms.slice()
    return c
  }
  proto.colorize = function (levels = DEFAULT_LEVELS, bg = [0.02, 0.0, 0.12]) {
    let c = G.solid(bg[0], bg[1], bg[2], 1)
    for (const lv of levels) c = c.layer(cloneChain(this).band(...lv))
    return c
  }

  // ── optical slit-scan & streak ───────────────────────────────────────────
  setFunction({
    name: 'stargate',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'art', default: out0 },
      { type: 'float', name: 'h', default: 0.02 },
      { type: 'float', name: 'Hs', default: 0.8 },
      { type: 'float', name: 'near', default: 0.008 },
      { type: 'float', name: 'far', default: 3.0 },
      { type: 'float', name: 'travel', default: 1.0 },
      { type: 'float', name: 'phase', default: 0.0 },
      { type: 'float', name: 'expo', default: 0.6 },
      { type: 'float', name: 'vertical', default: 0.0 },
      { type: 'float', name: 'smear', default: 0.0 },
      { type: 'float', name: 'taps', default: 8.0 },
      { type: 'float', name: 'fan', default: 1.0 },
    ],
    // Each screen pixel sees the art through the slit over a stretch of the track. That
    // stretch is computed analytically and integrated with `taps` stratified samples, so
    // the vanishing point averages into a glow instead of aliasing. Hydra outputs use
    // nearest magnification, so each sample is bilinear-filtered by hand.
    glsl: `
      vec2 p = _st - 0.5;
      p.x *= resolution.x / resolution.y;
      p = mix(p, p.yx, vertical);
      float px = 1.0 / resolution.y;
      float side = sign(p.x);
      float xi = max(abs(p.x), 1e-5);
      float D = h / xi;
      float yg = p.y * D;
      float span = max(far - near, 1e-5);
      float tau = clamp((far - D) / span, 0.0, 1.0);
      // one pixel's footprint in depth, along the track (u) and across the wall (v)
      float fD = D / xi * px;
      float fu = min(abs(travel) * fD / span + smear, 1.0);
      float fyg = (D + abs(yg) / xi) * px;
      // fan 0: art rows spaced evenly in ray slope (a flat wall of height Hs)
      // fan 1: spaced evenly in ray angle, so the rays fill the frame top to bottom
      float r = max(length(p), 1e-5);
      float fv = mix(fyg / (2.0 * Hs), px / (3.1415927 * r), fan);
      // wall height and the near/far ends, antialiased over one pixel
      float m = mix(smoothstep(Hs + fyg, Hs - fyg, abs(yg)), 1.0, fan)
              * smoothstep(far + fD, far - fD, D)
              * smoothstep(near - fD, near + fD, D);
      float a = fract(travel * tau - phase);   // phase ↑ = flying forward
      float v0 = mix(yg / (2.0 * Hs), atan(p.y, xi) / 3.1415927, fan) + 0.5;
      vec2 texel = 1.0 / resolution;
      // about one tap per texel of footprint: magnified areas need just one filtered read
      float n = clamp(min(ceil(fu * resolution.x), floor(taps)), 1.0, 32.0);
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 32; i++) {
        float k = float(i);
        if (k >= n) break;
        float s = (k + 0.5) / n - 0.5;
        float t = fract(k * 0.618034 + 0.5) - 0.5;
        float u = fract(a + s * fu);
        u = side > 0.0 ? u : fract(0.37 - u);
        vec2 q = vec2(u, v0 + t * fv) * resolution - 0.5;
        vec2 f = fract(q);
        vec2 b0 = (floor(q) + 0.5) * texel;
        vec2 b1 = b0 + texel;
        b0.x = fract(b0.x); b1.x = fract(b1.x);
        acc += mix(mix(texture2D(art, b0).rgb, texture2D(art, vec2(b1.x, b0.y)).rgb, f.x),
                   mix(texture2D(art, vec2(b0.x, b1.y)).rgb, texture2D(art, b1).rgb, f.x), f.y);
      }
      vec3 c = acc / n;
      c = side > 0.0 ? c : c.gbr;
      float w = mix(1.0, D / far, expo) * 1.6;
      return vec4(c * m * w, 1.0);
    `,
  })

  // Cylindrical slit-scan tunnel (Doctor Who, 1973): the same exposure as stargate, with
  // the slit swept around a circle. Art y wraps around the circumference; twist is
  // logarithmic in depth, so the spiral is spread evenly across the screen.
  setFunction({
    name: 'timeTunnel',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'art', default: out0 },
      { type: 'float', name: 'R', default: 0.02 },
      { type: 'float', name: 'near', default: 0.008 },
      { type: 'float', name: 'far', default: 3.0 },
      { type: 'float', name: 'travel', default: 1.0 },
      { type: 'float', name: 'phase', default: 0.0 },
      { type: 'float', name: 'expo', default: 0.6 },
      { type: 'float', name: 'twist', default: 0.0 },
      { type: 'float', name: 'spin', default: 0.0 },
      { type: 'float', name: 'smear', default: 0.0 },
      { type: 'float', name: 'taps', default: 8.0 },
    ],
    glsl: `
      float TAU = 6.2831853;
      vec2 p = _st - 0.5;
      p.x *= resolution.x / resolution.y;
      float px = 1.0 / resolution.y;
      float r = max(length(p), 1e-5);
      float D = R / r;
      float span = max(far - near, 1e-5);
      float tau = clamp((far - D) / span, 0.0, 1.0);
      float fD = D / r * px;
      float fu = min(abs(travel) * fD / span + smear, 1.0);
      float fv = min(px / (TAU * r) + abs(twist) * px / r, 1.0);
      float m = smoothstep(far + fD, far - fD, D) * smoothstep(near - fD, near + fD, D);
      float a = fract(travel * tau - phase);
      float v0 = atan(p.y, p.x) / TAU + twist * log(D / R) + spin;
      vec2 texel = 1.0 / resolution;
      float n = clamp(min(ceil(fu * resolution.x), floor(taps)), 1.0, 32.0);
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 32; i++) {
        float k = float(i);
        if (k >= n) break;
        float s = (k + 0.5) / n - 0.5;
        float t = fract(k * 0.618034 + 0.5) - 0.5;
        vec2 q = vec2(fract(a + s * fu), fract(v0 + t * fv)) * resolution - 0.5;
        vec2 f = fract(q);
        vec2 b0 = fract((floor(q) + 0.5) * texel);
        vec2 b1 = fract(b0 + texel);
        acc += mix(mix(texture2D(art, b0).rgb, texture2D(art, vec2(b1.x, b0.y)).rgb, f.x),
                   mix(texture2D(art, vec2(b0.x, b1.y)).rgb, texture2D(art, b1).rgb, f.x), f.y);
      }
      float w = mix(1.0, D / far, expo) * 1.6;
      return vec4(acc / n * m * w, 1.0);
    `,
  })

  setFunction({
    name: 'zoomStreak',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'K', default: 64 },
      { type: 'float', name: 'Z', default: -0.6 },
      { type: 'float', name: 'fade', default: 0.85 },
      { type: 'float', name: 'cx', default: 0.5 },
      { type: 'float', name: 'cy', default: 0.5 },
    ],
    glsl: `
      vec2 c = vec2(cx, cy);
      vec4 acc = vec4(0.0);
      float n = 0.0;
      for (int i = 0; i < 128; i++) {
        float k = float(i);
        if (k >= K) break;
        float u = k / max(K - 1.0, 1.0);
        vec2 q = c + (_st - c) * (1.0 + Z * u);
        float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
        acc += texture2D(tex, q) * (1.0 - fade * u) * inside;
        n += 1.0;
      }
      return acc / n;
    `,
  })

  setFunction({
    name: 'slit',
    type: 'src',
    inputs: [
      { type: 'float', name: 'x0', default: 0.99 },
      { type: 'float', name: 'w', default: 0.01 },
      { type: 'float', name: 'vertical', default: 0.0 },
    ],
    glsl: `
      float x = mix(_st.x, _st.y, vertical);
      float m = step(x0, x) * step(x, x0 + w);
      return vec4(vec3(m), 1.0);
    `,
  })

  // ── frame history & time maps ────────────────────────────────────────────
  const state = { atlas: null, K: 0, cols: 1, rows: 1, tw: 1, th: 1, head: 0, frames: 0, output: null, hadOwnTick: false, ownTick: null }
  let copy = null

  function needRegl () {
    if (!regl || typeof regl.framebuffer !== 'function' || !regl.limits) {
      fail('timeHistory needs the regl instance (window.hydraSynth.regl or o0.regl). ' +
        'This hydra-synth build does not expose it — see hydra-synth PR #186.')
    }
    if (!copy) {
      copy = regl({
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
    }
  }

  function stop () {
    const o = state.output
    if (o) {
      if (state.hadOwnTick) o.tick = state.ownTick
      else delete o.tick
    }
    state.output = null
    state.ownTick = null
    state.hadOwnTick = false
  }

  function record (output = out0, opts = {}) {
    needRegl()
    if (!output || !output.fbos || typeof output.getCurrent !== 'function') {
      fail('record() expects a Hydra output such as o0')
    }
    stop()
    const K = Math.max(3, Math.floor(opts.frames || 64))
    let scale = opts.scale || 0.5
    const ow = output.fbos[0].width || (H && H.width) || 1280
    const oh = output.fbos[0].height || (H && H.height) || 720
    const cols = Math.ceil(Math.sqrt(K))
    const rows = Math.ceil(K / cols)
    const max = regl.limits.maxTextureSize
    // Shrink the tiles (not the frame count) when the atlas would exceed the GPU limit.
    const fit = Math.min(max / (cols * ow), max / (rows * oh))
    if (scale > fit) {
      console.warn(`${NAME}: ${K} frames at ${ow}x${oh}·${scale} exceed MAX_TEXTURE_SIZE ${max}; ` +
        `recording at scale ${fit.toFixed(3)} instead (pass a smaller scale or fewer frames to silence this)`)
      scale = fit
    }
    const tw = Math.max(1, Math.floor(ow * scale))
    const th = Math.max(1, Math.floor(oh * scale))
    if (state.atlas) state.atlas.destroy()
    state.atlas = regl.framebuffer({
      color: regl.texture({ width: cols * tw, height: rows * th, min: 'linear', mag: 'linear' }),
      depthStencil: false,
    })
    Object.assign(state, { K, cols, rows, tw, th, head: 0, frames: 0, output })
    state.hadOwnTick = Object.prototype.hasOwnProperty.call(output, 'tick')
    state.ownTick = state.hadOwnTick ? output.tick : null
    const base = state.ownTick || Object.getPrototypeOf(output).tick
    // Copy the output into the next atlas tile right after it renders each tick.
    output.tick = function (props) {
      base.call(this, props)
      state.head = (state.head + 1) % K
      state.frames = Math.min(state.frames + 1, K)
      const i = state.head
      copy({ s: output.getCurrent(), fbo: state.atlas, vp: { x: (i % cols) * tw, y: Math.floor(i / cols) * th, width: tw, height: th } })
    }
    return { frames: K, atlas: [cols * tw, rows * th], megabytes: +(cols * tw * rows * th * 4 / 1e6).toFixed(1) }
  }

  setFunction({
    name: '_scaniTimeMap',
    type: 'color',
    inputs: [
      { type: 'float', name: 'depth', default: 30 },
      { type: 'sampler2D', name: 'atlas', default: out0 },
      { type: 'float', name: 'head', default: 0 },
      { type: 'float', name: 'K', default: 3 },
      { type: 'float', name: 'cols', default: 1 },
      { type: 'float', name: 'rows', default: 1 },
      { type: 'float', name: 'avail', default: 0 },
      { type: 'float', name: 'tw', default: 1 },
      { type: 'float', name: 'th', default: 1 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy;
      vec2 hp = 0.5 / vec2(tw, th);
      vec2 inset = clamp(st, hp, 1.0 - hp);
      float f = clamp(_c0.r, 0.0, 1.0) * min(min(depth, avail), K - 2.0);
      float f0 = floor(f);
      float a = f - f0;
      float i0 = mod(head - f0 + K, K);
      float i1 = mod(head - f0 - 1.0 + K, K);
      vec2 g = vec2(cols, rows);
      vec4 c0 = texture2D(atlas, (vec2(mod(i0, cols), floor(i0 / cols)) + inset) / g);
      vec4 c1 = texture2D(atlas, (vec2(mod(i1, cols), floor(i1 / cols)) + inset) / g);
      return mix(c0, c1, a);
    `,
  })

  const atlasTex = { getTexture: () => (state.atlas || out0.getTexture()) }
  proto.timeMap = function (depth = 30) {
    if (!state.atlas) console.warn(`${NAME}: .timeMap() before timeHistory.record(...) — showing o0 until recording starts`)
    return this._scaniTimeMap(depth, atlasTex,
      () => state.head, () => Math.max(state.K, 3), () => state.cols, () => state.rows,
      () => Math.max(state.frames - 1, 0), () => state.tw, () => state.th)
  }

  const timeHistory = { record, stop, state }
  G.timeHistory = timeHistory
  G.hydraScanimate = { version: VERSION, timeHistory, levels: DEFAULT_LEVELS }
  console.log(`${NAME} ${VERSION} loaded: scanBeam ruttEtra band .colorize stargate timeTunnel zoomStreak slit timeHistory .timeMap`)
})()
