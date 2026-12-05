// stargate.js — tier 2 (setFunction only). Trumbull optical slit-scan, closed form.
//
// Thin-slit limit of the exposure integral (see research notes 02 §1.3): image column x
// sees the slit only when the camera is at depth D* = h/|x|, i.e. at one instant of the
// dolly move. So one frame = a perspective "wall" whose depth axis is the artwork column
// that sat behind the slit at that instant. 1 texture read per pixel, no frame history.
// Two walls = two exposures, added; the second is flopped and recoloured (Trumbull did this).
// Exposure ∝ dwell ∝ D*, so the far end (near the vanishing point) is hotter.

setFunction({
  name: 'stargate',
  type: 'src',
  inputs: [
    { type: 'sampler2D', name: 'art', default: o1 },
    { type: 'float', name: 'h', default: 0.02 },      // slit offset (sets vanishing-point gap)
    { type: 'float', name: 'Hs', default: 0.5 },      // slit half-height
    { type: 'float', name: 'near', default: 0.03 },
    { type: 'float', name: 'far', default: 3.0 },
    { type: 'float', name: 'travel', default: 1.0 },  // artwork travel per exposure, in texture widths
    { type: 'float', name: 'phase', default: 0.0 },   // n·δ — animate for flight
    { type: 'float', name: 'expo', default: 0.5 },    // 0 flat … 1 full dwell ∝ D weighting
    { type: 'float', name: 'vertical', default: 0.0 },// 1 = floor/ceiling walls instead of left/right
  ],
  glsl: `
    vec2 p = _st - 0.5;
    p = mix(p, p.yx, vertical);
    p.x *= resolution.x / resolution.y;
    float side = sign(p.x);
    float xi = max(abs(p.x), 1e-5);
    float D = h / xi;                                  // depth seen by this column
    float yg = p.y * D;                                // height on the glass plane
    float tau = clamp((far - D) / (far - near), 0.0, 1.0);
    float inW = step(abs(yg), Hs) * step(D, far) * step(near, D);
    float a = phase + travel * tau;                    // artwork column behind slit at tau
    vec2 auv = vec2(fract(side > 0.0 ? a : 0.37 - a), yg / (2.0 * Hs) + 0.5);
    vec4 c = texture2D(art, auv);
    c.rgb = side > 0.0 ? c.rgb : c.gbr;                // flopped + recoloured second exposure
    float w = mix(1.0, D / far, expo) * 1.6;
    return vec4(c.rgb * inW * w, 1.0);
  `,
})

// Artwork on the sliding glass: gel-coloured, high-contrast op-art.
// Variation along the artwork's HEIGHT (y) becomes the rays converging on the vanishing
// point; variation along its WIDTH (x, the direction it slides) becomes depth/flight.
osc(90, 0, 1.4).rotate(Math.PI / 2).thresh(0.55, 0.05)           // fine horizontal gel stripes
  .mult(osc(4, 0, 2).color(1, 0.6, 1.2))                         // colour drift along travel
  .add(voronoi(6, 0, 0).thresh(0.85).color(1, 0.5, 0.1), 0.8)    // sparse "events" that fly past
  .saturate(1.6)
  .out(o1)

// Flight: constant d(phase)/dt = constant speed. Ramp it for Trumbull's "accelerator".
const fly = () => time * 0.04
stargate(o1, 0.02, 0.8, 0.008, 3.0, 1.0, fly, 0.6, 0)
  .add(stargate(o1, 0.02, 0.8, 0.008, 3.0, 1.0, () => fly() + 0.5, 0.6, 1), 0.5)
  .out(o0)

render(o0)
