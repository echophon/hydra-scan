# Whitney functions: composability review (hydra-scanimate v0.5.0)

Scope: every function in `hydra-scanimate.js` derived from John or James Whitney's differential dynamics (note 06), checked against the project's composability rule. The rule: each function is a native Hydra chain element (`src` / `coord` / `color` / `combine` / `combineCoord`) that chains with osc, noise, shape, `modulate*`, mult, add, layer and out.

Which functions count as Whitney: the package header section "Whitney differential dynamics" and main doc §5.5 (rows built in v0.2.0) list four `src` functions and one JS helper:

- `whitney`
- `arabesque`
- `whitneyRose`
- `whitneyLissajous`
- `hydraScanimate.tonic`

There is no README in the repo; the header comment of `hydra-scanimate.js` and the main doc serve as the docs. `lissajous`, `harmonograph` and `oscillon` are Laposky/Bute oscillography (note 07), not Whitney. They appear below only as the package's other convention for beam output.

Evidence marks:
- **[verified]**: I ran it in the dev harness (`dev/serve.mjs` on :8787, already up; hydra-synth 1.4.0 from unpkg; Chromium/Metal via Playwright). The scripts are `$TMPDIR/hs-check/wcomp.mjs`, `wchain.mjs`, `wproto.mjs` and `waspect.mjs`. They inject code into an already-loaded example page, so nothing was written to the repo.
- **[code]**: from reading `hydra-scanimate.js` (lines 504–691) or the hydra-synth 1.4.0 source.

---

## 1. Summary

The four instruments are clean `src` functions. They are texture-free (no sampler slots, so they stack without limit), accept `()=>` arguments, and respond to every upstream coordinate transform. They fall short of the rule in five places, in order of impact:

1. **No per-pixel control.** Every argument is a uniform. Passing a chain as a float argument (`whitney(360, osc())`) *fails to compile, silently, in Hydra 1.4.0*, and so does `osc(solid(10))`. Fix: a `whitneyBy(cv, …, depth)` src with a `vec4` input. I prototyped it and it works at the same frame rate [verified].
2. **Opaque output (alpha = 1).** `bg.layer(whitney())` wipes out the background completely [verified]. Fix: a light-alpha output, or a package-wide `.lightAlpha()` colour helper. Prototyped [verified].
3. **A film curve baked into the source.** The output is `1 − e^(−gain·acc)`, so canons and other overlays add after tone-mapping, and the output can't feed `.phosphor()`/`.persist()` as linear light the way the oscillograph family does. `gain = 0` gives black [verified], so linear mode is free to claim.
4. **White-only output.** The index and phase of each point are gone by the time the chain sees the pixel, so colour by voice or residue class, and "beam × time history" (main doc idea 10), can't be done downstream. Fix: a data mode that writes light, index and phase into r, g, b.
5. **Ergonomics and geometry.** There are 11–15 positional arguments with cx, cy last, and `radius` sits in a different slot per function. Built-in `rotate` is not aspect-correct, which squashes the figures on wide canvases [verified]. `scroll` wraps the figure [verified]. Limits clamp silently: n ≤ 1024 for three of the four, strobe ≤ 16.

---

## 2. Per-function tables

Common facts (all four) [code, verified where marked]:

- **Type:** `src`. It reads `_st`, so upstream coord functions apply. `rotate`, `kaleid` and `modulate(noise())` all change the figure [verified: mean abs pixel diff vs the plain figure of 25.4, 31.3 and 21.3 /255].
- **Chain-in:** none. The functions are procedural, with no `sampler2D` or `vec4` input. You cannot feed an image or a control chain in.
- **Chain-out:** `vec4(vec3(1 − exp(−gain·acc)), 1.0)`. This is grey, tone-mapped light in [0, 1) with **alpha 1**. It is straight (not premultiplied) and needs no clamp.
- **Arguments:** all `float`.
  - `()=>` functions and arrays become uniforms. A call with every argument as `()=>` compiles and renders for all four [verified].
  - Chains passed as floats fail to compile [verified, §3.1].
- **Shared tail:** `spot, glow, gain, expo, strobe, cx, cy`. The strobe loop is ≤ 16 samples over `expo` of ratio.
- **Downstream composition** [verified unless marked]:
  - works: `.color()`, `.add()`, `.blend()` (red bg 255 → 137 at 0.5), `.colorize()`, `.persist(o0, .9)` feedback, `src(o1).halo(o1)`, and `src(o1)` from another output with `.modulate()`;
  - `.mask()` works [code];
  - `.layer()` does **not** work (§3.2).
- **JS wrapper hiding the function:** none. All four are registered with `setFunction` directly. `tonic` is a JS helper but returns a plain `()=>`, which is the Hydra-native way to pass a dynamic value.

### 2.1 `whitney(n, ratio, radius, td, spot, glow, gain, expo, strobe, cx, cy)`

| Aspect | Finding |
|---|---|
| Type / model | `src`. *Digital Harmony* COLUMNBC: point i at angle 2π·fract(td·s·i), radius radius·i/n |
| Inputs | 11 floats; n is clamped to 1…100000 [code] |
| Chain-in | none |
| Chain-out | grey tone-mapped light, a = 1 |
| `()=>` args | yes [verified] |
| Per-pixel args | no; `whitney(360, solid(.1,0,0,0))` and `whitney(360, .1, solid(.3,0,0,0))` fail to link [verified] |
| Coord transforms | yes. The ring gather uses `length(p)` of the transformed `_st`, so warps stay exact [code + verified] |
| Cost | set by spot width, not n (inverse-index gather) [code]; the gather would also work with a per-pixel ratio (§3.1) |
| Issues | 1, 2, 3, 4, 5 (§3); precision of `fract(ts·i)` at very large n (§3.8) |

### 2.2 `arabesque(n, ratio, radius, span, mx, my, spot, glow, gain, expo, strobe, cx, cy)`

| Aspect | Finding |
|---|---|
| Type / model | `src`. *Arabesque* root action: points on a circle pushed right by i·ratio, wrapping in a field span·radius wide |
| Inputs | 13 floats; **n clamped to 1024** without warning [code] |
| Chain-in / out | none / grey light, a = 1 |
| `()=>` args | yes [verified]; the example drives `mx` with `() => Math.cos(time*.3)` |
| Per-pixel args | no (same failure) [verified for `mx`] |
| Coord transforms | yes (row reject on `p.y`) |
| Cost | ∝ n·strobe (brute force) [code; header: n·strobe ≈ 1000 holds 60 fps at 1080p on an M2 Max] |
| Issues | 1–5; `radius` is the 3rd argument (matches whitney); the polarity switch would be the natural per-pixel control (a "polarity map") |

### 2.3 `whitneyRose(n, ratio, td, rd, radius, spot, glow, gain, expo, strobe, cx, cy)`

| Aspect | Finding |
|---|---|
| Type / model | `src`. TD/RD pair: angle 2π·td·s·i, radius radius·sin(2π·rd·s·i) |
| Inputs | 12 floats; n ≤ 1024 [code] |
| Chain-in / out | none / grey light, a = 1 |
| `()=>` args | yes [verified] |
| Per-pixel args | no [verified for ratio] |
| Issues | 1–5; **`radius` is the 5th argument here but the 3rd in `whitney`/`arabesque`** (and 7th in `whitneyLissajous`), so swapping instruments in a patch silently changes meaning |

### 2.4 `whitneyLissajous(n, ratio, a, b, c, phase, radius, persp, spot, glow, gain, expo, strobe, cx, cy)`

| Aspect | Finding |
|---|---|
| Type / model | `src`. *Matrix*: points along a 3-D Lissajous, perspective `persp`, `phase` tumbles it |
| Inputs | 15 floats; n ≤ 1024 [code] |
| Chain-in / out | none / grey light, a = 1. The near side is brighter (`acc += g·…`), so the output can reach the tone curve sooner |
| `()=>` args | yes [verified] |
| Per-pixel args | no [verified for `phase`] |
| Issues | 1–5; to set `spot` you must restate 8 arguments |

### 2.5 `hydraScanimate.tonic(rate, Q, pull, offset)` → `() => ratio`

| Aspect | Finding |
|---|---|
| Type | JS helper returning a `()=>` (Hydra's normal dynamic-argument form) |
| Composition | works anywhere a float argument goes: in `whitney(360, tonic(1/120))`, and also `rotate(() => 2*Math.PI*tonic(…)())` for symmetry-locked feedback sweeps (note 12 §5). It reads `window.time`, so it follows Hydra's clock |
| Issues | per-frame only, by nature. A per-pixel offset *on top of* tonic needs `whitneyBy` (§3.1). It is not chain-visible, but it shouldn't be: it is a value source, not an image operator. No change needed |

---

## 3. Problems ranked by impact, with fixes

### 3.1 No per-pixel control: arguments are uniforms only (high)

- **Finding.** Hydra 1.4.0's `formatArguments` tries to convert a chain passed to a `float` input with `.sum([1,1,1,1])`. The generated GLSL doesn't link: `sum`'s body refers to `s` while its parameter is named `scale`, and it returns a float from a `vec4` colour slot [code: hydra-synth 1.4.0 `glsl-functions`/`format-arguments`].
  - The result is "useProgram: program not valid", and the output keeps its **previous frame**.
  - It fails for built-ins (`osc(solid(10,0,0,0))`, `shape(gradient().r())`) and for all four Whitney functions [verified, fresh page per case].
  - The dev harness's `#err` stays empty, because Hydra never logs "shader could not compile" for this failure [verified]. That is a harness blind spot worth knowing about.
- **Why it matters.** Per-pixel ratio is the Whitney analogue of `.timeMap`. Each region of the screen shows the figure at a different moment of its cycle, so canons and phase gradients become spatial and cost nothing extra. Today the only form is the per-copy canon in `examples/whitney.js` o1 and `arabesque.js` o2. That runs the full shader K times, and its voices are uniform over the screen.
- **Fix: a `src` with a `vec4` control input.** hydra-euro measured that a `src` can take a `vec4` chain input, and its rule is "per-pixel control needs a twin". Signature:
  `whitneyBy(cv, n, ratio, depth, radius, td, spot, glow, gain, cx, cy)` (src), with `s = fract(ratio + depth·cv.r)`.
  Likewise `arabesqueBy(cv, …, depth)` (cv modulates ratio; optionally a second form where cv.g drives mx as a polarity map), `whitneyRoseBy` and `whitneyLissajousBy` (cv drives ratio; or `phase` for the Lissajous).
  - The `cv` chain is evaluated at the same `_st`, so upstream warps apply to both [code: `generateInputs` uses the same uv].
  - Each pixel runs its own gather, so `whitney`'s inverse-index cost is unchanged.
- **Prototype [verified].** `zzWhitneyBy` was defined in the page with whitney's GLSL and `s = fract(ratio + depth*cv.r)`.
  - `cv = solid(0,0,0,0)` is pixel-identical to `whitney(360, 0.1)` (diff 0.00).
  - `cv = gradient().r()` with depth 0.02 differs by 25.6/255 mean and shows curled, flow-like arms (the image is in `$TMPDIR/hs-check/wproto-byGrad.png`).
  - `.rotate()` after it still applies.
  - It runs at 61 fps, the same as `whitney`.
- **Example of the improved composition:**

```js
const { tonic } = hydraScanimate
// a slow noise field bends the resonance: each region sits slightly before/after the p/q lock
whitneyBy(noise(1.5, 0.05), 2000, tonic(1/120, 6, .95), 0.004, 0.48, 1, 0.002)
  .color(.6, .9, 1).out(o0)
// a spatial canon: three bands of the screen run 0, lag, 2·lag behind
whitneyBy(osc(3, 0).thresh(.5).add(osc(3, 0, .33).thresh(.5)), 360, tonic(1/120), 0.0006)
  .colorama(.1).out(o1)
```

- **Naming note.** In hydra-euro, `…By` names a `combine` twin of a `color` op. Here the base function is a `src`, so the twin is a `src` with a leading `vec4` input. Its `cv` can't be omitted (a `vec4` input requires a chain), so it can't simply replace the base function. Keep both.

### 3.2 Opaque output: `.layer()` hides what is below (high)

- **Finding [verified].**
  - `solid(1,0,0).layer(whitney(360,.1))` leaves the red background at mean r = 18.9, the same as the bare figure. Hydra's `layer` is `mix(c0, c1, c1.a)` [code], and the Whitney alpha is always 1.
  - `.add()` keeps the red (r = 255). `.blend()` gives a 50/50 mix.
  - `.layer(whitney().luma(.05,.05))` keeps the background (r 218) but edges the soft glow.
- **Why it matters.** "Put the light figure over the scene" is the natural `layer` idiom (`band()` and `.chrono()` in this package are built for it). Users reach for `layer` and get a black screen with dots.
- **Fix A (non-breaking, package-wide, recommended).** A colour helper:

```js
setFunction({ name: 'lightAlpha', type: 'color', inputs: [],
  glsl: 'return vec4(_c0.rgb, max(_c0.r, max(_c0.g, _c0.b)));' })
// osc(8).layer(whitney(360, r).color(1,.6,.2).lightAlpha())
```

  Prototype [verified]: red stays at 245.9 with the figure on top. A tinted figure over blue keeps the blue at 238. With straight alpha this composites as `bg·(1−L) + c·L`, close to additive for the bright cores. It also suits `scanBeam`, `ruttEtra`, `lissajous`, `harmonograph` and `oscillon`.
- **Fix B (breaking).** Return `vec4(L, L, L, L)` from the Whitney sources. Then `.layer()` works out of the box, but `.color(r,g,b)` would leave alpha at L, and anything that reads output alpha changes. Prefer A.

### 3.3 Baked film curve: no linear-light output (medium–high)

- **Finding [code + verified].**
  - `WHITNEY_TAIL` returns `1 − exp(−gain·acc)`, so every voice is tone-mapped on its own. The canon (`a.add(b).add(c)`) adds three curves: overlaps reach 1 after two voices, and then `add` clips.
  - The oscillograph family (`lissajous`, …) does the opposite: it outputs linear light, with `.phosphor()` as the display curve (header lines 79–96). The two vector-beam families in one package follow different conventions.
  - `gain = 0` returns black [verified], so 0 is an unused value.
- **Fix (non-breaking).** Treat `gain ≤ 0` as **linear**: return `acc` (scaled by `−gain`, or by 1 when gain is 0). Then sum voices *before* the film curve, and drive the package's persistence physics with true light:

```js
const r = hydraScanimate.tonic(1/120, 6, .95)
whitney(360, r, .45, 1, .003, .5, 0).color(1, .3, .2)                    // linear light
  .add(whitney(360, () => r() - .0006, .45, 1, .003, .5, 0).color(.2, 1, .4))
  .phosphor(1.5, 1, 1, 1)                                               // one film curve for all voices
  .persist(o0, .85).out(o0)                                             // trails from linear light
```

### 3.4 White-only output: index and phase are lost (medium)

- **Finding [code].** The only output is the summed light. Whitney coloured per printer pass or per voice (note 06 §1.2; colour per residue class is an open question there). A downstream chain cannot tell point i from point j, so there is no `hue` by index, no `band()` per voice, and no way to implement main doc idea 10 ("a Whitney path whose points sample `.timeMap()`/`.chrono()` history").
- **Fix.** Add a final `data` argument, or a twin `whitneyData(…)`:
  - `data = 1` returns `r = L`, `g = Σ w_k·(i_k/N) / Σ w_k`, `b = Σ w_k·fract(s·i_k) / Σ w_k`, with `w_k` the spot weight of point k.
  - The light-weighted mean index and phase cost two more accumulators in the existing loops.
  - Downstream, all of these become possible:

```js
// colour by element index (hue wheel over i/N), brightness from light
whitneyData(360, r).g().colorama(0).mult(whitneyData(360, r).r()).out(o0)
// beam × time history: each point shows the camera as it was i/N·30 frames ago
timeHistory.record(o1); s0.initCam(); src(s0).out(o1)
whitneyData(360, r).g().timeMap(30).mult(whitneyData(360, r).r()).out(o0)
```

  (`.g()` copies the green channel into all four, so `.timeMap` reads it as its red time map.)
- **Alternative (smaller).** A 3-voice canon in one pass: `whitneyCanon(n, ratio, lag, …)` returns voices 0, 1, 2 in r, g, b. You then recolour with `.color()`, `.hue()` or a cross-talk matrix (note 12 §6.9), which replaces the K-call canons in the examples.

### 3.5 Geometry: `rotate` and `scroll` interact badly (medium)

- **Aspect [verified].** On a 320×160 canvas, `whitney(360, 0)` draws a 74 px radial line. After `.rotate(π/2)` the line is 38 px long. Hydra's `rotate` has no aspect term [code], so every rotated Whitney figure on a wide canvas is squashed into an ellipse. The functions correct aspect inside (`p.x *= resolution.x/resolution.y`), but the correction is undone by any upstream built-in rotation.
- **Scroll wraps [verified].** `whitney(…).scrollX(.5)` leaves the centre column dark (0) and splits the figure across the edges (52). This is because `scroll*` returns `fract(_st)`.
- **Fix.**
  1. A package `coord` function `.spin(angle, zoom, cx, cy)`, an aspect-correct similarity (GLSL in note 12 §6.1), to use instead of `rotate` on beam figures and in feedback loops.
  2. Document "move a figure with `cx, cy` or `scale(1,1,1,ox,oy)`, not `scroll`".

```js
whitney(2000, r, .48, 2, .002).spin(() => time * .05).out(o0)      // stays circular at 16:9
```

### 3.6 Positional-argument ergonomics (medium–low)

- **Finding [code].**
  - There are 11–15 positional floats; `cx, cy` come last, and there are no named arguments in Hydra 1.4.
  - `radius` is the 3rd argument in `whitney`/`arabesque`, the 5th in `whitneyRose` and the 7th in `whitneyLissajous`. To set `spot` on `whitneyLissajous` you restate a, b, c, phase, radius and persp.
  - The examples do exactly this: `examples/whitney-lissajous.js` o3 passes 13 arguments to change `expo`/`strobe`.
- **Fix.**
  - Because the sources honour upstream coordinates, `cx, cy` are redundant. Use `.scale(1,1,1,ox,oy)` or `.spin(…, cx, cy)` instead, and the next major version can drop them.
  - Reorder to one scheme: `(n, ratio, …shape…, radius, spot, glow, gain, expo, strobe)`.
  - Optionally, follow `.colorize()`'s pattern and add *thin* JS conveniences that still return the chain: `proto`-free globals such as `whitney.opts({…})` that call the `setFunction` with positional arguments. Keep the native function as the primary API, so nothing is hidden from chaining.

### 3.7 Silent clamps (low)

- **Finding [code].** `n` is clamped to 1024 in `arabesque`, `whitneyRose` and `whitneyLissajous`, and to 100000 in `whitney`. `strobe` is clamped to 16. The clamps are silent: `arabesque(2000, …)` draws 1024 points.
- **Fix.** State the clamps in the header comment (partly done). Optionally, scale `spot` and `gain` so a clamped n keeps the same total light. A JS-side warning would need a wrapper, so don't add one.

### 3.8 Precision at large n (low)

- **Finding [code / derived].** `fract(ts·i)` with ts ∈ [0, 1) and i up to 10⁵ has an absolute float32 error of about i·2⁻²⁴ ≈ 0.006 turns at i = 10⁵. That is visible angular jitter on outer rings above roughly n ≈ 20000.
- **Fix.** Split i into high and low parts, `fract(fract(ts·iH)·…)`, or cap the documented n at 20000. This only matters for `whitney`.

---

## 4. Things that already compose well (keep)

- **Texture-free sources.** You can stack any number of them, mix them with `src(oN)`, and run them inside feedback without using texture slots (main doc §4: the slot limit kills multi-`src` chains).
- **Full upstream-coordinate support.** `kaleid`, `modulate`, `scale` and `repeat` all act on the figure itself, not on a rendered copy. The `whitney` gather remains exact under warps [verified + code].
- **`()=>` everywhere, plus `tonic`.** These are idiomatic Hydra dynamics.
- **With package functions** [verified]: `.persist(o0)` (trails), `.colorize()` (Scanimate levels on Whitney light), `.halo()` via `src(o1)`, and any sampler-reading instrument (`pathStreak(o1)`, `zoomStreak(o1)`, `scanBeam(o1)`, `.chrono()` via `timeHistory.record(o1)`) through an output [code].

---

## 5. Proposed changes at a glance

| # | Change | Type | Breaking? | Evidence |
|---|---|---|---|---|
| 1 | `whitneyBy` / `arabesqueBy` / `whitneyRoseBy` / `whitneyLissajousBy` (`vec4 cv` + `depth` on ratio) | src | no (new) | prototype verified |
| 2 | `.lightAlpha()` | color | no (new) | prototype verified |
| 3 | `gain ≤ 0` → linear light (pairs with `.phosphor()`) | arg semantics | no (0 is black today) | verified gain 0 = black |
| 4 | `data` mode / `whitneyData` (light, index, phase in r, g, b) or `whitneyCanon` (3 voices in r, g, b) | src | no (new) | code |
| 5 | `.spin(angle, zoom, cx, cy)` aspect-correct rotation; doc "don't scroll" | coord | no (new) | aspect + wrap verified |
| 6 | Uniform argument order; drop `cx, cy` at the next major version | signature | yes (v1) | code |
| 7 | Document clamps; precision cap | docs | no | code |
| — | Harness: also surface "program not valid" / `useProgram` warnings in `#err` | dev | — | verified blind spot |
