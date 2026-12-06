# 11 — Camera techniques beyond slit-scan: chronophotography, long exposure and light painting, path streaks

Scope: capture techniques in the scan domain that note 02 does not cover:
- stroboscopic multiple exposure (Marey, Muybridge, Edgerton);
- long exposure and light painting (the Gilbreths, Man Ray, Mili and Picasso);
- rotational, pan and zoom streaks made by moving the camera during an open shutter.

Rolling shutter and photo-finish are already covered (§4 here points to them). Each section gives dated history from primary sources, a model, visual traits, a Hydra mapping table and a proposed instrument. Citation marks are `[n]` and point to **Sources** at the end. Labels used throughout:
**[primary]** = the practitioner's own account or a contemporaneous technical text. **[derived]** = my own maths; no source states it. **[uncertain]** = sources conflict, or I could not reach the primary. **[est]** = a performance guess; nothing here is measured.

**Where these sit in the framework** (main doc §3; note 06 preamble):

| Technique | Family | Window W(τ) / form |
|---|---|---|
| Chronophotography, multiflash | (b) exposure integral | comb: `W = Σ_k w_k δ(τ − kΔ)` |
| Long exposure (box) | (b) | box over the shutter time |
| Hydra feedback "long exposure" | (b) | EMA `α(1−α)^(n−τ)` (note 02 §4.3) |
| Light painting, cyclegraph | **(c) vector beam**: a physical light traces a path q(τ) | `O(p) = ∫ L(τ) g(p − q(τ)) dτ`, brightness ∝ dwell |
| Pan, zoom and rotate streak | (b) with a camera-path warp inside the integral | `O(p) = ∫ V(A(u)⁻¹p) w(u) du` |
| Rolling shutter, photo-finish | (b) time map `W = δ(τ − T(p))` | note 02 §3 |

Light painting is where (b) and (c) meet. Against a dark background, the open-shutter photograph of a moving light *is* a vector-beam drawing. Whitney said the same of his own light machine, "a mechanical equivalent of the cathode ray tube oscilloscope" (note 06 §1.1).

---

## Summary

1. **The strobe photograph is a comb-windowed exposure, and its rules were written down in 1894–95** [primary]. Marey requires the "object… brightly illuminated and the background absolutely dark", with each exposure "very brief" [1, p. 55]. Images overlap when the subject is large or slow. Marey's remedies are to shrink the subject to white lines on black velvet ("geometrical chronophotography") or to shift the image between exposures [1, pp. 57–65]. All of these are parameters of one formula, `O(p) = Σ_k w_k V(A_k⁻¹ p, t − kΔ)`.
2. **Overlap adds, and the slow parts get brighter** [primary]. Marey notes that superposition "gives greater intensity to those images which represent the movements of least rapidity" [1, p. 59]. That is the dwell law of the vector-beam family (scanBeam, ruttEtra, note 06 §2.4).
3. **In Hydra, true chronophotography of live input needs history**, so it is a T3 extension built on `timeHistory`. A new `.chrono(K, every, decay, dx, dy, mode)` method samples K tiles of the existing atlas in one GLSL loop over one sampler. Cost is K ≤ 32 reads per pixel [est]. Feedback (T1) can do *fixed-plate* chronophotography exactly if the input is gated to every D-th frame, but it cannot re-time, re-weight or re-space past exposures.
4. **Light painting needs additive accumulation, which is exactly what 8 bits break.** Film adds exposure and then saturates on the H&D curve; digital "lighten" stacking takes a max. In RGBA8 feedback, increments under about 1/255 vanish and decays stall (main doc §4: 0.98 decay stalls at 24/255). Max-hold works in 8 bits. Additive with **dithered (stochastic) rounding** is correct on average at T2 [derived]. Exact additive needs half-float outputs (T4).
5. **The Gilbreths' chronocyclegraph is a vector beam with a time code** [primary]. A lamp on the hand, an interrupter "in the light circuit" giving "the photography of time in a single exposure", and spots "that were arrowshaped that gave us… the photography of direction" [2, pp. 10–11]. In Hydra this is a key-plus-pulse gate on the light-painting accumulator.
6. **Any affine camera move during an open shutter is one integral over a path of transforms** [derived]. For pure zoom-and-rotate, the streak lines are logarithmic spirals around the fixed point. Adding pan moves the fixed point rather than adding a new kind of streak. `zoomStreak` generalises directly to `pathStreak(tex, K, zoom, rotate, panX, panY, fade, cx, cy)` at T2. With small K the same instrument gives discrete stroboscopic copies of a camera move, which is Marey's rotating-apparatus separation [1, pp. 64–65].
7. **Rolling shutter and photo-finish are already shipped or specified** (`slit`, `.timeMap`; note 02 §3 and §5.1(a)).

---

## 1. Chronophotography and stroboscopic multiple exposure

### 1.1 History (dated, sourced)

- **1865, Onimus and Martin**, as reported by Marey: they "exposed the heart of a living animal, and took a photograph of it by leaving the lens permanently uncovered. The photograph was found to have a double outline representing the two extreme positions of contraction and dilatation". At the extremes "the heart remains momentarily motionless" [1, p. 59]. This is the dwell law (a long exposure records where motion pauses). Marey adds that Demeny revived it for a boxer's two extreme attitudes (ibid., Fig. 40).
- **1872–1878, Muybridge** [primary, *Animals in Motion* preface].
  - Work began "in the spring of the year 1872". In 1878 he "deposited in the Library of Congress… sheets of photographs, each one of which illustrated several equidistant consecutive phases of one complete stride… published with the general title of 'The Horse in Motion'" [3, Preface].
  - The later apparatus was a "battery of twenty-four automatic electro-photographic cameras, arranged parallel with the line of progressive motion", plus twelve-lens cameras for foreshortened views [3].
  - "The time-intervals of exposures varied from the one-hundredth of a second to several seconds", logged on a tuning-fork chronograph [3].
  - At Palo Alto, exposures were triggered "by threads stretched across the track… The thrust against each of these threads in succession completed an electric circuit" [3].
  - Muybridge's method is *separate plates* (a sequence), not superposition. It is the frame-history atlas itself, not the sum over it.
- **1882–1894, Marey: chronophotography on a fixed plate** [primary, *Le Mouvement* 1894; English trans. *Movement* 1895].
  - The principle: point a camera at a dark background and throw a sunlit ball across it, and the plate shows "a continuous curved line which exactly represents the path". "If we… only admit light… in an intermittent fashion, and at regular intervals of time, an interrupted trajectory will be obtained… This is the chronophotographic trajectory" [1, pp. 54–55].
  - Apparatus: "a fenestrated diaphragm… rotated at a perfectly uniform rate… As each slit in the diaphragm came into position, the plate received an impression" [1, p. 55]. The interval and exposure figures are garbled in the OCR I read **[uncertain]**.
  - **The confusion limit**: "the larger the space covered by the image, the smaller must be the number that can be taken on one plate without superposition and confusion". A horse gives "almost complete superposition"; a runner's images are "much further apart… although the frequency of exposure is the same" [1, pp. 57–58].
  - **Geometrical chronophotography**: "a man dressed in black velvet, with bright stripes and spots on his limbs, is reproduced in the photograph as a system of white lines… the number of images may be considerable, and the notion of time very complete, while that of space has been voluntarily limited" [1, pp. 60–61].
  - **Separation by moving the image**: "a rotatory movement round its own axis must be communicated to the apparatus itself between the periods of exposure… his successive attitudes… will constitute a series of disconnected images, ranged side by side" [1, pp. 64–65].
  - **Alternating images**: two lenses behind one single-slit disc take odd and even exposures on two rows, which doubles the usable count [1, pp. 62–63].
- **The photographic gun (Marey, c. 1882).** It was built on Janssen's astronomical revolver principle, but giving photographs about 1/12 s apart "instead of the 70 seconds which separated the photographs of the astronomical revolver" [1, p. 110]. "A central axis, which revolves 12 times in a second, controls the movement of all the individual parts". A single-aperture shutter disc admits light "12 times in a second" [1, pp. 110–112]. The OCR gives the fraction as "^2", read as 1/12 from the 12-per-second mechanism. The plate moves between exposures, so this is a sequence on a moving plate, not a fixed-plate sum.
- **1930s–, Edgerton: multiflash** [institutional; not the primary texts].
  - MIT's Edgerton Digital Collections: "in a multi-flash photograph, several exposures are made on a single negative. Multi-flash photographs are taken in a darkened room with the camera's shutter wide open. The film is exposed only when the stroboscope flashes. The rate of the flash determines the number of pictures on the negative: from a few, separate images (like Doc's photographs of high-speed divers), to may [sic] overlapping ones (like his photographs of golf and tennis swings)" [4].
  - Wikipedia says Edgerton's 1931 MIT ScD used stroboscopes to study synchronous motors, and that the multiflash equipment "could flash up to 120 times a second". Neither claim has an inline citation there **[uncertain]** [5]. A *Scientific American* blog states the general principle: "An open camera will record an object moving in strobed light as an overlayed set of still images" [9]. The figure "100 flashes/second" for the 1938 Densmore Shute golf swing appeared only in a search snippet **[uncertain]**.
  - I could not open Edgerton's own *Flash!* (1939/1954); Internet Archive lending only.
- **c. 1960, Whitney's strobed cam machine**: a strobe in place of a steady lamp breaks the trace into "individual distinct overlaying images", e.g. a droplet "strobed nine times per cycle" [6, pp. 185–187] (note 06 §2.4).

### 1.2 Model [derived]

Write V(p, t) for the input video, Δ for the strobe interval, w_k for flash weights and A_k for any image shift between flashes (Marey's rotating apparatus):

```
O(p, t) = B(p) + Σ_{k=0}^{K−1} w_k · κ( V(A_k⁻¹ p, t − kΔ) − B(A_k⁻¹ p) )
```

- **B is the background**, which Marey forces to ≈ 0 ("absolutely dark"). With a non-dark background, the plain sum `Σ_k V` puts the static background in K times and washes out. κ is the key: identity for a dark ground, `max(·, 0)` for a difference key, or a luma threshold for light sources.
- **Separation condition.** Images are distinct when the displacement per flash exceeds the subject's length along the motion: `|v|·Δ + |A_k − A_{k−1}| > L`. Marey's two remedies are to reduce L (black velvet with white lines) or to add the image shift A_k (rotating apparatus).
- **Strobe within an exposure.** Each flash has a finite duration e. Within a flash the subject smears by v·e. In digital capture each frame is already the integral over the camera's own shutter, so this term is fixed by the camera.
- **Dwell.** Where the subject is slow, consecutive copies overlap, and the sum is brighter there (Marey's "greater intensity", [1, p. 59]).
- **Weights.** Equal weights give the photographic plate. A decaying `w_k = d^k` reads as a comet. Alternating colour per k is Marey's two-row alternation turned into colour.

### 1.3 Visual traits (with mechanism)

- Discrete copies along the path, evenly spaced in *time*, so their spacing encodes speed. This is the reason the technique was invented.
- Copies merge into a blur where motion is slow or the subject is large (the confusion limit).
- Additive overlaps are brighter and translucent: no copy occludes another.
- A black ground is mandatory. Without it the scene fogs.
- In the geometric variant, a "stick figure" of light lines repeated through space (Marey Fig. 42).

### 1.4 Hydra mapping

| Stage | Tier | Status | How |
|---|---|---|---|
| Keep the past K·Δ frames | T3 | ✅ shipped | `timeHistory.record(o0, {frames, scale})` (atlas, RGBA8, linear filtering in the atlas) |
| Sum K delayed taps with weights | T3 | 🟡 proposed | `.chrono()` (below): one loop over the atlas sampler |
| Background removal (dark-ground key) | T2/T3 | 🟡 | κ: difference against the current frame, or a luma threshold, inside the loop |
| Image shift between flashes (Marey) | T3 | 🟡 | per-tap offset `k·(dx, dy)` on the lookup |
| Fixed-plate strobe from feedback | T1 | ✅ possible | gated input: add the input only on every D-th frame; optional `scrollX` of the accumulator on the same frames |
| Re-timing or re-weighting already captured exposures | T1 | ❌ | feedback has baked them in; needs history (T3) |
| Many-tap (>32) or deep (>64 frames) histories | T4/T5 | ❌ at T3 | atlas size limits (main doc §9.3) |

**Why the feedback version differs** [derived]:
- It stores the *sum*, not the exposures, so K, Δ, the weights and the spacing cannot change after the fact.
- Every past copy has passed through the 8-bit store, so decayed copies stall instead of fading (main doc §4).
- Taking `max` instead of a sum avoids saturation but loses overlap brightening.

Its advantage is unlimited depth at the cost of one read per pixel. T1 recipe (UNTESTED; `lighten` as in note 02 §5.1(d)):

```js
let n = 0, D = 6; update = () => { n++ }
src(o0).scrollX(() => n % D == 0 ? 0.02 : 0)            // Marey: shift the "plate" per flash
  .lighten(src(s0).thresh(.55).mult(solid(() => n % D == 0 ? 1 : 0)))   // dark-ground key, gated strobe
  .out(o0)
```

### 1.5 Proposed instrument: `<chain>.chrono(K, every, decay, dx, dy, mode)` (T3)

- **Pattern.** The same as `.timeMap`: a JS wrapper passes the atlas and its dynamic state (head, cols, rows, available frames) into a `color`-type `setFunction`.
- **The chain's red channel scales `every` per pixel.**
  - `solid(1).chrono(...)` is a uniform strobe.
  - `gradient().chrono(...)` lengthens the strobe interval across the frame. A spatially varying strobe is a new direction (kind (iii)).
- **GLSL sketch.** In a loop `for (int k = 0; k < 32; k++) { if (float(k) >= K) break; … }`:
  - `f = k·every·_c0.r`, clamped to the available frames.
  - Tile index `mod(head − floor(f) + Kh, Kh)`, with temporal lerp as in `_scaniTimeMap`.
  - Sample at `st − k·vec2(dx, dy)` (the Marey shift; the atlas is linearly filtered, so sub-pixel shifts are smooth).
  - Weight `w = pow(decay, k)`.
  - **Mode 0, *plate***: `acc += w·max(V_k − V_0·key, 0)`, then add V_0 back. This keeps the current frame and adds only the changes, so static backgrounds don't fog.
  - **Mode 1, *mean*** (box long exposure): `acc += w·V_k; acc /= Σw`.
  - **Mode 2, *lighten***: `acc = max(acc, w·V_k)`.
  - Finish with the soft clip `1 − exp(−g·acc)` from note 02 §2.2.
- **Cost [est].** K reads per pixel, or 2K with temporal lerp. K = 16 at 1280×720×60 is about 1–2 G reads/s, comparable to `scanBeam` (main doc §9.3: about 2.6 G reads/s, judged fine). The atlas tile is a downscaled copy (default scale 0.5), so ghosts are softer than the live frame. That reads naturally as "past", but it is a visible difference.
- **Limit.** `K·every ≤ frames − 2` (default 64 frames; main doc §9.3 budgets about 120 frames at 720p in RGBA8).

---

## 2. Long exposure and light painting

### 2.1 History (dated, sourced)

- **c. 1912–1915, Frank B. and Lillian M. Gilbreth: cyclegraph and chronocyclegraph** (motion study) [primary, 1915 AAAS paper].
  - "Our next step was to attach a miniature electric light to the hand of the worker; to photograph the worker… and thus to obtain the motion path under actual working conditions. Through the use of an interrupter in the light circuit we obtained the photography of time in a single exposure. Later, through a time controlled interrupter, we obtained photographs of exact even periods of elapsed time of any desired duration. Through the use of a special arrangement we obtained time spots that were arrowshaped that gave us the invention of the photography of direction" [2, pp. 10–11].
  - Records were stereoscopic (stereochronocyclegraphs) and were made into wire "motion models" [2, p. 11].
  - The paper cites Muybridge and Marey as predecessors [2, footnote p. 10].
  - The "special arrangement" for arrow-shaped spots is not described in this paper **[uncertain]**.
  - Exact page numbers are from an OCR without clear running heads **[uncertain]**. The paper also cites earlier Gilbreth papers of 1915 on "Chronocyclegraph Motion Devices" [2].
- **1935, Man Ray, *Space Writing (Self-Portrait)***, gelatin silver print, Bowdoin College Museum of Art 1987.15.
  - A Bowdoin essay: "Man Ray uses a long exposure to capture several moments in one image… the passage of time shown in the movement of his pen light"; "The signature is backwards to the viewer" [7, secondary].
  - That the hidden mirrored signature was found by Ellen Carey (Smithsonian, 2009) is from search results only **[uncertain]**.
- **1949, Gjon Mili and Pablo Picasso, light drawings (Vallauris).** LIFE ran them on 30 January 1950. As quoted from that issue, Mili "took his photographs in a darkened room, using two cameras, one for side view, another for front view" [8, quoting LIFE].
  - The same source paraphrases that the shutters were left open for the light streaks while a 1/10,000-second strobe froze Picasso. I read this only as quoted and paraphrased on a blog that links the Google Books scan; I did not open the scan **[primary via secondary]**.
  - The two-camera rig makes the drawings stereo pairs of a 3D light path, like the Gilbreths' stereo cyclegraphs.
  - The account that Mili was inspired by his 1945 photographs of skater Carol Lynne with lights on her skates comes from search snippets only **[uncertain]**.
- **1957 onward, Whitney's open-shutter light machine** (note 06 §1.1): a light "completed one excursion for each frame" with the shutter open [6, p. 184]. This is light painting as an animation process, one painting per frame.

### 2.2 Model [derived]

**Vector-beam form (lights in the dark)**, with light path q(τ), intensity L(τ) and spot g:

```
O(p) = ∫ L(τ) · g(p − q(τ)) dτ           ≈ (L/|q̇|) · (g convolved along the curve)
```

- **Brightness per unit length ∝ L/|q̇|**: slow strokes and turning points glow. This is the same dwell law as CRT vector displays and `scanBeam`.
- **Interrupter (Gilbreth)**: `L(τ) = Σ_j P(τ − jT)`, which gives a dotted line. The dot spacing |q̇|·T measures speed.
  - With an **asymmetric pulse** P (fast rise, slow decay, or the reverse), each dot becomes a teardrop elongated along the motion and graded in brightness, so it shows direction. This is one mechanism that would produce "arrow-shaped" spots. The Gilbreths' own mechanism is not stated in [2] **[uncertain]**.
- **Flash at the end (Mili)**: `O = ∫_shutter (light) + V(t_flash)`, a sharp figure inside its own trail (front- or rear-curtain sync).

**Scene form (long exposure of a lit scene)**: `O(p) = (1/T)∫_T V(p, τ) dτ`, a box. Static parts stay sharp, moving parts ghost, and lights become lines.

**Combine rule.**
- **Film**: the exposure H adds, then density follows the characteristic curve (toe and shoulder). Emulate as `filmCurve(Σ)`.
- **Digital stacking "lighten"**: `max_τ V`. Crossings don't brighten, dwell is lost, nothing saturates.
- **Hydra 8-bit feedback**:
  - Additive: `y_n = q(y_{n−1} + g·key_n)`, where q rounds to 1/255. Increments below 0.5/255 are lost, so a dim or fast light never registers.
  - Decay: `y_n = q(d·y_{n−1})` stalls where (1−d)·y < 0.5/255 (main doc §4: 24/255 at d = 0.98).
  - **Fix at T2**: stochastic rounding. Add `(hash(p, frame) − 0.5)/255` before the store. Then E[q(x + dither)] = x, so both small increments and slow decays are right *on average*. The cost is fine noise that integrates out visually [derived]. This only helps if the output is written straight from the shader with that offset; Hydra's RGBA8 store then does the rounding.
  - **Exact**: RGBA16F outputs (T4; main doc §8.1). A T3 raw-GL float framebuffer is possible but fragile (main doc §4).

### 2.3 Visual traits

- Continuous glowing lines on black; brightness rises where the hand slows; crossings brighten on film.
- Dotted or teardrop time-marking (chronocyclegraph).
- Ghosted, semi-transparent figure with a sharp flash-frozen copy (Mili).
- 3D paths read as tangles. In stereo (Gilbreth, Mili's two cameras) they read as wire sculpture.
- A soft "bloom" where film saturates. A hard clip in a digital max-stack.

### 2.4 Hydra mapping

| Stage | Tier | Status | How |
|---|---|---|---|
| Key the light (live camera) | T1 | ✅ | `src(s0).thresh(th)`, or `luma(th, soft)` |
| Max-hold accumulate | T1 | ✅ | `lighten` combine + feedback (note 02 §5.1(d)); exact in 8 bits |
| Additive accumulate | T1 | 🟡 | `src(o0).add(key, g)`: clips at 1 and loses increments < 1/255 |
| Additive, unbiased in 8 bits | T2 | 🟡 proposed | `lightPaint` with dithered rounding (below) |
| Additive, exact, with smooth decay | T4 | ❌ | half-float outputs (main doc §8.1) |
| Box long exposure of a scene (≤ about 1 s) | T3 | 🟡 | `.chrono(K, 1, 1, 0, 0, mean)` over the atlas |
| Interrupter, time-marks | T1/T2 | ✅ | multiply the key by a pulse train in time (`()=>…` argument) |
| Flash-freeze in the trail (Mili) | T1 | ✅ | `.layer()` or `.add()` the current frame, gated |
| Synthetic beams (no camera) | T2 | ✅ | evaluate the beam path at M sub-steps inside the shader: an exact box with no feedback (note 06 §5.1(4)) |

### 2.5 Proposed instrument: `lightPaint(prev, cam, th, soft, gain, decay, pulse, mode)` (T2, src)

Usage: `lightPaint(o0, s0, .7, .05, .5, .995, ()=>pulse(time), 0).out(o0)`.

GLSL sketch:
- `vec4 a = texture2D(prev, _st); vec4 c = texture2D(cam, _st);`
- `float k = smoothstep(th − soft, th + soft, luma(c)) * pulse;`
- Mode 0 (additive): `a.rgb = a.rgb*decay + gain*k*c.rgb;`
- Mode 1 (max): `a.rgb = max(a.rgb*decay, gain*k*c.rgb);`
- Then `a.rgb += (hash(gl_FragCoord.xy + time) − 0.5)/255.0;` (dither for unbiased rounding) and return `a`.

The `pulse` argument carries the Gilbreth interrupter. For a teardrop mark use `pulse = pow(1.0 − fract(time*f), sharp)`.

Cost [est]: 2 reads per pixel; trivial.

Open point: does the dither survive Hydra's own pipeline unchanged? Some chains add their own blending; this needs a test.

---

## 3. Rotational, pan and zoom streaks during an open shutter

### 3.1 History

- **Principle and practice:** Trumbull's "animated streak photography" and the motion-control stand channels (truck = zoom, table N/S and E/W = pan, table rotation) are in note 02 §2.1. The truck streak is `zoomStreak`.
- **Whitney's cam machine (1960s)** already combined artwork orbit and rotation with a "servo-motorized zoom lens… phased and operated through all or part of its full magnification range in cycles that coincide with the various excursion cycles of the artwork". It had a camera hanger allowing "360° continuous rotation of the camera", all with the shutter open for most of the cycle [6, pp. 185–188]. That is a zoom-and-rotate streak rig a decade before the motion-control era.
- **Marey's rotating apparatus** turned the camera *between* exposures to spread a stationary subject's images across the plate [1, pp. 64–65]. That is the strobed (discrete-u) version of a pan streak.
- **"Zoom burst" / zoom-during-exposure** in still photography: I found no primary source for its origin **[uncertain]**. The effect is fully described by the model below.

### 3.2 Model [derived]

The camera path during one exposure is a family of similarity transforms A(u), u ∈ [0, 1], about a centre c:

```
A(u)·x = c + s(u)·R(θ(u))·(x − c) + t(u)          s = zoom, θ = rotation, t = pan
O(p)   = ∫₀¹ V( A(u)⁻¹ p ) · w(u) du                 w = shutter × fader (variac) × speed weighting
```

- **No Jacobian term** for a camera move over a self-luminous scene. The radiance arriving at an image point is the radiance of whatever scene point it currently sees. w(u) only carries the shutter profile and any non-uniform speed, through dt/du.
- **Streak lines.**
  - Write the move as the flow of a constant generator, `s(u) = e^{σu}`, `θ(u) = ωu`. The orbit of a point is then `c + e^{(σ + iω)u}(x − c)`, a **logarithmic spiral** about c.
  - Pure zoom gives rays (ω = 0). Pure rotation gives circular arcs (σ = 0).
  - Adding a constant pan velocity τ moves the fixed point to `c* = c − τ/(σ + iω)` (complex notation). Every streak is then a log spiral about c*. Pan does not create a new kind of streak; it relocates the centre [derived]. The exception is σ = ω = 0, pure pan, which gives parallel lines.
- **Interpolation choice.** Interpolating the log of the zoom linearly (`s = e^{σu}`) gives uniform sample density along rays. Linear interpolation of the scale (as `zoomStreak` does, `1 + Zu`) piles samples at one end, which note 02 §2.2 identifies as the dolly-speed effect. Expose both as an option.
- **Gap-free sampling.** The streak length at p is `ℓ(p) = |A(1)⁻¹p − A(0)⁻¹p|`. Rotation streaks grow ∝ radius·θ, so a fixed K leaves gaps at the periphery and wastes taps near c. Choose `K(p) = clamp(ℓ(p)·resolution, 2, K)` per pixel, as `stargate` does with its footprint taps.

### 3.3 Visual traits

- Radial bursts (zoom), concentric arcs (rotate), spiral vortices (both), and an off-centre vortex when pan is added.
- Hard head and tail with a box shutter; a tapered tail with a fader.
- Highlights dominate the streaks, since everything is additive. Dark areas thin out.
- With few samples, discrete ghost copies along the spiral: the stroboscopic look.

### 3.4 Hydra mapping

| Stage | Tier | Status | How |
|---|---|---|---|
| Zoom streak | T2 | ✅ shipped | `zoomStreak(tex, K, Z, fade, cx, cy)` |
| Rotate, pan, combined path | T2 | 🟡 proposed | `pathStreak` (below) |
| Rotate streak from built-ins | T1 | 🟡 | `.rotate(k·a)` taps summed with `.add`: about 15 taps max (texture slots, main doc §4) |
| Feedback approximation | T1 | 🟡 | `src(o0).rotate(a).scale(z).blend(src(o1), α)`: exponential tail, lags, and records past frames rather than within-exposure motion (note 02 §4.3) |
| Per-pixel adaptive K | T2 | 🟡 | loop with a constant bound and `break` at K(p) |
| Streak of live camera *during* its exposure (sub-frame) | — | ❌ | the camera delivers one integrated frame. Use a path over the current frame (here) or over history taps (`.chrono` with dx, dy) |

### 3.5 Proposed instrument: `pathStreak(tex, K, zoom, rotate, panX, panY, fade, cx, cy)` (T2, src)

Defaults: K = 64, zoom = −0.4, rotate = 0 (turns over the exposure), pan = 0, fade = 0.85, centre 0.5. Conventions match `zoomStreak`: zoom < 0 trails outward, and with rotate = pan = 0 it reproduces `zoomStreak` up to the interpolation choice.

GLSL sketch:
- `vec2 asp = vec2(resolution.x/resolution.y, 1.0); vec2 c = vec2(cx, cy);`
- Loop `for (int i = 0; i < 128; i++) { if (float(i) >= K) break;`
  - `float u = float(i)/max(K − 1.0, 1.0);`
  - `float s = 1.0 + zoom*u;` (or `exp(log(1.0 + zoom)*u)` for log-uniform taps)
  - `float a = 6.2831853*rotate*u;`
  - `vec2 d = (_st − c)*asp; d = mat2(cos(a), −sin(a), sin(a), cos(a))*d*s;`
  - `vec2 q = c + d/asp − vec2(panX, panY)*u;`
  - Accumulate `texture2D(tex, q)*(1.0 − fade*u)*inside(q)` and count n.
- After the loop: `return acc/n;`

Options worth adding:
- an adaptive K(p) (§3.2);
- jitter of u by a per-pixel hash/K, which trades banding for noise;
- a `strobe` mode that samples only M ≪ K evenly spaced u values, giving Marey-style discrete copies along the camera path.

Cost [est]: K reads per pixel, about 30 ALU ops per tap. K = 64 at 720p60 is about 3.5 G reads/s, near the `scanBeam` budget (main doc §9.3); K = 128 is marginal on an M1. With adaptive K the mean tap count falls a lot for rotation (taps ∝ radius).

---

## 4. Already covered: rolling shutter and photo-finish

- **Rolling shutter** is a row-delay time map, Δ(x, y) = k·y (note 02 §3.3). It ships as `.timeMap` driven by `gradient().g()` or any row ramp.
- **Photo-finish and strip cameras** are the scroll accumulator plus `slit()` (note 02 §3.3 and §5.1(a); package header).

Nothing new is needed. One useful combination is `pathStreak` applied *after* `.timeMap`, which streaks a time-displaced frame. That is a kind-(iii) direction.

---

## 5. Open questions

- **Marey's exact strobe figures** (interval and exposure for the ball and walker plates) are garbled in the OCR I read. Check them in the French 1894 edition on Gallica.
- **Edgerton primary texts** (*Flash!*, 1939; *Electronic Flash, Strobe*) were lending-only. Flash rates and dates for the multiflash classics are unverified.
- **Gilbreth's arrow-shaped spot mechanism**: check the 1915 ASME and Pan-American Congress papers cited in [2].
- **LIFE, 30 Jan 1950**: read the scan directly (Google Books) to confirm the strobe and two-camera details.
- **Dithered 8-bit accumulation** (§2.2): verify in Hydra that the shader's dither survives to the RGBA8 store and that the averaged result is unbiased (measure the stall level with and without it).
- **`.chrono` mode 0 keying on live camera**: is a difference against the current frame enough, or is a slow background model (an EMA) needed to stop noise from accumulating?
- **Adaptive K and divergence**: per-pixel loop lengths cause warp divergence on Apple GPUs. Is it still a win? Benchmark.

---

## Sources

1. E.-J. Marey, *Movement*, trans. Eric Pritchard (London: Heinemann; New York: Appleton, 1895), the English translation of *Le Mouvement* (Paris: Masson, 1894). Internet Archive OCR: https://archive.org/details/movement00mare (text: https://archive.org/download/movement00mare/movement00mare_djvu.txt). Ch. IV "Chronophotography on fixed plates", pp. 54–65; "Chronophotography on moving plates" (photographic gun), pp. 110–113. Page numbers come from the OCR running heads.
2. Frank B. Gilbreth and Lillian M. Gilbreth, "Motion Models: Their Use in the Transference of Experience and the Presentation of Comparative Results in Educational Methods", paper for the AAAS meeting, Columbus OH, 27 Dec 1915 – 1 Jan 1916. https://archive.org/details/motionmodelsthei00gilb (OCR text read; page numbers approximate).
3. Eadweard Muybridge, *Animals in Motion: An Electro-Photographic Investigation of Consecutive Phases of Animal Progressive Movements* (London: Chapman & Hall, 1902 ed.; first 1899), Preface. https://archive.org/details/animalsmotion00muyb (OCR text read).
4. MIT, Edgerton Digital Collections, "Multiflash" (technique page), via the Wayback Machine snapshot of 15 Feb 2016: http://web.archive.org/web/20160215010745/http://edgerton-digital-collections.org/techniques/multiflash. The live MIT Museum page (https://mitmuseum.mit.edu/collections/harold-doc-edgerton/techniques) refused automated access.
5. Wikipedia, "Harold Eugene Edgerton" (low trust; the claims used are uncited there). https://en.wikipedia.org/wiki/Harold_Edgerton
6. John Whitney, "Animation Mechanisms" (1971, commissioned by *American Cinematographer*), reprinted in J. Whitney, *Digital Harmony* (Byte Books, 1980), Appendix pp. 183–188. https://archive.org/details/DigitalHarmony_201611 (see note 06, source 1).
7. Meg Bunke, "Man Ray, Space Writing (Self-Portrait), 1935", *Under the Surface: Surrealist Photography*, Bowdoin College, 5 Feb 2014 (student essay; object data Bowdoin College Museum of Art 1987.15). https://research.bowdoin.edu/surrealist-photography/2014/02/05/man-ray-space-writing-self-portrait-1935-2/
8. Austin Kleon, posts tagged "gjon mili", quoting *LIFE*, 30 Jan 1950 (pp. 10–11; Google Books scan https://books.google.com/books?id=_UwEAAAAMBAJ&pg=PA10). https://austinkleon.com/tag/gjon-mili/. The LIFE text was read only as quoted there.
9. Alex Wild, "The Astonishing Stroboscope of Doc Edgerton", *Scientific American* blog, 25 July 2011 (general strobe principle: "An open camera will record an object moving in strobed light as an overlayed set of still images"). https://blogs.scientificamerican.com/compound-eye/httpblogsscientificamericancomcompound-eye20110725the-astonishing-stroboscope-of-doc-edgerton/
