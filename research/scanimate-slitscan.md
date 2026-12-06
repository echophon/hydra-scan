# Scanimate and slit-scan in Hydra: capability comparison and gap analysis

*Research pass, 2026-12-05.* This document combines five research notes (`research/notes/01–05`) with a round of browser tests on hydra.ojack.xyz (hydra-synth 1.4.0, served unpinned from jsDelivr).

*Round 2, 2026-12-06.* Six more notes (`research/notes/06–11`) add a third family, the **vector beam** (§3.3), plus display physics and camera techniques: Whitney differential dynamics, Laposky/Bute oscillography, CRT phosphor, vector displays, audio XY scope and camera techniques (§5.5–5.7, §7, §10). Nothing in round 2 is built or measured yet. I checked four load-bearing citations against their primary sources and all four held: the IBM phosphor patent (P1 27 ms, P39 110 ms to 10%), the E&S Picture System brochure (OCR of the scan: "15.7 (L) + 3.0 usec", P4), the Web Audio spec's analyser down-mix to mono, and Hydra 1.4's Meyda `loudness`-only extractor. The other citations rest on the notes' own reading.

**Evidence labels.** Every claim carries one of these:

| Label | Meaning |
|---|---|
| **[measured]** | I ran it in headless Chromium against the live editor. |
| **[source]** | Read from a primary document or from hydra-synth/regl source code. |
| **[derived]** | Maths or engineering inference from sourced facts. |
| **[est]** | Performance estimate. Nothing here has been measured on a Mac. |

Headless Chromium on Linux renders WebGL in software (SwiftShader). It shows that code runs and what it looks like. It says nothing about speed or about Metal.

---

## 1. TL;DR

1. **The originals fall into two families. Hydra handles one well and the other badly.**
   - *Value-domain* instruments (Sandin IP, Paik/Abe colorizer, Spectron, keyers, colorizers) change the signal at each pixel. They map almost 1:1 onto Hydra's built-ins.
   - *Scan-domain* instruments (Scanimate, Rutt/Etra, Wobbulator) move the electron beam. They are **forward (scatter) maps**: light lands where the beam goes and adds up. Lines fold over, bunch up and glow, or spread apart and leave gaps.
   - Every Hydra coordinate function is an **inverse (gather) map**, from output pixel back to one source point. It cannot fold, sum overlapping light, open gaps between lines, or collapse a raster into a single bright line.
2. **Slit-scan is three different things.** All three are the same integral, `O(p) = ∫ V(p,τ)·W(p,τ) dτ`, with a different window W:
   - **Optical (Trumbull):** has a **closed form**: one texture read per pixel, no frame history. **[derived]** **[measured]**
   - **Streak:** a box integral, K reads per pixel, no history.
   - **Digital time displacement:** needs **random access to past frames**, which Hydra does not have.
3. **Hydra can be extended from the editor at runtime without a fork, further than expected.**
   - `hydraSynth.regl` is exposed **[measured]**.
   - Anything with a `getTexture()` method works as a Hydra texture **[source]**.
   - I built and tested a **64-frame history atlas** plus a `.timeMap()` function that turns **any Hydra chain into a time map** **[measured]**. The tools survey found no other tool that treats the time surface as a live-coded signal chain.
4. **I built and tested a fragment-only Scanimate beam accumulator** **[measured]**. It sends each scan line forward along a deflected path and adds Gaussian beam light, so folds glow and stretched regions open gaps. The tools survey found no other software Scanimate emulation, and no fragment-only forward-deflection technique.
5. **Hydra's hard limits, with my measurements:**
   - **8-bit feedback.** With a 0.98 decay, feedback stalls at **24/255 (≈9.4%)** and never reaches black **[measured]**.
   - **`prev()` is broken.** It raises WebGL feedback-loop errors every frame **[measured]**.
   - **One texture slot per `src()` call, with no sharing** **[measured]**. A K-tap built-in chain fails silently once K exceeds `MAX_TEXTURE_IMAGE_UNITS`.
   - **Function-valued `setFunction` defaults** are pasted into the GLSL as text, which breaks compilation **[measured]**.
   - **Float buffers.** The browser offers `OES_texture_float`, `EXT_color_buffer_half_float` and others **[measured]**, but Hydra's regl is created with none of them enabled **[source]**.
6. **Mac budget [est].**
   - **Memory is the limit, not bandwidth.** A 120-frame 720p history is 442 MB in RGBA8 or 885 MB in RGBA16F. Reading it with a smooth time map uses under 2% of the M1's 68 GB/s.
   - **Formats.** Use RGBA16F for feedback (filterable everywhere on Apple GPUs). Keep history in RGBA8 or luma-only.
   - **WebGPU** ships in Chrome, Safari 26 (macOS 26 only) and Firefox. It is the natural tier 5 for a 3D-texture history and compute-based beam drawing.
7. **Round 2: a third family, the vector beam (random scan).** Laposky's oscillons, Bute's *Abstronic*, the Whitneys' point fields, vector arcade games, the Vectrex, the E&S Picture System and the audio XY scope all draw with a beam that follows an arbitrary path. Brightness per unit length is ∝ dwell time Δt/ℓ (1/speed), so turning points and endpoints glow [notes 07, 09].
   - **One kernel covers the family [derived 07 §3]:** per pixel, sum `I·Δt·g_σ(d⊥)·[Φ(a/σ) − Φ((a−ℓ)/σ)]/ℓ` over the path's segments. It is T2 for procedural paths; budget N ≈ 64–128 segments at 720p60 on an M1 **[est]**.
   - **Persistence can be computed, not fed back** whenever emission time is known (procedural paths, timestamped vectors, audio samples), so there is no 8-bit stall [notes 07, 08, 10]. Where feedback is unavoidable, ±½-LSB dithered rounding makes 8-bit decay unbiased [derived 08 §6.1].
   - **Whitney published his programs.** Point i's phase is `i·STEP` [primary 06]; resonances are aliasing at rational STEP, and an inverse-index gather makes N in the thousands cheap at T2 [derived 06].
   - **Geometry from JS** (vector lists, audio) needs a data texture (T3). Hydra's audio exposes only Meyda loudness bands, and the spec makes `AnalyserNode` down-mix to mono, so stereo XY needs a splitter and two analysers or an AudioWorklet [source 10].

---

## 2. Scope and method (decisions from the grilling session)

**Faithful first.** Each machine is broken into its signal-chain stages, and each stage is mapped to Hydra.

**Tiers, cheapest first:**

| Tier | Mechanism |
|---|---|
| T1 | Built-in chain functions |
| T2 | `setFunction` custom GLSL |
| T3 | `loadScript` runtime patch (no fork) |
| T4 | hydra-synth fork |
| T5 | WebGPU (Metal-backed on Mac) |

**Kinds of gap:**

| Kind | Meaning |
|---|---|
| (i) | The original could do it; Hydra can't. |
| (ii) | Possible in principle, but nobody has built it. |
| (iii) | A new direction (the main payoff). |

**Constraints:**
- Real-time live performance.
- Minimum machine: base M1 with 8 GB, in Chrome. Safari differences are flagged.
- Inputs: generative patterns, images or type, and live camera.
- Native Metal port: covered in one paragraph only (§9.4).

**Notes behind this document:**

| Note | Lane |
|---|---|
| [`notes/01-scanimate.md`](notes/01-scanimate.md) | Scanimate and ANIMAC: CIC 1969 manual, Tajchman's 1974 thesis, patents, Sieg archive |
| [`notes/02-slitscan-streak.md`](notes/02-slitscan-streak.md) | Trumbull, AC Oct 1969; Youngblood; Levin catalogue; streak practice |
| [`notes/03-rutt-etra-sandin-paik.md`](notes/03-rutt-etra-sandin-paik.md) | Rutt/Etra, Sandin IP, Paik/Abe, other instruments, Crutchfield feedback physics |
| [`notes/04-hydra-internals.md`](notes/04-hydra-internals.md) | hydra-synth @9d29a9f and regl 1.7.0 source, extension points, prior art |
| [`notes/05-tools-webgpu-metal.md`](notes/05-tools-webgpu-metal.md) | TouchDesigner/Jitter/ISF/vvvv/oF/LZX survey, WebGL-on-Metal, WebGPU, M1 budget |
| [`notes/06-whitney-differential-dynamics.md`](notes/06-whitney-differential-dynamics.md) | *Round 2.* John and James Whitney: *Digital Harmony* (1980) programs, the cam machine as an exposure integral, resonance maths |
| [`notes/07-oscillograph-harmonograph.md`](notes/07-oscillograph-harmonograph.md) | *Round 2.* Laposky's Oscillons, Bute/Nemeth *Abstronic*, harmonograph; the shared beam-renderer model |
| [`notes/08-crt-phosphor.md`](notes/08-crt-phosphor.md) | *Round 2.* Phosphor designations and decay laws (Tek, RCA and IBM sources), the P7 cascade, halation geometry, the 8-bit stall fix |
| [`notes/09-vector-displays.md`](notes/09-vector-displays.md) | *Round 2.* Vectrex, Atari DVG/AVG, Cinematronics, E&S Picture System, Larry Cuba; deflection slew and dwell model |
| [`notes/10-audio-xy-oscilloscope.md`](notes/10-audio-xy-oscilloscope.md) | *Round 2.* Oscilloscope music (Fenderson, Raber), Web Audio capture design, Hydra's audio internals |
| [`notes/11-camera-techniques.md`](notes/11-camera-techniques.md) | *Round 2.* Marey/Muybridge/Edgerton chronophotography, Gilbreth and Mili light painting, rotate/pan/zoom streaks |
| [`notes/12-lzx-industries.md`](notes/12-lzx-industries.md) | *Round 3.* LZX Industries (Visual Cortex, Expedition, Gen3, Videomancer SDK): voltage-as-coordinate, the frequency doubler, sync-locked oscillators, soft keys; 12 composable Hydra proposals (`.fold`, `scanOsc`, `.key`, `.remap`, …) |

The full source lists are in the notes; this document cites them by note number.

---

## 3. The unifying model: three mapping problems

### 3.1 Raster deflection is a forward map

Scanimate, Rutt/Etra and the Wobbulator all compute a beam position for each point of each source scan line:

`(x′, y′) = F(u, line j, t)`

Brightness then accumulates wherever the beam passes **[source: notes 01 §Forward-vs-inverse, 03 §0]**. A fragment shader computes `colour(p) = src(G(p))`, which assumes F has a single-valued inverse G. The cases split like this:

| Case | Real machine | Hydra inverse warp | Exact in Hydra? |
|---|---|---|---|
| Affine moves (position, size, rotation, skew), separately per section | rigid raster moves | `scroll`, `scale`, `rotate` | **yes** (T1) |
| Shear bends `y′ = y + f(x)` or `x′ = x + g(y)` while unfolded | rubbery bends | `modulateScrollX/Y` (note the sign flip) | **yes** while unfolded (T1) |
| Up to 5 sections, each with its own transform, overlapping | sections add on screen | one masked warp per section, then `.add()` | **yes** (T1) **[derived]** |
| Folds, where several source points land on one pixel | light **adds**, glows | returns one sample | **no**: needs gather-over-lines (T2) or geometry (T4/5) |
| Compression or stretch | brighter, or dimmer with **gaps between lines** | brightness stays constant; source stretches smoothly | **no** (same) |
| Size → 0 | collapses to a hot line | samples a huge area | **no** (same) |
| Brightness follows beam speed (per unit length) | yes; the compensator only corrects globally | none | T2 approximation |

**Oscillators run on beam time, not screen position.** An oscillator in the deflection path is a function of the beam's time along the raster, `τ = t_frame + (line + s)/f_H` **[source: 01]**. Its frequency relative to the line rate f_H and field rate f_V decides the pattern:
- near a multiple of f_V: the picture bends as a function of y;
- near a multiple of f_H: the picture bends as a function of x;
- in between: diagonal stripes that **crawl**.

That is where the rolling, crawling waves come from. In Hydra, `osc()` is purely spatial, so the crawl has to be built in explicitly.

### 3.2 Slit-scan, streak and long exposure are one integral

`O(p) = ∫ V(p, τ) · W(p, τ) dτ` **[derived: 02 §Summary]**

| Family | Window W | Reads per pixel | Needs history? |
|---|---|---|---|
| Digital time displacement | `δ(τ − T(p))`: one moment per pixel | 1, or 2 with temporal interpolation | **yes**, random access |
| Optical slit-scan (Trumbull, thin slit) | slit mask × dolly; each column sees one instant | 1 (closed form) | **no**: the volume between frames is synthetic |
| Streak (truck, scan or curve) | box from head pose to tail pose, optional variac fade | K ≈ streak length in px | no (current frame) |
| Hydra feedback "long exposure" | `α(1−α)^(n−τ)` (exponential moving average) | 1 | no, but the tails are soft and stall at 8 bits |

**Trumbull's frame in closed form [derived from AC Oct 1969, note 02 §1.3]:**
- A thin slit at offset h, seen from distance D, images at column `x = f·h/D`. That is exactly the perspective view of a wall.
- So each image column is lit at a single instant of the dolly move, when the camera is at `D* = f·h/x`.
- Its exposure is proportional to D*, so the region near the vanishing point is hotter.
- The artwork is stretched 14–45× along depth.
- One frame therefore costs one texture read per pixel.

### 3.3 The vector beam is a third problem (round 2)

A vector or XY display has no raster. The beam follows an arbitrary path `r(t)` for one sweep, and the exposure is
`E(p) = ∫ I(t) · G_σ(p − r(t)) dt = ∫ (I/|r′|) · G_σ(p − r(s)) ds` **[derived 07 §3.1]**.
Brightness per unit length is therefore ∝ 1/speed. This is the forward-map problem of §3.1 again, but now the path is a curve and not a deflected raster.

| Family | Path comes from | Where it is computed | Tier |
|---|---|---|---|
| Harmonograph / oscillon (Laposky, Bute) | a formula of t | per pixel, N segments | T2 |
| Whitney point fields | a formula of (i, t), N points | per pixel; inverse-index gather when the formula can be inverted | T2 |
| Vector display (Vectrex, Atari, E&S) | a display list run through a deflection-slew simulator in JS | data texture, then a gather or a splat | T3 |
| Audio XY scope | stereo samples, ~800 per frame at 48 kHz / 60 fps | data texture, then a gather or a splat | T3 |

Two consequences:
- **Time is known for every sample**, so persistence (phosphor afterglow, long exposure) can be an `exp(−age/τ)` weight inside the loop, with no feedback and no 8-bit stall **[derived 07, 08, 10]**.
- **Cost is per segment per pixel.** Bounding-box early exits and across-distance rejects help, but N is the budget. Long paths need a T3 splat (one quad per segment, additive blend), at the price of 8-bit precision **[est 07, 09, 10]**.

---

## 4. Hydra as it actually is

All rows below come from source or from measurement.

| Fact | Evidence | Consequence |
|---|---|---|
| WebGL1 via regl 1.x; one fragment shader per output per frame; fullscreen triangle | [source 04] | No vertex stage, no 3D or array textures, no MRT, no `texelFetch` |
| Outputs are ping-pong **RGBA8** framebuffer pairs with **nearest** filtering | [source 04] | Feedback is quantised to 8 bits, and resampling is blocky |
| Feedback with 0.98 decay stalls at **24/255** | **[measured]** | Trails never reach black; this matches the prediction `n < 0.5/(1−k)` |
| `prev()` gives "Feedback loop formed between Framebuffer and active Texture" every frame | **[measured]** (91 warnings in 1.5 s) | Use `src(oN)` |
| Each `src()` call takes its **own texture slot**; 48 taps gave 49 slots against a limit of 32, so the shader failed to link and Hydra silently kept the old program | **[measured]** | Built-in K-tap streaks or blurs are capped at about 15 taps. Use a `setFunction` loop. |
| `setFunction` inputs whose default is a function are pasted into the GLSL as text, which is a syntax error | **[measured]** | A wrapper method has to pass dynamic values explicitly (as `hydra-timemap.js` does) |
| Chain methods modify the chain in place and return the same object (`a.band() === a`) | **[measured]** | Reusing one chain variable in several places corrupts it; copy it first (as `.colorize()` does) |
| `render()` quad layout: o0 top-left, o1 bottom-left, o2 top-right, o3 bottom-right | **[measured]** | — |
| `window.hydraSynth.regl` is exposed in the editor; `o0.regl` in any `makeGlobal` embed | **[measured]** / [source] | T3 extensions can create framebuffers, run draw calls and hook output ticks |
| Overriding `oN.tick` on an instance runs custom draws in a fixed order relative to Hydra's | **[measured]** (ring buffer and atlas) | Frame-history capture works without a fork |
| The browser offers `OES_texture_float(_linear)`, `OES_texture_half_float(_linear)`, `EXT_color_buffer_half_float`, `WEBGL_color_buffer_float`, `EXT_float_blend` | **[measured]** (SwiftShader) | Float feedback is a few lines of hydra-synth init (T4). A T3 raw-GL hack exists but is fragile. |
| `MAX_TEXTURE_SIZE` 16384, `MAX_TEXTURE_IMAGE_UNITS` 32 (SwiftShader) | **[measured]** | Apple GPUs also allow 16384 **[source 05]**. Expect 16 texture slots on M1 (unverified). |
| `s0.initCanvas()` returns a 2D context, so text and logos are a built-in source | [source 04] + **[measured]** | Scanimate-style artwork input needs no extension |
| Open PR #186 removes regl; the editor loads the engine **unpinned** | [source 04] | Every T3 extension is fragile. It should check for what it needs and fail loudly. |

---

## 5. Capability matrix by technique

**Status key:**

| Symbol | Meaning |
|---|---|
| ✅ | exact or near-exact |
| 🟡 | approximation |
| ❌ | not possible at this tier |
| 🧪 | built and tested in this pass |

### 5.1 Scanimate (CIC, 1969–) [note 01]

| # | Stage | What it does | Hydra route | Status |
|---|---|---|---|---|
| 0 | High-contrast artwork on a lightbox | Kodalith type and logos | `s0.initCanvas()` text, `initImage`, `thresh` | ✅ T1 🧪 |
| 1 | Artwork camera: 470–600 progressive lines | fixed raster | line count is a parameter of the beam accumulator | ✅ T2 🧪 |
| 2 | Raster generator: H/V ramps, size, mirroring | draws the picture as lines | `scale`, `scale(-1)`; grating before the warp (T1) or real lines (T2) | ✅ T1 / ✅ T2 🧪 |
| 3 | Up to 5 sections, each with its own 15 parameters | words animate independently; sections add | masked bands → separate warps → `.add()` | ✅ T1 **[derived]** |
| 4 | Analog CPU: position, size, rotation, skew, depth = size | rigid moves; collapse to a line | affine built-ins; **collapse needs a forward map** | ✅ T1 / 🟡→✅ T2 🧪 |
| 5 | Oscillators into deflection, beam-time based, crawl, gated by ramp | ribbon bends, folds, rolling waves | `modulateScrollX/Y` while unfolded; folds need `scanBeam` | 🟡 T1 / ✅ T2 🧪 (vertical bends only; x bends are per-line) |
| 6 | Animation ramp from initial to final values, wobble faded off | moves that settle | `()=>` ramp functions; timecode trigger via MIDI or keys | ✅ T1 🧪 |
| 7 | CRT: additive light, global intensity compensation, local bunching glows | light piles up | `scanBeam` sums Gaussians across lines | ❌ T1 / ✅ T2 🧪 |
| 8 | Optics: defocus, diffusion, star filters | bloom, glints | no built-in blur; feedback bloom (T1) or a blur `setFunction` (T2) | 🟡 T1 🧪 / ✅ T2 |
| 9 | Rescan camera: second generation, possible moiré, film-mode streaks | softness, streaks | `pixelate`/blur; `zoomStreak` | 🟡 T1 / ✅ T2 🧪 |
| 10 | Colorizer: 5 levels, each with its own soft-edged RGB, plus a key | neon bands that follow overlap brightness | `band()` slices stacked with `layer()` (**not** `posterize`, which is hard-edged and per channel) | ✅ T2 🧪 |
| 11 | Multipass on 2" tape, back to front, generation loss | layered glow | o0–o3 as passes; freezing a pass needs an extra framebuffer (T3) | 🟡 T1 / ✅ T3 |

### 5.2 Optical slit-scan and streak [note 02]

| Effect | Route | Status |
|---|---|---|
| Trumbull Stargate, two walls (one flopped and recoloured), dwell weighting | `stargate()` closed form, footprint-integrated (v0.1.2: about 1 tap per texel, `smear`, `taps`; `fan` spreads rays by angle) | ✅ T2 🧪 |
| Doctor Who shaped tunnel | `timeTunnel()` (v0.1.2): cylinder of radius R, log-spiral `twist`, `spin` | ✅ T2 🧪 |
| Finite slit width / smear of the artwork during the exposure | K taps along τ | ✅ T2 **[derived]** |
| Superman truck streak: box integral, hard head, variac-faded tail | `zoomStreak()` loop | ✅ T2 🧪 (❌ T1 past about 15 taps, see §4) |
| Long exposure with box weighting | needs N past frames | ❌ T1–2 / ✅ T3 (sum of atlas tiles) |
| Hydra feedback trails | exponential moving average, stalls at 8 bits | different look; fix the stall with float buffers (T4) |

### 5.3 Digital time displacement [note 02 §3]

| Time map | Built with | Status |
|---|---|---|
| Strip or photo-finish camera (Levin, Rozin) | feedback `scrollX(1/width)` plus a 1 px column | ✅ T1 🧪 |
| Row, column, oblique, radial, luminance-driven (Robot Mirror), painted, noise | `timeHistory.record(o0)` then `<any chain>.timeMap(depth)` | ✅ T3 🧪 |
| Dynamic or relaxing map (Utterback, *Liquid Time*) | map lives in its own feedback output and is fed to `.timeMap()` | ✅ T3 **[derived]** |
| Rybczynski: 1 frame per line at 480 lines | needs about H/2 frames ≈ 1.3 GB at 720p | ❌ live; compress to N ≤ 64–120 |
| Time map applied to the output's own history ("time-displaced feedback") | `record(o0)` and `.timeMap()` inside o0's own chain | ✅ T3 🧪 (new, §7) |

### 5.4 Neighbours [note 03]

| System | Family | Hydra fit |
|---|---|---|
| **Rutt/Etra:** brightness raises Y (the "Vasulka effect"); additive line crossings; brightness follows beam speed | scan | 🟡 T1 (`modulateScrollY` reads brightness at the wrong place); ✅ T2 bounded line search 🧪, vertical displacement only; T4/5 line mesh for X displacement and rotation |
| **Sandin IP:** adder, multiplier/keyer, comparator, 8-band classifier, differentiator, function generator, oscillator | value | ✅ T1 for almost everything; the causal one-direction differentiator needs a small T2 tap loop |
| **Paik/Abe colorizer:** foldover amps, 7-input matrix, subcarrier hue rotation | value | ✅ T1 foldover `solid(t).sub(src.diff(solid(t)))`; hue rotation in YIQ needs a T2 matrix (Hydra's `hue()` is HSV) |
| **Wobbulator / Magnet TV** | scan | ✅ T1 while unfolded; at high amplitude it is the same problem as Scanimate folds (T2 `scanBeam`) |
| **Beck DVS, Spectron, Fairlight CVI** | value / logic | ✅ T1 (`thresh` masks with `mult`/`add`/`diff` as logic; keyed feedback) |
| **Camera–monitor feedback (Crutchfield)**: zoom, rotation, f/stop, inversion, focus, vidicon lag, noise | loop | ✅ T1 for structure. Gaps: no blur, nearest filtering, no noise floor (inject one), 60 fps instead of 30 (use b^(1/2)), and the **8-bit stall** |

### 5.5 Vector beam (round 2) [notes 06, 07, 09, 10]

The Whitney rows (v0.2.0), the oscillograph rows (v0.3.0) and the persistence rows (v0.4.0) are built (🧪); the rest of §5.5–5.7 is design. Statuses say what the notes' designs should reach; **[derived]**/**[est]** as in the notes.

| Technique | Proposed route | Status |
|---|---|---|
| Whitney differential dynamics: point i at phase `i·step` (spiral, line, circle families; *Arabesque*) | `whitney(n, ratio, radius, td, …)` (v0.2.0): inverse-index gather, cost set by spot width, not n (n = 2000 holds 60 fps at 1080p on an M2 Max); `arabesque(…)` brute force with a row reject | ✅ T2 🧪 |
| Whitney rose / Lissajous orbits per element | `whitneyRose(n, ratio, td, rd, …)` (TD/RD pair; td = rd gives Whitney's tangent circle), `whitneyLissajous`: brute force with complex rotators; n·strobe ≈ 1000 holds 60 fps at 1080p on an M2 Max | ✅ T2 🧪 |
| Whitney's cam machine: strobed open-shutter exposure | `expo`, `strobe` arguments on all four (≤ 16 samples inside one frame); `hydraScanimate.tonic()` eases ratio into resonances | ✅ T2 🧪 |
| Lissajous / damped harmonograph with dwell glow | `lissajous(…)`, `harmonograph(…)` (v0.3.0): exact erf segment kernel; `dwell` switches pen-and-ink and light; harmonograph stops each pixel once the decaying envelope is inside it | ✅ T2 🧪 |
| Laposky oscillons: waveform morph, AM/FM, polar sweep, distortion, exposure window | `oscillon(fx, fy, phase, shape, modf, am, fm, circ, drive, expo, wheel, …)` (v0.3.0) | ✅ T2 🧪 |
| Laposky's colour: a rotating filter wheel in front of a white P4 tube (colour by screen position and time, not by signal) | `oscillon`'s `wheel`: per-sample R/B/G sector colour from a fixed off-screen hub (hub, size and sector count are [uncertain] in the sources, fixed at 12 here) | ✅ T2 🧪 |
| Vector display: display list → DVG/AVG/RC generator → slew-limited deflection → bright endpoints | `vectorList` JS simulator → data texture → `vectors(list, count, beam, gain, endGlow, tau)` gather (M ≲ 100) or `vectorBeam` regl splat | 🟡 T3 **[derived 09 §6]** |
| E&S draw-time budget (15.7·L + 3.0 µs per vector) → flicker under load | the simulator stretches refresh when over budget | ✅ T3 **[derived 09]** |
| Vectrex plastic colour overlay | `.vxOverlay(tex, ambient)`: multiply plus ambient tint | ✅ T1/T2 |
| Audio XY scope (stereo L→x, R→y) | `xyAudio` capture (two analysers behind a splitter, or an AudioWorklet) → RGBA8 16-bit-per-axis texture → `xyScope(samples, n, decay, gain, beam, zoom, zdepth)` | 🟡 T3 **[derived 10]**; T2 gather decimates to ~128–256 segments, full fidelity needs a T3 splat or tile binning |

### 5.6 Phosphor and display physics (round 2) [note 08]

| Stage | Proposed route | Status |
|---|---|---|
| Per-channel exponential persistence (P1, P39) | `.persist(prev, kr, kg, kb, floor, dither)` (v0.4.0): ±½-LSB dither makes 8-bit storage unbiased. Plain feedback stalls at exactly 0.5/(1−k): 5/255 at k = .90, 25/255 at .98; with dither both reach 0 **[measured, M2 Max/Metal]** | ✅ T2 🧪 |
| Power-law decay (P7, P31 "essentially power law") | `.hyperDecay(prev, tau, n, dither, enc)` (v0.4.0): exact one-frame update from the stored value, measured frame time; `enc` stores I^(1/enc) so the tail survives 8 bits. P7 stalls at 3/255 without dither, 0 with it **[measured]**. `.afterglow(prev, 'P39')` presets | ✅ T2 🧪 |
| P7 two-layer cascade (blue flash feeds the long yellow-green layer) | `examples/radar.js`: beam → o1, `src(o1).hyperDecay(o2, …)`, display o1 blue + o2 yellow. Note that a power-law tail forgets its starting brightness (I → τ/t), so clutter must stay below τ/T | ✅ T2 🧪 |
| Halation ring (faceplate total internal reflection), r ≈ 1.79·t at n = 1.5 | `.halo(tex, radius, amount, taps)` (v0.4.0): taps over r_c…3r_c, golden-angle spiral rotated per pixel and frame, weighted by ring area × (1+(r/2t)²)⁻². Measured on one dot: 0 inside r_c (the moat), sharp edge at r_c, cutoff at 3r_c, falloff within dot-size blur of the model | ✅ T2 🧪 |
| Exact additive overlap above 1.0 and long float tails | RGBA8 clips | ❌ T1–3 / ✅ T4 half-float (§8.1) |

### 5.7 Camera techniques (round 2) [note 11]

| Technique | Proposed route | Status |
|---|---|---|
| Fixed-plate chronophotography and stroboscopic multiple exposure (Marey, Edgerton) | `<chain>.chrono(K, every, decay, dx, dy, mode)` on the `timeHistory` atlas: K ≤ 32 taps in one sampler loop; `dx/dy` is Marey's image shift between exposures; modes plate, mean, lighten | ✅ T3 **[derived 11 §1.5]** |
| Same, with feedback only | gate the input to every D-th frame | 🟡 T1 (fixed plate only) |
| Light painting / long exposure (Gilbreth cyclegraphs, Mili and Picasso) | `lightPaint(prev, cam, th, soft, gain, decay, pulse, mode)`: max-hold is exact in 8 bits; additive is unbiased with dithered rounding; `pulse` gives Gilbreth's interrupter time-marks | ✅ T2 (max) / 🟡 T2 (additive) / ✅ T4 (exact additive) |
| Rotate, pan and zoom-and-rotate streaks during an open shutter | `pathStreak(tex, K, zoom, rotate, panX, panY, fade, cx, cy)`, generalising `zoomStreak`; zoom + rotate is a log-spiral about a fixed point; adaptive K at the edges | ✅ T2 **[derived 11 §3]** |
| Rolling shutter, photo-finish | already covered: `.timeMap()` with a gradient, and `slit` | ✅ T1/T3 🧪 |

---

## 6. Tested snippets

Every file is in [`research/snippets/`](snippets/). Each one was loaded into the live editor, its shaders compiled without errors, and it was screenshotted **[measured]** in SwiftShader at 640×360.

| File | Tier | What it shows |
|---|---|---|
| [`scanimate-beam.js`](snippets/scanimate-beam.js) | T2 | `scanBeam()` forward-raster accumulator, a 5-level `band()` colorizer, ramp-gated wobble, feedback bloom |
| [`stargate.js`](snippets/stargate.js) | T2 | Trumbull closed form, two walls, dwell weighting |
| [`streak-zoom.js`](snippets/streak-zoom.js) | T2 | K-tap box streak with variac fade |
| [`strip-photo.js`](snippets/strip-photo.js) | T1 | Photo-finish strip camera with no history |
| [`hydra-timemap.js`](snippets/hydra-timemap.js) | T3 | 64-frame history atlas (`timeHistory.record`) plus `.timeMap(depth)` on any chain |
| [`timemap-demo.js`](snippets/timemap-demo.js) | T3 | Row, noise and radial time maps side by side |

To use a T3 file in the public editor, host `hydra-timemap.js` somewhere that serves CORS headers (GitHub Pages, a jsDelivr gist), then `await loadScript(url)`.

**Scanimate beam accumulator.** Three states:
- *Bend:* separate scan lines stay visible; colorizer bands follow brightness.
- *Fold:* steep sections pack their lines and glow into the top band; stretched sections open gaps.
- *Hot sliver:* size → 0.18, everything collapses and overlaps.

![bend](img/scanimate-beam-b-bend.png)
![fold](img/scanimate-beam-c-fold.png)
![sliver](img/scanimate-beam-a-sliver.png)

**Rutt/Etra bounded line search** (note 03 snippet, rendered with text input):

![rutt-etra](img/rutt-etra-gather.png)

**Trumbull Stargate, closed form:**

![stargate](img/stargate.png)

**Truck streak with box integral and variac fade:**

![streak](img/streak-zoom.png)

**Strip-photo accumulator** (the left side was still filling when captured):

![strip](img/strip-photo.png)

**Time maps.** Quad view: top-left o0 (source), bottom-left o1 (row delay), top-right o2 (noise), bottom-right o3 (radial).

![quad](img/timemap-quad.png)

**Time-displaced feedback.** A noise time map applied inside o0's own loop:

![tdfb](img/timemap-feedback.png)

**Costs [derived; est]:**
- `scanBeam`: about `(2·amp/size + 1)·lines` reads per pixel. The fold example is about 47; a gentle bend is about 10.
- `stargate`: 1 read per pixel.
- `zoomStreak`: K reads per pixel (96 in the demo).
- `.timeMap`: 2 reads per pixel. The atlas copy is one extra pass per frame.

On an M1 at 720p and 60 fps, every one of these should be well within budget (§9.3), but none has been measured there.

**Known simplifications in the tested code:**
- `scanBeam` supports vertical bends that depend on x (amp, kx) and horizontal offsets per line (bx, ky). Fully general 2D deflection, with x bending as a function of x along a line, needs a multi-root search or geometry.
- Oscillator crawl is approximated with fixed time-rate phases, not true beam-time harmonics.
- `.timeMap` reads at `gl_FragCoord`, so coordinate transforms *upstream* of it change only the map, not where the history is sampled. That is useful, but it differs from normal Hydra semantics.

---

## 7. Gap analysis

### (i) The originals could do it; Hydra can't (yet)

| Gap | Why | Cheapest fix |
|---|---|---|
| Folding, overlapping, energy-conserving raster deflection | gather-only fragment chain | **T2 `scanBeam`** 🧪 (vertical bends); T4/T5 line geometry for full 2D |
| Trails that fade to black; additive overlaps that don't clip at 1.0 | RGBA8 framebuffers | **T4**: enable half-float in regl and give outputs a `type` option. RGBA16F is filterable and blendable on all Apple GPUs. |
| Soft, diffuse feedback (vidicon focus) | nearest filtering, no blur | T3 `hydra-outputs`-style `setLinear()`; T2 blur |
| Box long exposure; time displacement deeper than 3 frames | no frame history | **T3 history atlas** 🧪; T4 first-class `o.history(n)`; T5 3D texture |
| Many-tap filters built from built-ins | one texture slot per `src()` | T2 loop (current); T4: share slots for identical textures in codegen |
| Rutt/Etra with X displacement or rotation before displacement | 2D candidate search | T4/T5 line mesh (as DiMattina does) |
| Freezing a pass and stacking more than 4 layers | 4 outputs | T3 extra framebuffers / outputs |
| *Round 2:* stereo time-domain audio (XY scope, oscillographic deflection) | `a.fft` is Meyda loudness only; `AnalyserNode` down-mixes to mono | **T3** splitter + two analysers or an AudioWorklet → data texture [note 10] |
| *Round 2:* arbitrary geometry (vector lists, polylines) | no vertex stage, no way to pass arrays | **T3** data texture + T2 gather (M ≲ 100) or regl additive splat [note 09] |

### (ii) Possible, but nobody has built it (survey of notes 04 and 05)

| Gap | Evidence it's open | Status after this pass |
|---|---|---|
| **A software Scanimate emulation** (deflection patch, sections, ramps, colorizer, multipass) | none found in TD, Jitter, ISF, oF, LZX or the Hydra community; only Rutt/Etra emulations exist (Klee's web model and ScaniModoki are partial and unverified) | core built 🧪; patch, sections and multipass not yet |
| **Fragment-only forward deflection with dwell brightness** | every Rutt/Etra emulation uses a vertex stage; 2D tools use inverse warps; one TD effect (kevinraymond "Scan Processor") appears similar | built 🧪 |
| **Time map as a live-coded chain** | TD Time Machine and ofxSlitScan take static or video maps; Hydra has no history | built 🧪 |
| **Streak and optical slit-scan as explicit exposure integration** | everywhere else approximated with feedback trails | built 🧪 (`stargate`, `zoomStreak`) |
| **A soft-band colorizer as a Hydra primitive** | `posterize` is hard-edged and per channel | built 🧪 (`band`) |
| **Text and logo "lightbox" workflow** | `initCanvas` exists (1.4), but not as a Scanimate-style artwork pipeline | partly (demos) |
| *Round 2:* **dwell-weighted beam renderer** (exact erf segment integral) as a live-coding primitive | the same integral exists in two standalone XY-scope renderers (m1el's woscope, Raber's MIT-licensed *Oscilloscope*) but not as a composable chain source [note 07] | designed, not built |
| *Round 2:* **Whitney's published programs as live instruments** | *Digital Harmony* prints them in Pascal; no Hydra or shader-chain port found [note 06] | designed, not built |
| *Round 2:* **chronophotography over a live frame history** | needs random access to past frames; `timeHistory` provides it [note 11] | designed, not built |

### (iii) New directions (neither the originals nor Hydra)

Ranked by my estimate of novelty × feasibility.

1. **Time-displaced feedback** 🧪. A per-pixel time map applied to the output's *own* history inside the loop. Memory Palace has a fixed N-frame delay in its loop; nothing found does this per pixel. It already produces ribbon structures unlike ordinary feedback (§6).
2. **Beam-time oscillators as a first-class source.** An `osc` that takes line rate, field rate and phase lock, and produces the real crawl and roll in place of a static spatial stripe. It is a value-domain function of `(x, line, frame)`, cheap at T2, and it gives authentic **crawling bends** that nobody emulates.
3. **Scanimate × time map.** Deflection parameters driven per line by *past frames*: line j uses the animation state from `j·k` frames ago. It is a forward-raster version of Rybczynski's row delay. A ribbon or logo would "smear through its own animation". Combine `scanBeam` with the time history.
4. **Audio-driven deflection with beam-time sampling.** Paik's Wobbulator and Rutt/Etra's audio interface fed audio into the yokes. Sampling the audio buffer at each line's beam time (one sample per line, not one FFT bin per frame) gives true oscillographic raster wobble. This needs `a.fft` replaced by raw time-domain samples as a texture (T3).
5. **Exposure integrals over live video.** Trumbull's closed form with **`s0` (camera) as the sliding artwork**, plus finite-slit taps. Live slit-scan corridors made of the performer.
6. **Brightness-classifier time maps.** Sandin's amplitude classifier (8 brightness bands) as a *time map*: each brightness band is shown at a different delay. It uses two shipped pieces (`band`, `.timeMap`) together.
7. **Section routing as a patch.** Scanimate's 5 sections × 15 parameters, expressed as a Hydra array or function patch with initial and final states and a single trigger. A "Scanimate instrument" layer on top of `scanBeam`, MIDI-triggered, recreating its **performative** workflow, which no emulation has.
8. **Deep history on WebGPU.** A 3D texture with hardware interpolation along t, plus compute-shader beam rasterisation (forward splatting with atomics, or sorted line strips), would make 2D folds, X-displacement Rutt/Etra and 240+-frame time maps practical at 720p (§9).
9. *Round 2:* **Computed persistence.** When every sample's emission time is known (procedural paths, vector timestamps, audio samples, even raster beam time), afterglow is a weight inside the loop and not a feedback loop. It is exact, has no 8-bit stall, and lets phosphor type become a live parameter. Notes 07, 08 and 10 reach this independently; nothing found does it in a live-coding chain.
10. *Round 2:* **Beam × time history.** A Whitney or oscillon path whose points sample `.timeMap()` or `.chrono()` history colours, so the vector figure is "inked" with the camera's past.
11. *Round 2:* **Oscillographic raster.** Feed `xyAudio` samples into `scanBeam`'s per-line deflection at beam time (iii-4, now with a concrete T3 capture design from note 10).

---

## 8. Engine-level designs (tiers 4/5, architecture only)

### 8.1 Float feedback (T4)
1. In `_initRegl`, re-enable `optionalExtensions: ['oes_texture_half_float', 'oes_texture_half_float_linear', 'ext_color_buffer_half_float', 'oes_texture_float', 'oes_texture_float_linear', 'webgl_color_buffer_float']` (`hydra-synth.js:253-266`, currently commented out).
2. Add `type: 'half float'` and `min/mag: 'linear'` options to `Output` framebuffer creation (`output.js:17-26`).
3. Expose this as `o0.setFormat('half')`.

The cost is twice the memory per output. Benefits: no 8-bit stall, glow headroom, smooth zoom feedback.

### 8.2 First-class frame history (T4)
Make the T3 atlas a built-in: `o0.history(frames, {scale})` returns a texture, and a built-in `timeMap` does the same job. For WebGL2 (also needed for DiMattina-style geometry), use a `TEXTURE_2D_ARRAY` with up to 2048 layers, written through `framebufferTextureLayer`. Notes:
- Choose the slot dynamically: an array texture allows a dynamic layer index in GLSL ES 3.00.
- Interpolate in the shader with two taps.
- Clamp at tile or layer edges.

### 8.3 Geometry pass (T4, or T3 the way `hydra-vertex` does it)
A `lines(n, m)` source that draws n line strips × m vertices:
- vertex texture fetch from a "deflection" output;
- additive blending (`ONE, ONE`) into a half-float target;
- thick beams as triangle strips (WebGL lines are 1 px);
- dwell brightness `Z/|segment length|`.

It would serve Rutt/Etra fully and Scanimate with full 2D folds. DiMattina already does this on top of Hydra, using WebGL2 plus float through a regl hack, and is the reference to study.

### 8.4 WebGPU path (T5)
- **History:** an `rgba16float` 3D texture, written with `copyTextureToTexture` into a `depthSlice` once per frame, read with hardware trilinear filtering (free temporal interpolation). Size cap 2048³; 120 × 1280×720 fits.
- **Beam:** a compute shader splats each line's samples into a storage texture, or Gaussian splats tile-binned. Native forward mapping, with no candidate search.
- **Cost model:** TBDR means every pass costs a full store; fuse passes and use `loadOp: 'clear'`.
- **Ports:** `zissl` and `hydra-tsl` exist but are immature. An extension that mixes WebGL and WebGPU is fragile, as `hydra-vertex` warns.

---

## 9. Mac and Metal considerations [note 05; all budgets **[est]**]

### 9.1 WebGL on Metal
- Safari and Chrome both use ANGLE → Metal. Hydra's draws are fullscreen, non-indexed and fragment-heavy, so they probably avoid the reported ANGLE-Metal slow path for indexed draws.
- Limits: 2D textures up to 16384 (M1 to M4), 3D textures 2048 per side, 2048 array layers.
- RGBA16F is filterable, renderable and blendable on **every** Apple GPU family. RGBA32F filtering is guaranteed only on M3 and later, and is a runtime check on M1/M2. **Use half-float.**
- Safari quirks: older builds capped the drawing buffer at 4096 px per side, pages under memory pressure get killed without a context-loss event, and Safari's support for `OES_texture_float_linear` is lower (62% of reports, mixed with iOS). Design for context loss.

### 9.2 WebGPU availability
Chrome 113+ (Dawn → Metal), **Safari 26 on macOS Tahoe 26+ only**, and Firefox 145/147. Default `maxTextureArrayLayers` is 256; Chrome lets you request up to 2048. `float32-filterable` support in Safari is unclear.

### 9.3 M1 (8 GB) budget [est]

| Item | RGBA8 | RGBA16F |
|---|---|---|
| History, 64 frames × 640×360 (as tested) | 59 MB | 118 MB |
| History, 120 frames × 1280×720 | 442 MB | 885 MB |
| History, 120 × 720p luma-only (R8) | 111 MB | — |
| 4 outputs × 2 ping-pong framebuffers at 720p | 29 MB | 59 MB |

- **Bandwidth.** A coherent time map uses about 1 GB/s (≈1.5% of 68 GB/s); a white-noise time map is the worst case at 7–28 GB/s. `scanBeam` at about 47 reads per pixel is about 2.6 G reads/s at 720p60 and mostly cache-coherent, so it should be fine; this needs measuring.
- **Memory.** The GPU working set is roughly 5–6 GB at best (community figure, unverified). Recommended: **RGBA8 or luma-only history, RGBA16F feedback only**, history at most about 120 frames at 720p.
- **Atlas.** The T3 atlas at 64 × 720p would be 10240×5760, within 16384, about 236 MB.

### 9.4 Native Metal (one paragraph)
A native port would add tile-memory fusion of feedback chains, mesh shaders for scan geometry, sparse textures for very deep histories, and zero-copy camera input. Ordinary fragment work runs at about the same speed as WebGPU, because Dawn and WebKit already compile to Metal. **It isn't justified unless** a performance needs more than WebGPU allows; it would give up Hydra's live-coding and sharing ecosystem.

### 9.5 Benchmark checklist for a real Mac (not yet run)

Run each in Chrome and Safari on the base M1. Record fps (via `requestAnimationFrame` deltas) and GPU memory (Activity Monitor → GPU).

1. `scanimate-beam.js` at 720p: lines = 140 / 300 / 500, and amp = 0.05 / 0.22. Find where it drops below 60 fps.
2. `hydra-timemap.js`: `record(o0, {frames: 64 | 120})` at 720p, scale 1 and 0.5. Use time maps gradient, noise and **white noise** (`noise(500)`) for the worst case.
3. `streak-zoom.js`: K = 32 / 96 / 128.
4. `stargate.js` + finite-slit variant: baseline cost of 1 read per pixel.
5. Feedback stall: repeat the k = 0.98 test and confirm 24/255 on Metal (rounding may differ).
6. Safari: confirm `OES_texture_half_float_linear` and `EXT_color_buffer_half_float` in a WebGL1 context, and check atlas behaviour at 10240×5760.
7. `gl.getParameter(MAX_TEXTURE_IMAGE_UNITS)` on M1. This sets the built-in tap limit from §4.

---

## 10. Recommended next steps

1. ~~**Package T2/T3 as one extension.**~~ Done: [`hydra-scanimate.js`](../hydra-scanimate.js) (v0.4.0) with `scanBeam`, `ruttEtra`, `band`, `.colorize()`, `stargate`, `timeTunnel`, `zoomStreak`, `whitney`, `arabesque`, `whitneyRose`, `whitneyLissajous`, `lissajous`, `harmonograph`, `oscillon`, `.phosphor()`, `.persist()`, `.hyperDecay()`, `.afterglow()`, `.halo()`, `slit`, `timeHistory` + `.timeMap()`. It checks for what it needs and fails loudly. Examples, one per instrument, are in [`examples/`](../examples/), served from jsDelivr by tag.
2. **Build the "Scanimate instrument" layer** (gap iii-7): 5 sections, initial and final states, one ramp trigger, beam-time oscillators (iii-2). That turns the primitives into the performative workflow.
3. **Run §9.5 on a Mac** before investing in tier 4.
4. **Tier 4 prototype in a fork:** half-float outputs (§8.1) first, since it fixes the stall for everything; then `o.history()` on WebGL2. Talk to the hydra-synth maintainers about #186/#191 (removing regl, pluggable renderer), since history and float support should land after those settle.
5. **Study DiMattina** (Ramsey Nasser) before building the geometry pass. It is direct prior art for §8.3.

**Round 2 build order** (cheapest and most distinctive first; all T2 unless noted):
1. ~~**`whitney()`** with inverse-index gather (note 06 §5.1)~~ Done in v0.2.0, with `arabesque`, `whitneyRose`, `whitneyLissajous` and `tonic`. 
2. ~~**Shared beam kernel**, `lissajous` / `harmonograph` / `oscillon`, `.phosphor()`~~ Done in v0.3.0 (persistence is still per-frame; computed afterglow is next).
3. ~~**`.persist()` with dithered rounding**~~ Done in v0.4.0 with `.hyperDecay` and `.afterglow`; the rounding assumption is verified (stalls land exactly on 0.5/(1−k)). `.halo()` (note 08 §6.4) is in v0.4.0 too.
4. **`pathStreak`** (note 11 §3.5), a small generalisation of `zoomStreak`.
5. **T3:** `.chrono()` on the history atlas; then the data-texture transport shared by `vectorList` → `vectors()` and `xyAudio` → `xyScope()`.
6. **Measure on an M1 first** (§9.5): segment budgets for the beam kernel are the main unknown.

## 11. Open questions (unresolved in sources)
- Scanimate line count: 470–600 lines per progressive field. "945" is probably two fields counted together **[derived]**.
- Whether Scanimate trails came from rescan-camera lag or phosphor persistence; no source says.
- Stargate exposure per frame: 60 s (Youngblood) or about 5 min (secondary sources). No primary figure for slit width.
- Abel streak setups: no primary technical account found.
- M1/M2 support for RGBA32F filtering on macOS; Safari support for `float32-filterable`.
- Whether the frame ring inside `hydra-vertex` is active in the editor.
- *Round 2* (full lists in each note):
  - **Vertigo (partly resolved):** Whitney says his 1957 machine was a pen-on-cel drawing machine used for some Vertigo title sequences, not slit-scan [note 06], which answers the [uncertain] in note 02 §1.1.
  - JEDEC/EIA TEP116 itself not read; power-law (τ, n) values for P7 and P31 are fits to one or two numbers; P39's decay law and Asteroids' phosphor are unverified [note 08, 09].
  - Deflection lag, damping and ringing values for vector generators; whether the beam stays on while settling (decides endpoint brightness) [note 09].
  - ~~Whether GPU stores round 8-bit values to nearest~~: yes on M2 Max / Chrome / Metal (stalls at exactly 0.5/(1−k)), so the dither fix works; other GPUs unmeasured. Whether Chrome on a base M1 runs `mediump` as fp16 is still open (an M2 Max runs it as fp32) [notes 08, 10].
  - Whether the editor's CSP allows loading an AudioWorklet from a Blob URL; stereo `getUserMedia` behaviour per browser (Safari is mono) [note 10].
  - Bute's *Abstronic*: date (1952 vs 1954) and colour method (hand-coloured vs optical printing) [note 07].
