// scanimate-beam.js — tier 2 (setFunction only; pasteable into hydra.ojack.xyz)
//
// A *forward-mapped* raster emulation inside a fragment shader ("beam accumulator").
// Scanimate sends each source scan line j along a deflected beam path; light ADDS
// where paths overlap, squeezed regions brighten, stretched regions open gaps.
// A normal Hydra warp (modulate*) is an inverse map and cannot do any of that.
// Here each output pixel gathers Gaussian beam profiles from every source line
// whose deflected path can reach it. Cost: ~ (2*amp/size + 1) * lines texture reads/pixel.
//
// Forward map (per source line v in [0,1], position along line u in [0,1]):
//   x' = 0.5 + (u-0.5)*size + bx*sin(2π*ky*v + time*vy)      // horizontal bend vs line  (osc ≈ k·f_V)
//   y' = 0.5 + (v-0.5)*size + amp*sin(2π*kx*u + time*vx)      // vertical bend vs x       (osc ≈ k·f_H)
// Intensity per unit beam length ∝ video(u,v); a global gain stands in for the
// intensity compensator (which in the real machine also tracked size & speed only).

setFunction({
  name: 'scanBeam',
  type: 'src',
  inputs: [
    { type: 'sampler2D', name: 'tex', default: o0 },
    { type: 'float', name: 'lines', default: 120 },   // source raster lines (real: ~470–600)
    { type: 'float', name: 'size', default: 0.8 },    // raster size (→0 collapses to a hot line)
    { type: 'float', name: 'amp', default: 0.05 },    // vertical bend amplitude
    { type: 'float', name: 'kx', default: 1.5 },      // bend cycles along a line
    { type: 'float', name: 'bx', default: 0.0 },      // horizontal bend amplitude
    { type: 'float', name: 'ky', default: 1.0 },      // horizontal bend cycles down the raster
    { type: 'float', name: 'beam', default: 1.2 },    // beam width in pixels (Gaussian sigma)
    { type: 'float', name: 'gain', default: 1.0 },
  ],
  glsl: `
    float TAU = 6.2831853;
    float dy = 1.0 / lines;
    float sz = max(size, 1e-3);
    float sig = beam / resolution.y;
    // source lines whose path can reach this pixel: |y' - (0.5+(v-0.5)*size)| <= amp
    float vlo = (_st.y - 0.5 - amp - 3.0*sig) / sz + 0.5;
    float vhi = (_st.y - 0.5 + amp + 3.0*sig) / sz + 0.5;
    float j0 = max(floor(vlo / dy), 0.0);
    float j1 = min(ceil(vhi / dy), lines - 1.0);
    float acc = 0.0;
    for (int i = 0; i < 400; i++) {
      float j = j0 + float(i);
      if (j > j1) break;
      float v = (j + 0.5) * dy;
      float xo = bx * sin(TAU * ky * v + time * 0.7);
      float u = (_st.x - 0.5 - xo) / sz + 0.5;              // invert the (monotonic) horizontal sweep
      if (u < 0.0 || u > 1.0) continue;                      // beam never goes here: black
      float ph = TAU * kx * u + time * 1.3;
      float yb = 0.5 + (v - 0.5) * sz + amp * sin(ph);
      float slope = amp * TAU * kx * cos(ph) / sz;           // dy'/dx' of this line
      float d = (_st.y - yb) / sqrt(1.0 + slope * slope);    // perpendicular distance to the beam
      float z = dot(texture2D(tex, vec2(u, v)).rgb, vec3(0.299, 0.587, 0.114));
      acc += z * exp(-0.5 * d * d / (sig * sig));
    }
    return vec4(vec3(acc * gain), 1.0);
  `,
})

// Colorizer slice: soft-edged ("linear turn-on/turn-off") luminance band → flat colour + alpha.
// Stack 5 of these with layer() to get Scanimate's 5-level colorizer.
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
    float a = smoothstep(th - soft, th + soft, l);
    return vec4(r, g, b, a);
  `,
})

// ---- demo -------------------------------------------------------------------
// Artwork: high-contrast type on a "lightbox" (s0 canvas).
const art = s0.initCanvas(1024, 512)
art.fillStyle = 'black'; art.fillRect(0, 0, 1024, 512)
art.fillStyle = 'white'; art.font = 'bold 200px sans-serif'
art.textAlign = 'center'; art.textBaseline = 'middle'
art.fillText('HYDRA', 512, 256)

// Animation ramp: initial → final over 6 s, wobble multiplied off by the same ramp.
const ramp = () => Math.min((time % 8) / 6, 1)
const ease = () => 0.5 - 0.5 * Math.cos(Math.PI * ramp())

scanBeam(s0, 140,
  () => 0.15 + 0.75 * ease(),            // size: zoom-on from a hot sliver
  () => 0.12 * (1 - ease()) + 0.01,      // bend amplitude decays as it settles
  1.5, () => 0.06 * (1 - ease()), 1.0, 1.1, 1.0)
  .out(o1)

// Colorizer (5 soft bands, background navy) + optical glow via feedback bloom.
solid(0.02, 0.0, 0.12)
  .layer(src(o1).band(0.08, 0.05, 0.1, 0.0, 0.6))
  .layer(src(o1).band(0.30, 0.08, 0.0, 0.5, 1.0))
  .layer(src(o1).band(0.55, 0.08, 0.2, 1.0, 0.6))
  .layer(src(o1).band(0.80, 0.08, 1.0, 0.9, 0.2))
  .layer(src(o1).band(1.20, 0.10, 1.0, 1.0, 1.0))
  .out(o2)

src(o2).add(src(o3).scale(1.004).color(0.6, 0.6, 0.66), 0.4)   // rescan-camera lag / bloom (loop gain 0.24)
  .out(o3)

render(o3)
