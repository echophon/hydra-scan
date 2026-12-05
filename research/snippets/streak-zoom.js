// streak-zoom.js — tier 2 (one setFunction). Superman-style truck (zoom) streak as a
// K-tap BOX integral, vs. Hydra's usual feedback trail (an EMA).
// Box: hard head, uniform (or variac-faded) tail — what film actually recorded.
//
// Why not built-ins? Chaining K `src(s0)` calls allocates one sampler uniform PER CALL
// (no dedupe), so K > MAX_TEXTURE_IMAGE_UNITS (16 on many GPUs, 32 in Chrome/SwiftShader)
// fails to link and Hydra silently keeps the previous program. One sampler + a GLSL loop
// avoids that. Cost: K texture reads per pixel; K ≈ streak length in px to avoid gaps.

setFunction({
  name: 'zoomStreak',
  type: 'src',
  inputs: [
    { type: 'sampler2D', name: 'tex', default: o0 },
    { type: 'float', name: 'K', default: 64 },       // taps (≤ 128)
    { type: 'float', name: 'Z', default: -0.6 },     // magnification change along the move (<0: trails outward, toward camera)
    { type: 'float', name: 'fade', default: 0.85 },  // 0 hard box … 1 linear variac fade to black
    { type: 'float', name: 'cx', default: 0.5 },     // streak centre (vanishing point)
    { type: 'float', name: 'cy', default: 0.5 },
  ],
  glsl: `
    vec2 c = vec2(cx, cy);
    vec4 acc = vec4(0.0);
    float wsum = 0.0;
    for (int i = 0; i < 128; i++) {
      float k = float(i);
      if (k >= K) break;
      float u = k / max(K - 1.0, 1.0);               // 0 = head … 1 = tail
      float s = 1.0 + Z * u;                         // camera truck: magnification along the move
      vec2 q = c + (_st - c) * s;
      float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
      float g = 1.0 - fade * u;
      acc += texture2D(tex, q) * g * inside;
      wsum += 1.0;
    }
    return acc / wsum;
  `,
})

// Artwork: high-contrast type on the lightbox
const art = s0.initCanvas(1024, 512)
art.fillStyle = 'black'; art.fillRect(0, 0, 1024, 512)
art.fillStyle = 'white'; art.font = 'bold 170px serif'
art.textAlign = 'center'; art.textBaseline = 'middle'
art.fillText('SUPER', 512, 256)

// Streak exposure through a blue gel, then the sharp head printed on top (pos/neg Kodalith sandwich).
zoomStreak(s0, 96, -0.6, 0.85)
  .color(0.6, 1.2, 4.0)
  .add(src(s0), 1)
  .out(o0)

render(o0)
