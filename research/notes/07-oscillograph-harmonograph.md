# 07 — Oscillograph and harmonograph art: Laposky's Oscillons, Bute's Abstronics, the harmonograph, and the vector-beam renderer

Scope: the "vector beam" family of scan-domain work. Here the beam does not sweep a raster. It traces an arbitrary path (x(t), y(t)) built from oscillators, and the picture is whatever light that path leaves behind. Covered: Ben F. Laposky's *Oscillons* (from 1950), Mary Ellen Bute and Ted Nemeth's oscilloscope films (*Abstronic*, 1952; *Mood Contrasts*, 1953), and the mechanical harmonograph as the mathematical ancestor. This note also develops the **shared beam-renderer model** that note 10 (audio XY oscilloscope) reuses. The earlier notes split scan-domain work into (a) raster deflection as a forward map (notes 01, 03) and (b) the exposure integral (note 02). This note adds (c): **a beam tracing a path, with brightness per unit length set by dwell time, integrated over an exposure or a phosphor's persistence.** Citation marks are `[n]` and point to **Sources** at the end. Hydra facts come from the main doc §4 and note 04, cited as "[source 04]".
Labels: **[primary]** = the artist's own account or a contemporaneous technical text. **[derived]** = my own maths or reasoning; no source states it. **[uncertain]** = sources conflict, the source is weak, or I could not verify. **[est]** = a performance guess. Nothing here was run in a browser, so nothing is **[measured]**.

---

## Summary

1. **Laposky's own texts describe the method, not the circuits.** He used "sine wave, sawtooth, square wave …, triangular wave and pulses", with sine waves "from about 30 through 100,000 cycles per second" [2] **[primary]**. Signals went into the scope's X/Y inputs, into extra "uniquely designed magnetic deflection circuits" fed mostly with "low-frequency sine waves", and into the beam (intensity) circuit [2]. Up to "70 different settings of controls" per Oscillon, and "over 60 different electronic instruments" by 1969 (37 in 1953 [1]). His only recipe, for *Oscillon 19*, is one sentence: a sine into "a circular amplifier (as used in some radar-type circular sweeps) modulated by a sine wave generator output; with amplifier distortion" [2]. No schematics survive; a 2011 physics paper that studied his work found none either [6]. **The emulation is therefore a reconstruction of a vocabulary** (Lissajous, polar sweep, AM/FM, distortion, Z modulation), not of specific circuits.
2. **"Long exposure" applies only to his later colour work.** The 1952–53 black-and-white work used fast lenses (f/1–2) on Linagraph 35 mm film and single frames, to *freeze* figures that were moving [1][2]. From 1956 the colour work used a 4×5 camera with an f/2 aerial lens and "time exposures of up to one-half a second". Sync circuits held the figure still for those exposures [2] **[primary]**. Colour came from a **rotating red/blue/green filter wheel in front of a white (P4) tube**, with its speed set by a rheostat [2]. That makes the colour a function of *screen position × time*, not of the signal. It is emulable exactly per sample (§6.3).
3. **Bute's oscilloscope came from Dr. Ralph Potter of Bell Telephone Laboratories**, who "designed an electronic circuit for such an application of the oscilloscope" [3] **[primary]**. She described the controls as turning "knobs and switches on a control board" to "'draw' with a beam of light". She built a "repertoire" of forms and synchronised it to music: Copland's "Hoe Down" and Gillis's "Ranch House Party", combined as *Abstronic* [3]. Before that came Theremin (a public demonstration on 31 Jan 1932) and Schillinger [3][4]. Per her own 1954 text the *Abstronic* figures were "colored by hand". CVM describes optical printing "with other images and color filters" [5]. The two accounts conflict **[uncertain]**.
4. **The harmonograph is the same mathematics with friction.** Damped sums of sines, x = Σ Aᵢ e^{−dᵢt} sin(fᵢt + φᵢ), turn closed Lissajous figures into inward spirals. The source of the damping is pen friction: "one long spiral commencing at the outside and ending at the centre when friction has brought the pendulums to rest" [7] **[primary]**. Laposky took this lineage explicitly from harmonographs, pendulum light-tracings photographed "with an open shutter in a darkened room", and Lissajous [1][2].
5. **The beam renderer has a closed form per segment [derived; matches the woscope/Oscilloscope shaders [9][10]].** Exposure is `E(p) = ∫ I(t) G_σ(p − r(t)) dt`. For a straight segment of length ℓ traversed in Δt it is
   `E_seg(p) = I·Δt · g_σ(d⊥) · [Φ(a/σ) − Φ((a−ℓ)/σ)] / ℓ`.
   So **intensity per unit length ∝ Δt/ℓ = 1/speed**. This is why turning points, cusps and slow spirals glow and fast strokes and flybacks fade. A fragment shader evaluates this by looping over N segments per pixel. With 2 erf approximations per segment, joints are seamless.
6. **Procedural paths need no feedback.** Every point on the path is a closed-form function of t. A long exposure, a phase drift during the exposure, or a phosphor afterglow are all just a wider t-window inside the same loop. This is the same move as `stargate`'s closed-form exposure. Feedback (`src(o0)`) remains an option for amortising cost (draw 1/M of the path per frame) but inherits the 8-bit stall [source 04].
7. **Cost is the constraint.** N segments × every pixel, with ~2 sines plus ~40 ALU ops each, is roughly 2× a `scanBeam` iteration. **N ≈ 64–128 at 720p60 on a base M1 looks plausible; 256+ probably needs half resolution, amortisation across frames, or a T3 geometry pass [est].** Unlike `scanBeam`, a free-form path offers no cheap bound on which segments can reach a pixel.
8. **Proposed instruments (§8):** `lissajous` (minimal), `harmonograph` (damped, with ink-vs-light mode), `oscillon` (waveform morph, AM/FM, polar "radar" sweep, exposure-window drift, Laposky colour wheel or beam-bound hue), and a `phosphor` tone colour function. All are T2 `setFunction` sources in the package's style.

---

## 1. History (dated, sourced)

### 1.1 The harmonograph and its relatives (19th century)
- **Lissajous, 1857.** He showed "curves resulting from the compounding of the vibrations of two tuning forks held at right angles", projected with mirrors on the forks [7] (secondary account in a c. 1909 handbook; OCR read and lightly corrected **[uncertain on exact wording]**).
- **Blackburn's pendulum.** "The earliest form of the Harmonograph was Professor Blackburn's pendulum". It was "a heavy weight, hanging by a cord, and forced by its attachments to perform an orbit which compounded two rectangular paths", and the curves were "traced in sand or lampblack by a pointer" [7]. The OCR'd date reads "iS^4", which I take as **1844 [uncertain: OCR]**. The source gives no first name. The usual identification as Hugh Blackburn (Glasgow) is **[uncertain: not in the source I read]**.
- **The friction mechanism, in the practitioners' words.** In unison the figure "is not really a succession of circles, but one long spiral". The number of turns "will depend entirely on the amount of friction", which is tuned with the pen counterpoise or by adding weight to the bobs [7] **[primary]**. Goold, Benham, Kerr & Wilberforce's *Harmonic Vibrations and Vibration Figures* (Newton & Co., London; undated, later than 1907 from internal evidence) is the handbook Laposky cites as his harmonograph reference [2, ref. 24].
- **Photographic light pendulums.** Laposky notes that "Pendulums with a pinpoint light at the bottom have been suspended over photographic paper or a camera with an open shutter in a darkened room" [2] **[primary]**. This matters for emulation: a **pen** lays down uniform ink per unit length, but a **light** records exposure ∝ dwell time (§3.4).

### 1.2 Ben F. Laposky (Cherokee, Iowa; 1914–2000)
- **Pre-history.** About 30 years before 1969 he worked on "'magic line' patterns from mathematical magic number squares and projections of geometric solids". He drew on "serial rhythms as expounded by Joseph Schillinger" and Hambidge's dynamic symmetry [2]. The engineer C. Burnett had suggested oscillograms for design in 1937 (*Electronics*, June 1937) [2]. A 1947 *Popular Science* item had General Electric engineers proposing scopes for textile designers [1].
- **1950.** "I began work in 1950 on the electronic abstractions while experimenting with … harmonograph tracing machines and pendulum pattern makers" [2] **[primary]**.
- **1952–53.** Plates in *Scripta Mathematica* (Sept–Dec 1952) and *Design* (May 1953) [1]. The travelling exhibit **"Electronic Abstractions"**, 50 prints of 11×14 in. on 16×20 in. mounts, opened at the Sanford Museum, Cherokee, in **1953** [1][2], then went to the Des Moines Art Center (Mar–Apr 1953) and 12 more venues in 1953–54 [1]. The 1953 booklet says "37 electronic instruments of various types especially constructed or modified", and that the 56 patterns in it were chosen "from nearly 6,000 composed and photographed thus far" [1] **[primary]**. Laposky himself calls the 1953 show "the first exhibit anywhere of computer-type art" [2].
- **1956.** "In the case of color work (started in 1956)…" [2] **[primary]**.
- **1969.** "Oscillons: Electronic Abstractions", *Leonardo* 2, 345–354 (received 6 May 1969). It was reprinted in Malina (ed.), *Kinetic Art: Theory and Practice* (Dover, 1974), which is the copy read here [2]. By then he had photographed "over 10,000 black and white traces … and several thousand in color", and the work had been shown "over 188 times, in 37 states and 16 countries" [2].
- **Circuits are lost.** Denisov & Ponomarev (*Chaos* 21, 2011) argue from the booklet's photos that some Oscillons look like chaotic attractors and neuronal "bursting" limit cycles, so the circuits were "essentially nonlinear". They state: "We didn't find any information concerning circuits used by Laposky … We doubt that such information exsists" [6]. Treat their attractor reading as an interpretation **[uncertain]**. It does license a "nonlinear/chaotic" mode (§8.5).
- **Archive.** The Sanford Museum hosted the 1953 show [1]. I found no online finding aid for a Laposky collection there, and the vasulka.org Laposky folder cited by [6] returned 403 **[uncertain where the originals are]**.

### 1.3 Mary Ellen Bute (1904–1983) and Ted Nemeth
- **Theremin, 1932.** "I discussed with him the idea of developing a device for the free control of light and form in movement, synchronized with sound … on January 31, 1932, we gave our first demonstration of 'The Perimeters of Light and Sound and Their Possible Synchronization.' This was an early use of electronics for drawing" [3] **[primary]**. In a 1976 talk she described an earlier experiment with Theremin: "We submerged tiny mirrors in tubes of oil, connected [them] to an oscillator, and drew where these points of light were flying" [4] **[primary]**. That is a mirror-galvanometer light pen, the same principle as Lissajous's forks and today's laser galvos.
- **Schillinger.** She worked "with Joseph Schillinger using his theory of mathematical composition as applied to the kinetic arts" [3].
- **Animated abstract films, 1934–1950.** Per CVM's filmography: *Rhythm in Light* (1934), *Synchromy No. 2* (1935), *Spook Sport* (1939, "directed by Bute, animated by Norman McLaren"), *Polka Graph* (1947), *Color Rhapsodie* (1948), and others [5]. She called the series "Seeing Sound" [5]. Her own comment on frame-by-frame animation: "the spontaneity of the artist's concept and design becomes extremely attenuated" [3].
- **The oscilloscope.** "Dr. Ralph Potter, of the Bell Telephone Laboratories … designed an electronic circuit for such an application of the oscilloscope. The equipment based on his design was then engineered and constructed" [3] **[primary]**. CVM gives the scope as a "Precision Series ES-500A" [5]. I did not find a manual for it **[uncertain on its specifications]**.
- **Her control vocabulary [primary, 3]:** "By turning knobs and switches on a control board I can 'draw' with a beam of light with as much freedom as with a brush … By careful conscious repetition and experiment, I have accumulated a 'repertoire' of forms … an infinite variety of forms can be made to move in pre-determined time rhythms, and be combined or altered at will." Also: "Beautiful Lissajous curves, e.g. can be put through a choreography". The figures "can be made to move on the horizontal and vertical planes, toward or away from the spectator … luminescence and shadow can be deployed; and the illusion of 3 dimensional space can be aroused. And all this can be synchronized with music."
- **Films.** *Abstronic* (CVM dates it 1952; ~7 min) combines her "first two abstronic films", set to Copland's "Hoe Down" and Don Gillis's "Ranch House Party" [3][5]. *Mood Contrasts* (CVM: 1953) [5]. Other sources date *Abstronic* to 1954 **[uncertain]**. Her article appeared in *Films in Review* 5(6), June–July 1954 [3]. Laposky cites it as p. 261 [2]; other listings give pp. 263–266 **[uncertain page]**.
- **Colour.** Bute, 1954: "The figures and forms in Abstronic have been colored by hand. But I have been promised three-color electronic tubes" [3]. CVM: "captured on film and then optically printed with other images and color filters" [5]. Both may be true (hand-coloured mattes plus optical printing) **[uncertain]**.
- **Nemeth's lab materials.** CVM holds Nemeth's small negatives of "light trails … extracted from film clips recorded from oscilloscope screens", and notes the images "are not raster-based, they are calligraphic" [5].
- **Laposky on Bute and McLaren.** He lists McLaren's "stereographic movie short for the Festival of Britain" and Bute's "hand-colored 16 mm motion picture, modulated by music, 'Abstronics'" as related work [2]. On music-driven figures he adds: "these figures are usually not as aesthetically pleasing as those composed in other ways. They are also difficult to photograph exactly because of the very fast motion of the musical traces" [2]. Note 10 picks this up.

---

## 2. The apparatus, stage by stage

| # | Stage | What it did | Source |
|---|---|---|---|
| 0 | **Oscillators** | Sine (30 Hz–100 kHz), sawtooth, square, triangle, pulses. Laposky explains saw/square/triangle as harmonic sums ("all the harmonics", "odd harmonics", "even harmonics"). He has triangle as *even* harmonics, which is wrong: a triangle has odd harmonics at 1/n². | [2] **[primary]**; correction **[derived]** |
| 1 | **Combination / modulation** | Generators "connected to the oscilloscope inputs in parallel, in series or otherwise modulated". "Electronic switches, which can display two separate figures on the screen" (chopper/multiplexing). Input modifications produce "spirals, roulette figures, rosettes". | [2] |
| 2 | **Extra deflection** | "Uniquely designed magnetic deflection circuits, to which were fed waveforms—especially low-frequency sine waves", in addition to the scope's X/Y inputs. "Circular amplifier (as used in some radar-type circular sweeps)" for *Oscillon 19*. | [2] |
| 3 | **Nonlinearity** | "With amplifier distortion" (*Oscillon 19*). Denisov reads some figures as chaotic attractors. | [2]; [6] **[uncertain]** |
| 4 | **Z (intensity)** | "Waveforms were fed into the beam circuit, modifying the intensity of the electron beam itself, and also creating new figures or textures." | [2] |
| 5 | **CRT & phosphor** | Four different scopes. P1 (green) standard; P11 (blue) for b/w photography; P4 (white) for colour. (OCR reads "PI", "PI 1".) Static traces risk "destructive burn spots on the phosphor". | [2] |
| 6 | **Colour filter** | Rotating wheel of red, blue and green segments in front of the P4 tube, speed via rheostat. Other segment sizes and sequences were also used. Polarisers with birefringent plates were tried and dropped (too little light). Additive mixing: "a red trace superimposed over a green trace produces yellow". Rejected alternatives: shadow-mask tubes ("half-tone effect"), three tubes plus dichroic mirrors. | [2] |
| 7 | **Camera** | B/w: f/1–2 lenses, Linagraph 35 mm, later 4×5 fast film. Colour: aerial colour film, f/2 aerial lens on 4×5, exposures up to ½ s, figures stopped with "sync" circuits ("in some cases this did alter the shape"). | [1][2] |
| 8 | **Selection** | ~10,000 b/w and several thousand colour exposures; the best were printed. | [2] |
| B | **Bute/Potter rig** | Control board of knobs and switches; Potter's circuit; Precision ES-500A scope; 35 mm motion-picture photography; hand colouring and/or optical printing; music sync. | [3][5] |

---

## 3. The shared beam-renderer model [derived]

This section is the reference model for both this note and note 10.

### 3.1 Exposure integral
Let the beam centre follow r(t) with current (Z) I(t). Let the spot be an isotropic Gaussian, `G_σ(v) = exp(−|v|²/2σ²) / (2πσ²)`. Below saturation, phosphor emission (and film exposure) is roughly proportional to deposited charge, so the exposure over a window W is

`E(p) = ∫_W I(t) · G_σ(p − r(t)) dt`.

**Dwell time.** Substitute arc length s, with ds = |r′(t)| dt:

`E(p) = ∫ (I / |r′|) · G_σ(p − r(s)) ds`.

The line's charge per unit length is λ = I/|r′|, so **brightness per unit length ∝ dwell time = 1/speed**. This is the same mechanism as Scanimate's intensity compensator (note 01) and Rutt/Etra's "brightness changes due to the speed of the beam" (note 03), but here it is the whole picture, not a correction.

### 3.2 Discretisation into segments
Sample the path at t_k = t₀ + kΔt, k = 0…N, and interpolate linearly. On segment k, with r_k → r_{k+1}, length ℓ, unit direction û and constant speed ℓ/Δt:

```
E_k(p) = I_k Δt · (1/ℓ) ∫₀^ℓ G_σ(p − r_k − s û) ds
       = I_k Δt · g_σ(d⊥) · [Φ(a/σ) − Φ((a − ℓ)/σ)] / ℓ
```
where
- a = (p − r_k)·û is the distance along the segment;
- d⊥ = |(p − r_k) × û| is the distance across it;
- g_σ(d) = e^{−d²/2σ²}/(√(2π)σ);
- Φ(z) = ½(1 + erf(z/√2)).

Then **E(p) = Σ_k E_k(p)**. Three properties follow:
- Inside a long segment (σ ≪ a < ℓ − σ), E_k ≈ I_k (Δt/ℓ) g_σ(d⊥). The factor **Δt/ℓ is the dwell weighting**.
- As ℓ → 0, the bracket/ℓ → g_σ(a), so E_k → I_k Δt G_σ(p − r_k), a stationary spot. There is no division by zero, but code needs a branch when ℓ is below about σ/4.
- Adjacent segments' Φ terms telescope, so **joints add up exactly**, with no bright dots at vertices. m1el's woscope [9] derived this same integral (via erf). Hansi Raber's *Oscilloscope* uses it too, credited to m1el [10][11].

**Cheaper capsule approximation:** `E_k ≈ I_k Δt · g_σ(d_seg) / max(ℓ, √(2π)σ)`, where d_seg is the clamped point-to-segment distance. The max() keeps the ℓ → 0 limit right. It over-counts each joint (both end caps light the same σ-disc), by up to ~2× when ℓ ≈ σ. That is visible as beading on finely sampled curves and negligible when ℓ ≫ σ. The erf form costs about 15 more ALU ops per segment and is preferred.

**Interpolation between samples.** A real scope's deflection amplifiers are band-limited, so its beam never makes the sharp corners that linear segments make. woscope lists this as a known flaw and suggests sinc interpolation [9]. For procedural paths, just raise N until ℓ is a few σ. For audio (note 10), upsample.

### 3.3 Display transfer
- **Phosphor/film saturation.** A pixel value of `V = 1 − exp(−k·E)` gives a soft knee. Tinting per channel with different k (e.g. k·(0.25, 1, 0.35) for P1 green) makes saturated cores go **white-hot with green halos**. woscope reached the same look empirically by adding a little red and blue so "oversaturated pixels look white" [9]. Hansi's shader uses a power curve, `alpha = pow(alpha, 1 − base)` [10].
- **Do this in-chain, before `.out()`.** Inside one Hydra shader the sum is float. The output framebuffer is RGBA8 and clamps at 1.0 [source 04]. Tone-map first and only the 8-bit display quantisation remains.

### 3.4 Light vs ink
- **Light** (CRT, light pendulum, Laposky): weight per segment = I Δt. Dwell brightening applies.
- **Ink** (pen harmonograph): uniform density per unit length, so weight per segment ∝ ℓ. Only pen friction and pooling at slow speeds break this. Goold et al. discuss line quality against pen pressure and friction [7].

A `dwell` parameter blends `w = mix(ℓ/ℓ̄, 1, dwell)·Δt`, where ℓ̄ is the mean segment length. dwell = 1 gives the CRT look and dwell = 0 gives the drawing-machine look.

### 3.5 Per-pixel GLSL pattern
A Hydra `src` function runs once per pixel. With no vertex stage [source 04], each pixel loops over all segments:

```glsl
// p: pixel position in path units; sig: beam σ in the same units
vec2 q0 = path(t0);  float E = 0.0;
for (int i = 1; i <= NMAX; i++) {             // GLSL ES 1.0: constant bound
  if (float(i) > N) break;
  float t = t0 + float(i) * dt;
  vec2 q1 = path(t);                          // inline: closed-form oscillators
  vec2 d = q1 - q0;  float l = length(d);
  vec2 u = l > 1e-6 ? d / l : vec2(1.0, 0.0);
  vec2 r = p - q0;
  float al = dot(r, u), ac = r.x*u.y - r.y*u.x;
  if (abs(ac) < 4.0*sig) {                    // cheap reject across the segment
    float along;
    if (l > 0.25*sig) {                       // erf pair, vectorised (A&S 7.1.27-type approx)
      vec2 z = vec2(al, al - l) * (0.70710678 / sig);
      vec2 s = sign(z), a = abs(z);
      vec2 w = 1.0 + (0.278393 + (0.230389 + (0.000972 + 0.078108*a)*a)*a)*a;  w *= w;
      vec2 ef = s - s / (w*w);
      along = 0.5 * (ef.x - ef.y) / l;
    } else {
      along = exp(-0.5*al*al/(sig*sig)) * (0.39894228 / sig);
    }
    E += Z(t) * dt * along * exp(-0.5*ac*ac/(sig*sig)) * (0.39894228 / sig);
  }
  q0 = q1;
}
```
The erf coefficients are the ones in Hansi Raber's shader [10]. The functional form is the Abramowitz & Stegun type; I did not open A&S itself, so the citation **[uncertain]**. GLSL ES 1.0 has no erf. Helper functions can be declared with the wrapper-escape trick [source 04], but inlining avoids name clashes between several `setFunction`s in one shader.

### 3.6 Cost [est]
- **Per iteration:** the path itself (2 sines for Lissajous, 4 sines plus 2 exps for a harmonograph) plus ~40 ALU ops, 2 exps and 1 reciprocal. That is about **2× a `scanBeam` loop iteration**, without the texture read.
- **Frame cost at 1280×720:** 0.92 Mpx × N. At N = 128 that is 118 M iterations per frame, or 7 G/s at 60 fps. `scanBeam` at ~47 iterations per pixel is about 2.6 G/s (main doc §9.3), and that has not been measured on an M1 yet.
- **My guess for a base M1 in Chrome:** N ≈ 64–128 holds 60 fps at 720p, and N = 256 needs 30 fps, a lower `setResolution`, or the amortisation in §3.7. **Measure before trusting this.**
- **The across-reject helps** (most segments fail `|ac| < 4σ` for most pixels), but the path still has to be evaluated for every segment.
- **Whole-figure bounding box:** if the figure's extent plus 4σ misses the pixel, return early. That is free and saves a lot when the figure is small.

### 3.7 The alternative: accumulate across frames (feedback)
`osc…` → `E_frame` → `.add(src(o0).mult(decay))` → `o0`.
- **Physical meaning.** Phosphor persistence, or a camera exposure longer than one video frame. A frame draws only *its* slice of the path, so the work per frame is N/M segments and the figure builds up over M frames.
- **Use for procedural paths.** In reality the figure repeats hundreds to thousands of times per video frame (30 Hz–100 kHz [2] against 60 fps). Drawing slice f mod M of a closed figure each frame is therefore **temporal supersampling**: same picture, 1/M the cost, plus an afterglow on change.
- **Costs.** 8-bit feedback stalls (0.98 decay stalls at 24/255 [source 04]), and a per-frame contribution below 0.5/255 is lost entirely. So faint fast strokes vanish exactly where dwell weighting has made them faint. The in-shader window (§3.1, wider W) has neither problem and is the default. Use feedback for motion trails and for amortising large N.

---

## 4. Mathematical vocabulary (what the instruments must cover)

All of this is **[derived]**, standard trigonometry applied to the sources' descriptions.

- **Lissajous:** x = A sin(a t + δ), y = B sin(b t). The figure closes when a/b is rational. For coprime integers a, b it closes after t = 2π, touching each vertical edge (x = ±A) a times and each horizontal edge b times.
- **Why the edges glow.** For x = A sin(ωt), time spent per unit x is ∝ 1/√(A² − x²) (the arcsine density), which diverges at ±A. **The bounding box of a Lissajous figure glows**, and so do its turning points and cusps.
- **Pseudo-3D rotation from phase drift.** C(t) = (sin bt, cos bt, sin at) lies on a cylinder. Rotate it by δ about its axis and project orthographically, and you get (sin(bt + δ), sin at): a Lissajous figure. A slowly drifting δ (slight detuning) therefore *reads as a rotating 3D curve*. This matches Laposky's "three-dimensional appearance of some Oscillons are due to phase differences" [2] and Bute's "illusion of 3 dimensional space" [3].
- **Harmonograph (lateral, two pendulums per axis):**
  x = e^{−d₁t} A₁ sin(f₁t + φ₁) + e^{−d₂t} A₂ sin(f₂t + φ₂), and y likewise with f₃, f₄.
  In unison it makes a spiral, as Goold describes [7]. Near-unison gives slow beating, the "watered" moiré bands of twin-elliptic figures [7]. With dwell weighting the centre (slow, dense) glows; in ink mode it is merely dense.
- **Polar ("radar circular sweep") [2]:** x = R(t) cos ωt, y = R(t) sin ωt, with R(t) = R₀(1 + m sin Ωt). Rational Ω/ω gives rosettes and roulettes, and a slow sweep gives spirals. This is the reconstruction of *Oscillon 19*'s description **[derived/uncertain]**.
- **Rotation via quadrature.** Feeding (sin, cos) of a slow oscillator into a 2×2 multiplier rotates the whole figure. This is the same sine–cosine rotation stage as Scanimate's (note 01).
- **AM:** amplitude × (1 + m sin Ω t) gives "pulsating" figures [2]. **FM:** phase += β sin Ω t, so the figure "undulates".
- **Waveform shapes** (phase φ = 2π·fract): triangle(φ) = 1 − 4|fract(φ/2π + ¼) − ½|; saw = 2 fract(φ/2π) − 1; square = sign(sin φ). A saw's flyback is one long, fast segment, so dwell weighting automatically makes the retrace nearly invisible, as on a real scope. Square waves on XY give **bright dots at the corners** joined by faint transition lines.
- **"Solid appearing sheets"** at high frequencies [2]. When the X frequency is far above Y and not locked, the trace fills a band. In emulation: a large a/b, and an exposure window spanning a phase drift.
- **Nonlinear distortion:** soft clip x → tanh(gx)/tanh(g) bends straight figures into cushions, and folding (x → sin(gx)) wraps them. This is "amplifier distortion" [2] reconstructed **[uncertain]**.

---

## 5. Parameters to expose

| Group | Parameter | Range / note |
|---|---|---|
| Oscillators | fx, fy (ratio), extra f₂, f₄ | rationals for closed figures; detune for drift |
| | phase δ | pass from JS as `()=>…` modulo 2π (see §9 precision note) |
| | shape | 0 sine … 1 triangle … 2 saw … 3 square (morph) |
| Modulation | am, fm, modf | depth and rate of a third oscillator |
| | circ | 0 = Cartesian XY, 1 = polar "radar" sweep |
| | rot | quadrature rotation angle |
| | drive | nonlinear distortion gain |
| Damping | damp, turns | harmonograph decay rate; how much of the decay to draw |
| Beam | beam | σ in pixels (focus) |
| | z, zf | intensity modulation depth and rate (Laposky's beam-circuit input) |
| | dwell | 1 = light (CRT), 0 = ink (pen) |
| Exposure | expo | width of the t-window in units of drift; long exposure |
| | n | segments per exposure (quality ↔ cost) |
| Phosphor / film | gain, tint | saturation knee and phosphor colour (P1 green, P11 blue, P4 white) |
| Colour | wheel, sectors, hub | Laposky filter wheel: rate, sector count, hub position |
| | hueRate | beam-bound hue (path-time colour); not Laposky, a modern RGB-laser look |

---

## 6. Visual traits (with mechanism)

1. **Hot edges and turning points.** Dwell time ∝ 1/speed. Sine extremes and cusps glow; Lissajous bounding boxes are outlined in light (§4).
2. **Thin, glowing, calligraphic lines on black.** "Not raster-based, they are calligraphic" [5]. The Gaussian spot plus film halation gives soft edges. Laposky shot "without any other light on the scope screen" for contrast [1].
3. **White-hot overlaps with tinted halos.** Phosphor and film saturation (§3.3). Laposky noted additive colour: "red … over a green trace produces yellow" [2].
4. **Pseudo-3D ribbons and "sculptural" forms.** Phase difference read as rotation (§4). Laposky: "an almost sculptural quality … images of luminescent moving masses" [2].
5. **Moiré and "watered" bands.** Near-unison beating in harmonograph and twin-elliptic figures [7], and Op-art moiré effects [2]. Dense line families alias against each other and against the pixel grid.
6. **Sheets and veils.** High-frequency traces fill areas; long exposures integrate a drifting figure into a translucent surface [2].
7. **Laposky colour bands.** The wheel's sector boundaries sweep across the screen while the trace is drawn, so colour depends on where *and when* the beam was. Parts of one line change colour [2] (§8.4).
8. **Spirals to a glowing centre** (harmonograph): damping shrinks the amplitude and slows the beam; with light, the centre over-exposes.
9. **Near-repeatability only.** Laposky: exact repetition would need "close tolerance resistors and capacitors … crystal controlled oscillators" and was not worth it [2]. A small random drift on parameters is authentic.

---

## 7. Hydra mapping table

Status: ✅ doable now as stated · 🟡 doable with a caveat · ❌ not without an engine change.

| Stage | Tier | Status | How |
|---|---|---|---|
| Oscillators (sine/tri/saw/square), ratios, phase | T2 | ✅ | Closed form inside the gather loop. Phases come from JS functions (dynamic uniforms [source 04]). |
| XY deflection → visible path | T2 | 🟡 | N-segment gather per pixel (§3.5). Cost ∝ N × pixels (§3.6). |
| Dwell-time brightness | T2 | ✅ | Built into the segment integral (Δt/ℓ). |
| Gaussian spot / focus | T2 | ✅ | σ = `beam`/resolution.y. |
| Z (intensity) modulation | T2 | ✅ | Per-sample I(t) inside the loop. |
| Polar "radar" sweep, rotation, AM/FM, distortion | T2 | ✅ | Closed-form path variants. |
| Long exposure (½ s, drift during exposure) | T2 | ✅ | Widen the t-window in-shader; no feedback needed. |
| Phosphor persistence on change | T1 | 🟡 | `src(o0).mult(k)` feedback. Stalls at 8 bits and loses faint strokes [source 04]. |
| Phosphor/film saturation, white cores | T2 | ✅ | `phosphor()` colour function in-chain before `.out()`. |
| Rotating colour wheel | T2 | ✅ | Per-sample filter colour F(p, t) inside the loop (§8.4). |
| Shadow-mask or three-tube colour | T2 | 🟡 | Three gathers with offsets, then `add`: ×3 cost. |
| Chaotic / nonlinear circuits | T2 | 🟡 | Integrate an ODE inside the loop. Every pixel repeats the same trajectory, which is wasteful but deterministic (§8.5). |
| Many-thousand-segment paths at full res | T3 | 🟡 | regl draw of woscope-style quads with additive blend into a private framebuffer (note 10 §7.3; main doc §8.3). |
| Float accumulation (no 8-bit stall) | T4 | ❌ | Half-float outputs (main doc §8.1). |
| Optical printing / hand colouring (Bute) | T1 | ✅ | `mask`, `color`, `layer` of separately generated figures. |

---

## 8. Proposed instruments

Package style: `setFunction` sources, short signatures, and defaults that look right immediately. All GLSL below is **untested** and follows the §3.5 kernel. Shared conventions:
- `p = (_st − 0.5) · vec2(aspect, 1)`, so the path lives in a centred square-pixel space with ±0.5 = screen height;
- `sig = beam / resolution.y`;
- **the output is linear exposure** (vec3). Chain `.phosphor()` to display it.

### 8.1 `lissajous(a, b, phase, rot, size, n, beam, gain)` — src
Minimal and fast. One closed period, dwell-weighted.
```glsl
float TAU = 6.2831853;
vec2 p = (_st - 0.5) * vec2(resolution.x / resolution.y, 1.0);
float sig = beam / resolution.y;
if (max(abs(p.x), abs(p.y)) > 0.71 * size + 4.0 * sig) return vec4(0.0, 0.0, 0.0, 1.0); // bbox reject
float N = clamp(n, 2.0, 512.0), dt = 1.0 / N;
float cr = cos(rot), sr = sin(rot);
vec2 q0 = 0.5 * size * vec2(sin(phase), 0.0);
q0 = vec2(cr*q0.x - sr*q0.y, sr*q0.x + cr*q0.y);
float E = 0.0;
for (int i = 1; i <= 512; i++) {
  if (float(i) > N) break;
  float t = TAU * float(i) * dt;
  vec2 q1 = 0.5 * size * vec2(sin(a*t + phase), sin(b*t));
  q1 = vec2(cr*q1.x - sr*q1.y, sr*q1.x + cr*q1.y);
  /* §3.5 segment kernel, Z = 1 */
  q0 = q1;
}
return vec4(vec3(E * sig * gain), 1.0);   // ×sig: line-centre brightness independent of focus
```
Use: `lissajous(3, 2, ()=>time*0.3 % 6.2832, 0, 0.9, 160, 1.5, 0.08).phosphor().out()`.
Cost: N iterations × (2 sin + kernel) [est]. N = 160 is enough for ratios up to about 5:4 at 720p.

### 8.2 `harmonograph(f1, f2, f3, f4, p1, p2, p3, p4, damp, turns, dwell, n, beam, gain)` — src
Lateral harmonograph (§4), drawn from release (t = 0) for `turns` fundamental periods. The whole decay is one exposure, as with a pen or an open-shutter light pendulum [2][7]. The amplitude mix is fixed at ½ + ½ per axis.
```glsl
// path(t) = e^{-damp t} * 0.25*size*vec2(sin(f1 t+p1)+sin(f2 t+p2), sin(f3 t+p3)+sin(f4 t+p4))
// weight per segment: w = mix(l / lbar, 1.0, dwell) * dt   (lbar estimated from t=0 speed × dt)
```
- dwell = 0 gives Goold's ink drawings, with a uniform line and a dense but not glowing centre.
- dwell = 1 gives the light pendulum: a hot centre where the bob slows down.
- Animate `p2` or `f2` slowly for the classic morph.
- Cost: 4 sin + 1 exp per iteration plus the kernel. n = 256–512 is needed because the spiral is long. **Heavy [est]**: use 30 fps, a lower resolution, or §3.7 amortisation.

### 8.3 `oscillon(fx, fy, phase, shape, modf, am, fm, circ, rot, drive, expo, n, beam, gain)` — src
Laposky's vocabulary in one function.
- **Waveform morph** (`shape`): sine → triangle → saw → square on both axes.
- **Modulator** at rate `modf`, applied as AM depth `am` and FM index `fm`.
- **`circ`** blends Cartesian XY with the polar radar sweep, `R(t)(cos, sin)` with R modulated by the AM oscillator. That is the *Oscillon 19* reading.
- **`drive`** is tanh distortion.
- **`expo`** widens the t-window over a phase drift: 0 = one sharp period, 1 = the figure smeared across one full drift cycle ("sheets").
```glsl
// per sample t in [0, 2π·(1 + expo·K)] (K periods of drift per exposure)
float ph  = phase + expo * t / K;                       // phase drifts during the exposure
float mod = sin(modf * t);
float wx  = wave(fx * t + ph + fm * mod, shape);        // wave(): inline morph of the 4 shapes
float wy  = wave(fy * t + fm * mod, shape);
vec2 xy   = vec2(wx, wy) * (1.0 + am * mod);
vec2 pol  = (0.6 + 0.4 * wy * (1.0 + am * mod)) * vec2(cos(fx*t + ph), sin(fx*t + ph));
vec2 q1   = 0.45 * size * mix(xy, pol, circ);
q1 = tanh_(drive * q1) / tanh_(drive);                  // tanh_ via exp; GLSL ES 1.0 has no tanh
q1 = rot2(rot) * q1;
```
Cost: about 6 transcendentals plus the kernel per iteration. n = 128–256 [est].

### 8.4 Colour: Laposky wheel and beam-bound hue (extra inputs to `oscillon`: `wheel, sectors, hueRate`)
The wheel sits between tube and camera, so the transmitted colour depends on **which sector covers pixel p at the moment the beam passes it** [2]:
```glsl
// hub: wheel centre in screen units, e.g. vec2(-1.2, -0.9) (off-screen: the wheel is larger than the tube)
float ang  = atan(p.y - hub.y, p.x - hub.x) / TAU;
float sect = floor(fract(ang - wheel * tAbs) * sectors);         // tAbs = absolute time of this sample
vec3  F    = mod(sect, 3.0) < 0.5 ? vec3(1,0,0) : mod(sect, 3.0) < 1.5 ? vec3(0,0,1) : vec3(0,1,0); // R,B,G order per [2]
Ergb += F * Ek;                                                   // one gather, colour per sample
```
- Because each sample has its own absolute time, an exposure that spans part of a sector passage gives Laposky's "part of it would be red, then blue" [2]. A wide `expo` blends the colours. Synchronising `wheel` to the drift rate "holds color to the desired areas", which needed "close control" on the real rig [2].
- **Unknowns.** Hub position, wheel diameter, sector count and speed range are not given **[uncertain]**. Expose them.
- **Beam-bound hue** (`hueRate`): `F = hsv2rgb(fract(hueRate·t), 1, 1)` paints colour along the path. This is a modern look (RGB lasers, Hansi's per-figure hue [10]), not Laposky's method. Label it as such.
- Cost: one atan per sample, or one hsv per sample, on top of the kernel.

### 8.5 `oscillonChaos(a, b, c, dtc, steps, view, beam, gain)` — src (exploratory)
A **[derived]** reading of Denisov's claim [6]. It integrates a 3-variable ODE (e.g. Rössler: ẋ = −y − z, ẏ = x + a y, ż = b + z(x − c)) with fixed-step RK2 inside the loop, and projects with `view` (rotation). The segment kernel draws each step. Every pixel integrates the identical trajectory, which wastes ALU but is deterministic, so there are no per-pixel differences. Under `mediump`-as-fp16 drivers the chaos diverges *differently on different GPUs*; force `o0.precision = 'highp'` [source 04]. Cost: steps × (RK2 + kernel); 256 steps ≈ 2× `oscillon` [est]. This is a gap of kind **(iii)**: it is not documented that Laposky did this, but it is consistent with the evidence.

### 8.6 `.phosphor(k, r, g, b)` — color
```glsl
return vec4(1.0 - exp(-k * _c0.rgb * vec3(r, g, b)), 1.0);   // default P1: k=1, (0.25, 1.0, 0.35)
```
Chain it *after* the gather and *before* any feedback or `.out()`. Presets: P1 green (0.25, 1, 0.35), P11 blue (0.3, 0.5, 1), P4 white (1, 1, 1) **[uncertain: tints chosen by eye, not from phosphor spectra]**.

### 8.7 Afterglow pattern (T1, documentation only)
```js
oscillon(3, 2, ()=>time*0.2 % 6.2832).phosphor()
  .add(src(o0).mult(solid(0.9, 0.9, 0.9)))   // persistence; stalls at 8 bits
  .out(o0)
```
Prefer `expo` for long exposure. Use this pattern only for trails on change, or with §3.7 slicing to amortise a big N.

---

## 9. Precision and engine notes

- **Phase precision.** Hydra's default float precision is `mediump` except on iOS. Some drivers run it as real fp16, and the `time` uniform "degrades as it grows" [source 04; hydra-synth PR #208]. Compute phases in JS modulo 2π (`()=>time*r % 6.2832`). Never use `sin(f*time)` with large `time` in-shader. Fractional frequency ratios also need highp to stay closed over many periods.
- **One shader per output.** Every `.out()` recompiles. Literal numbers are baked in, so changing a literal `n` recompiles; pass n as a function if it will be modulated [source 04].
- **No sampler is needed.** These sources read no textures, so they do not hit the texture-slot limit [source 04].
- **Name collisions.** Inline the erf and wave helpers. Two `setFunction`s declaring the same top-level helper would clash in one shader [source 04].

---

## 10. Open questions

1. Laposky's circuits. None are documented [6]. What did "uniquely designed magnetic deflection circuits" actually look like? Possibly Sanford Museum or family papers **[uncertain]**.
2. Wheel geometry and speeds (hub, diameter, sectors, rpm): [2] gives none.
3. Bute/Potter circuit and the Precision ES-500A specification. I found no manual.
4. *Abstronic* colour: hand colouring [3] or optical printing with filters [5], or both? Date: 1952 [5] or 1954?
5. The exposure time for Laposky's 35 mm b/w frames is not stated. Only "high speed" lenses and fast film [1][2].
6. Blackburn's year (OCR "iS^4") and identity; the Goold book's exact publication year.
7. Real costs on a base M1: N vs fps for §8.1–8.3, the erf vs capsule kernel, and the across-reject hit rate. None of this is measured.

---

## Sources

1. B. F. Laposky, *Oscillons: Electronic Abstractions — A New Approach to Design* (exhibit booklet, self-published, Cherokee, Iowa, © 1953). Scan on Monoskop: https://www.monoskop.org/images/3/35/Laposky_Ben_F_Electronic_Abstractions_A_New_Approach_to_Design.pdf — primary: exhibit text, 37 instruments, ~6,000 patterns, fast lenses / single 35 mm frames, venues.
2. B. F. Laposky, "Oscillons: Electronic Abstractions", *Leonardo* 2 (1969), 345–354; reprinted in F. J. Malina (ed.), *Kinetic Art: Theory and Practice* (Dover, 1974), pp. 142–151. Scan of the Dover reprint: https://Monoskop.org/images/8/8b/Malina_Frank_J_ed_Kinetic_Art_Theory_and_Practice_1974.pdf — primary: waveforms and ranges, magnetic deflection, *Oscillon 19* recipe, phosphors, colour wheel, exposures, history.
3. M. E. Bute, "ABSTRONICS: An Experimental Filmaker Photographs the Esthetics of the Oscillograph", *Films in Review* 5(6), June–July 1954. CVM transcription: https://www.centerforvisualmusic.org/ABSTRONICS.pdf — primary: Theremin 1932, Schillinger, Ralph Potter, control board, music, hand colouring.
4. M. E. Bute, "Reaching for Kinetic Art" (remarks at the Art Institute of Chicago, 7 May 1976), *Field of Vision* 13 (1985). CVM copy: http://www.centerforvisualmusic.org/Bute_KineticArt.pdf — primary: mirrors-in-oil oscillator experiment with Theremin.
5. Center for Visual Music, "Mary Ellen Bute/Ted Nemeth Oscilloscope Photography" (https://www.centerforvisualmusic.org/ButePhotography.htm) and "Mary Ellen Bute" (https://www.centerforvisualmusic.org/Bute.htm) — archive pages: ES-500A, Nemeth negatives, optical printing, filmography and dates.
6. S. Denisov & A. V. Ponomarev, "Oscillons: an encounter with dynamical chaos in 1953?", arXiv:1007.4790 (2010), *Chaos* 21, 023123 (2011). https://arxiv.org/abs/1007.4790 — secondary: no circuit documentation found; nonlinear/chaotic reading.
7. J. Goold, C. E. Benham, R. Kerr, L. R. Wilberforce, *Harmonic Vibrations and Vibration Figures*, ed. H. C. Newton (Newton & Co., London, n.d., after 1907). archive.org OCR text (item metadata wrongly says 1884): https://archive.org/details/in.ernet.dli.2015.222057 — primary for the harmonograph: friction spiral, Blackburn's pendulum, Lissajous 1857.
8. Hydra internals, as measured and read for this project: main doc `research/scanimate-slitscan.md` §4 and `research/notes/04-hydra-internals.md` ([source 04]); hydra-synth @9d29a9f, https://github.com/hydra-synth/hydra-synth ; PR #208 "fix(precision): default to highp when supported", https://github.com/hydra-synth/hydra-synth/pull/208
9. m1el, "How to draw oscilloscope lines with math and WebGL" (2015-09-17). http://m1el.github.io/woscope-how/ — derivation of the erf segment integral, 1/length factor, additive blending, known flaws.
10. H. Raber (kritzikratzi), *Oscilloscope*, source on GitHub, shader `bin/data/shaders/osci.frag` and `src/OsciMesh.cpp` (@55206af). https://github.com/kritzikratzi/Oscilloscope — erf kernel with per-vertex brightness, tone curve.
11. Oscilloscope Music, "Oscilloscope!" software page (credits M1EL's "physical rendering"). https://oscilloscopemusic.com/software/oscilloscope/
