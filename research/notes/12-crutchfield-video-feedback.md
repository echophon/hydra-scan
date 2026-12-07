# 12 — Crutchfield, "Space-Time Dynamics in Video Feedback" (1984): the model, the phenomena, and a Hydra feedback kit

Scope: a close reading of James P. Crutchfield's *Physica D* paper [1], taken from the publisher scan. It covers the camera–monitor loop as an iterated map on images and its reaction–diffusion form, the dynamics he documents, and his case for video feedback as an analog "space-time simulator". The second half maps each part of the model onto Hydra 1.4. It separates what plain `src(o0)` feedback already does from what it lacks, and ends with a ranked list of composable chain functions. Note 03 §5 already summarised this paper from the Eigenwelt reprint, where the equations are images. This note reads the equations themselves (from page renders of the scan) and corrects that reconstruction in two places (§2.6). Citation marks are `[n]` and point to **Sources** at the end. Labels used throughout:
**[primary]** = Crutchfield's own text or equation. **[derived]** = my own maths or reading; the paper does not state it. **[uncertain]** = garbled, ambiguous, or not checked against a primary. **[est]** = a performance guess; nothing here is measured. **All GLSL in this note is UNTESTED.**

**Where this sits in the framework.** The main doc has three families: (a) raster deflection, (b) the exposure integral, (c) the vector beam (main doc §3). Video feedback is none of them. It is a **dynamical system on whole images**, `I_{n+1} = T(I_n)`. The package already has its pieces. `.persist()` is the decay term, `.halo()` is a spatial kernel, and `pathStreak` is the zoom/rotate orbit integrated within one frame. `timeHistory`/`.chrono()` hold a weighted sum of past frames. The parts that are missing are the ones that make the loop a *physical* simulator: a black border, real diffusion, a nonlinear response curve, a noise floor, and a way to look at bifurcations.

---

## Summary

1. **The model is one line, and it is linear** [primary]. Eq. (1): `I_{n+1}(x) = L·I_n(x) + s·f·I_n(bRx)`. Here L is the decay of the stored image, s = ±1 is luminance inversion, f ∈ [0, 1] is the f/stop, b is the zoom, R is a rotation by φ, and the image is 0 outside the screen. Eq. (4) adds a Gaussian diffusion term L′⟨I_n⟩_x and replaces L·I_n with a geometric sum over past images. Colour, eq. (5), turns L and L′ into 3×3 matrices whose off-diagonal entries are colour cross-talk [1, pp. 235–236].
2. **The nonlinearity is in the appendix, not the equations** [primary]. The vidicon's output goes as I^γ with γ ∈ [0.6, 0.9] and saturates above I_sat. The monitor saturates at high brightness or contrast. Noise is about 40 dB SNR, roughly 1% [1, p. 245]. Crutchfield writes that "in a first order approximation, this model summarizes the various couplings only linearly although it is clear that nonlinear couplings could be added" [1, p. 236]. **[derived]** A linear map can only decay to black or blow up. The patterns he photographs need the saturation, and in Hydra the RGBA8 clamp supplies it, unasked.
3. **The continuum form is reaction–diffusion with a nonlocal term** [primary]. Eq. (7): `dI/dt = L̄·I(x) + s·f·I(bRx) + σ∇²I(x)`. This is Turing's eq. (6), `dI/dt = F(I) + D∇²I`. The difference is that the "incoming image" couples x to the distant point bRx, so video feedback is a *nonlocal* reaction–diffusion system [1, p. 236].
4. **Physical constants** [primary]:
   - The vidicon resolves 250–300 pixels each way, and the cutoff is roughly isotropic.
   - Its storage time is τ_s ≈ 10 rasters ≈ ⅓ s, so "the system's frequency response should always be slower than 3 Hz".
   - Phosphor persistence is about one raster and "can be neglected".
   - Interlace is negligible.
   - Focus is "an easily manipulated control of the spatial diffusion rate" [1, pp. 234, 244].
5. **Phenomena he documents** [primary]:
   - fixed points: the infinite regress, log spirals, and a nine-fold equilibrium at φ = 40°;
   - **symmetry locking**: the window of φ that holds a q-fold symmetry narrows as q grows, "highly reminiscent of… temporal frequency locking";
   - limit cycles: a 7 s cycle ran for two hours;
   - three routes from periodic to aperiodic: the period lengthens, subharmonics appear, or the cycle suddenly vanishes;
   - noise-driven bursts at b > 1;
   - "quasi-attractors" with dislocations, and spatially decorrelated dynamics;
   - with luminance inversion: pinwheels, and Belousov–Zhabotinsky-like colour waves with a phase singularity at the centre [1, pp. 237–241].
6. **He does not document period-doubling in the video system** [primary]. "Spatial period-doubling" appears only as a prospect for lattice models in his ref. [13] [1, p. 242]. The temporal route he reports is "subharmonics", which he does not call period doubling. A note claiming "Crutchfield shows period-doubling cascades in video feedback" would be overstating him. Abraham's 1976 "Simulation of Cascades by Video Feedback" (his ref. [1]) is the place to look for cascades **[uncertain: not read]**.
7. **Hydra fit.** Plain `src(o0).scale(b).rotate(φ).color(f)` already gives the infinite regress, log spirals, symmetry locking, bursts and inversion pinwheels (note 03 §5). The gaps are concrete:
   - outputs **wrap** where Crutchfield's screen is **black** outside;
   - **nearest** sampling permutes pixels under rotation instead of diffusing them;
   - there is no calibrated blur, no γ/knee response and no noise floor;
   - decay stalls in 8 bits;
   - Hydra's `rotate` is not aspect-correct;
   - nothing reads out an attractor or a bifurcation.
   The shortlist (§6) is ten chain elements. Top three: `monitor()` (src: bilinear + black bezel + Gaussian focus) with `.spin()` (coord: aspect-correct bR), `.vidicon()` (color: eq. (4)'s storage and leak terms, unbiased in 8 bits; extends `.persist`), and `.tube()` (color: γ, knee, contrast, inversion).
8. **A connection to note 06.** Larry Cuba, who programmed Whitney's *Arabesque*, "generously loaned his video equipment for Plates 6 and 7" (the inversion pinwheels and colour waves) [1, p. 243].

---

## 1. The paper and its setting

- **Citation.** J. P. Crutchfield, "Space-Time Dynamics in Video Feedback", *Physica* 10D (1984) 229–245, North-Holland. He wrote it at the Center for Nonlinear Studies, Los Alamos; his permanent address was the Physics Department, UC Berkeley [1, p. 229]. The publisher scan [1] has 17 text pages, but the colour plates are **not** in the PDF I read. Their descriptions below come from his prose.
- **Origins.** "I am particularly indebted to Ralph Abraham for introducing me to video feedback" [1, p. 243]. Thanks go to Doyne Farmer and CNLS, and to "Bob Lansdon, Alice Roos, Otto Rössler, and Art Winfree" for discussions. Lansdon "introduced me to these pinwheel images" [1, p. 241 fn]. A 12-min tape, *Dynamics in the Space of Images* (1983), accompanies the paper [1, ref. 4].
- **Apparatus** [primary]: a Sony Trinicon HVC-2200 camera and a Sony Trinitron KV-1913 monitor. "The cost for this space-time simulator is a little over $1000, approximately a cheap home computer" [1, p. 232 fn].
- **Cookbook** [primary, p. 232]:
  - Place the camera 5–6 ft from the monitor.
  - Zoom until "the 'first' image of the monitor front fills 90% of the screen".
  - "Slowly tilt the camera… Try zooming in at various rotation angles between 20 and 60 degrees."
  - Ambient light matters. "A flashlight, candle, or a quick flip of the light switch" restarts a dark screen.
  - Warning: a steady bright image burns the tube after 10–20 s.
- **The thesis.** "In a very real sense, a video feedback system is a space-time simulator… I will be implicitly arguing that video feedback is a space-time analog computer" [1, p. 229]. Analog computers "only allow for the simultaneous computation of a relatively few system variables. In contrast, video feedback processes entire images, and does so rapidly" (ibid.). He ties it to cellular automata, "iterative image processing", lattice dynamical systems, and "biological morphogenesis" [1, pp. 229–230, 242].

### 1.1 Controls (Table I) [primary, p. 231]

| Group | Control | Function (his words) | Symbol in the model |
|---|---|---|---|
| Optical | zoom | spatial magnification | b |
| | focus | image clarity | σ_f (diffusion width) |
| | f/stop | attenuates incident light level | f ∈ [0, 1] |
| | rotation | relative angle of monitor and camera rasters | φ (R) |
| | translation | relative position of monitor and camera raster centers | (offset; in the simulations only) |
| Camera | light level | sensitivity of the pickup tube | (gain) |
| | luminance inversion | inverts intensity signal for each color | s = −1 |
| Monitor | brightness | overall intensity (DC level) | (bias) |
| | contrast | amplifies dynamic range (AC gain) | (gain about mid) |
| | color | attenuates colour toward black and white | (saturation) |
| | hue | relative signal strength of colours | (colour matrix) |

---

## 2. The model as Crutchfield states it

### 2.1 State space

"A single state of a video feedback system corresponds to an entire image… specified not by a small set of numbers, but rather a function I(x)." The screen is the square [−1, 1]², with (0, 0) at its centre. "Employing a 'bias intensity'", intensity is scaled to [−1, 1], where −1 is black and 1 is white. The dynamics is a map T on the space of images, `I_{n+1} = T(I_n)`, one step per raster time [1, pp. 233–235]. The system is **dissipative**: state-space volumes contract on average, so trajectories settle onto attractors [1, p. 233].

### 2.2 Eq. (1): decay plus warped incoming image [primary, p. 235]

```
I_{n+1}(x) = L·I_n(x) + s·f·I_n(b·R·x)          R = [[cos φ, sin φ], [−sin φ, cos φ]]
```

- **L** is "the intensity dissipation of the storage elements, including the monitor phosphor, but dominated by the photoconductor".
- **s** is +1, or −1 when luminance inversion is on. Because intensity is biased to [−1, 1], −I maps black to white about mid-grey **[derived]**. In 0–1 units that is `1 − I`, i.e. Hydra's `.invert()`.
- **f** is the f/stop, with f ∈ [0, 1].
- **b** is "the zoom control". "If x′ = bRx lies outside [the screen] then I_n(x′) = 0." **The boundary condition is black**, which matters for Hydra (§4.1).
- **Convention check [derived].** As written, I_{n+1}(x) = I_n(bx) moves a feature at radius ρ to ρ/b, so b > 1 *shrinks* it. The prose treats b as magnification: "zoom much less than unity → infinite regression of successively smaller images", and "spatial magnification greater than unity increases exponentially". The prose is self-consistent. To match it, sample at `R⁻¹x / b`. Hydra's `scale(b)` already does that: `scale(a)` magnifies by a (note 03 §5).

### 2.3 Eq. (2): diffusion [primary, p. 235]

```
⟨I_n(x)⟩_x = ∫_{R²} dy · I_n(y) · exp( −|y − x|² / (2(σ_f + σ_v)²) )
```

- A Gaussian spatial coupling "due to the photoconductor, but largely controlled by focus". σ_f is the focus control and σ_v the vidicon's intrinsic smoothing.
- As printed, the widths add **linearly** inside the square. Convolving two Gaussians adds them in quadrature (σ² = σ_f² + σ_v²) **[derived]**. Either form will do for a single control knob.
- The printed integral has no normalising prefactor, so L′ absorbs it **[derived]**.

### 2.4 Eqs. (3)–(4): leak and temporal storage [primary, p. 235]

```
(3)  I_{n+1}(x) = L·I_n(x) + L′·⟨I_n(x)⟩_x + s·f·I_n(bRx)
     ⟨I_n(x)⟩_τ = Σ_{i=0}^{∞} I_{n−i}(x)·L^i
(4)  I_{n+1}(x) = L·⟨I_n(x)⟩_τ + L′·⟨I_n(x)⟩_x + s·f·I_n(bRx)
```

- L′ sets "the magnitude of the intensity signal contributed (or leaked) to that at x during one raster time".
- The τ-sum models "the temporal storage and integration of images and their successive decay… a weighted sum of past images, where the decay parameter L is the same as above".
- **Structure to keep [derived].** The diffusion acts on the *stored, un-warped* image at x. The incoming warped term `I_n(bRx)` is not blurred in eq. (4). Physically, focus blurs the incoming optical image. After a few passes the two orders differ little, since blur and the similarity map nearly commute up to a rescale of σ by b. Still, the paper's order is the one to implement.
- **⟨⟩_τ is a second state** [derived]. Write `S_n = I_n + L·S_{n−1}`. Then eq. (4) is `I_{n+1} = L·S_n + L′·G∗I_n + s·f·I_n(bRx)`. That is two coupled buffers, the image and the photoconductor's charge, which suits Hydra's two-output loop (§6.2).

### 2.5 Eqs. (5)–(7): colour and the continuum [primary, p. 236]

```
(5)  I⃗_{n+1}(x) = L̄·⟨I⃗_n(x)⟩_τ + L̄′·⟨I⃗_n(x)⟩_x + s·f·I⃗_n(bRx)        L̄, L̄′: 3×3
(6)  dI⃗/dt = F⃗(I⃗) + D·∇²I⃗                                             (Turing 1952)
(7)  dI⃗(x)/dt = L̄·I⃗(x) + s·f·I⃗(bRx) + σ·∇²I⃗(x)                        σ: matrix
```

- **Colour coupling sources** [primary]:
  1. misconvergence of the monitor's beams;
  2. "non-ideal color filters and differential diffusion rates for the photoelectrons";
  3. optical aberration;
  4. electronic cross-talk.
  In L̄ and L̄′ "their diagonal elements control the color intensity decay, while their off-diagonal elements the coupling of the color signals".
- "Video feedback differs from Turing's reaction-diffusion models because of a nonlocal spatial coupling resulting from the spatial rotation and magnification" [primary].
- "Eq. (7) is the differential form of eq. (4), an integro-functional difference equation" [primary].
- **Sign [derived].** An explicit Euler step `I_{n+1} = I_n + Δt·(…)` gives `L = 1 + Δt·L̄`. Decay therefore needs L̄ < 0 on the diagonal. As printed, L̄ is "as before", which only works if it means (L − 1)/Δt. Treat it that way.

### 2.6 Corrections to note 03 §5

- Note 03 wrote `I_{n+1} = L·I_n + s·f·[G_σ ∗ I_n](bRx)`, with the blur inside the warped term. The primary puts diffusion in a **separate L′ term at x** and uses a **τ-sum** for the decay term (eq. (4)). The difference is small in effect but matters for an exact port.
- Note 03 suggested `b_hydra ≈ b^(1/2)` to match 30 frames/s at 60 fps. **This changes the spatial structure.** Symmetry order comes from the *per-pass* rotation: Plate 1's nine-fold symmetry is 360°/40° per pass. Halving φ per frame gives 18-fold symmetry **[derived]**. Keep b and φ per pass and slow the loop instead. hydra-synth exposes a global `fps` (its eval sandbox lists `fps`; `synth.fps` gates updates) [3], so `fps = 30` gives true 30 Hz passes. Only L, which is a time constant, should be rescaled.

### 2.7 The video physics (Appendix A) [primary, pp. 243–245]

| Element | Behaviour | Number |
|---|---|---|
| Vidicon photoconductor | "a leaky capacitor with spatially varying leakage"; it stores and integrates charge | ≈ 1 in² target |
| Spatial cutoff | beam dot 1–2 mils, which diffusion doubles to 3–4 mils | **250–300 px** each way, isotropic |
| Temporal cutoff | storage time τ_s ≈ 10·τ_r | τ_s ≈ ⅓ s; response **< 3 Hz** |
| Focus | moves the focal plane, giving "an easily manipulated spatial diffusion"; "by adjusting it to one side of exact focus the diffusion orientation can be inverted" | — |
| Zoom | "very small changes… quite large qualitative effects"; magnification > 1 "increases exponentially with the number of passes" | — |
| f/stop | below "some intrinsic threshold" the light dissipates completely | — |
| Brightness / contrast | DC level / AC gain; "high contrast will amplify any noise… into an observable flickering" | — |
| Phosphor | stores each raster "for a short time"; persistence ≈ one raster, "neglected" | ≈ 1/30 s |
| Interlace | two fields at 60 Hz; neglected | — |
| Noise | resistive photoconductor noise plus amplifiers | **≈ 40 dB SNR ≈ 1%** (10 mV on 1 V) |
| Vidicon response | "monotonic, but nonlinear": i_o ∝ I^γ, saturating above I_sat | **γ ∈ [0.6, 0.9]** |
| Non-uniformity | sensitivity varies over the target | ≈ 1% |
| Geometry | screen curvature when close; raster misadjustment | a few % |
| Monitor | "saturating nonlinearities… to large intensity signals and high brightness or high contrast" | — |
| Information | colour systems carry "roughly 20 bits of information per pixel", including "a random 'noise floor'" (p. 242) | — |

**Two consequences [derived].**
1. 1% noise is about 2.5 LSB in 8 bits, so the vidicon's effective resolution is about log₂(100) ≈ 6.6 bits per channel. Hydra's RGBA8 is not *coarser* than the 1984 hardware. The difference is that Hydra is noiseless and deterministic, and it rounds with a bias (§4.4).
2. τ_s ≈ 10 rasters means the real loop low-passes in time far more than one Hydra frame of feedback does. The τ-sum is the main reason real feedback looks smooth.

---

## 3. The phenomena

### 3.1 Dynamical-systems vocabulary [primary, pp. 233, 237]

The three attractor types are fixed point, limit cycle and chaotic; a footnote adds the torus. Basins can be "intimately intertwined". A **bifurcation** happens "when an attractor changes qualitatively with the smooth variation of control parameter". The points where bifurcations occur along a control path "can be quite complex: continuous arcs themselves or even Cantor sets or fractals".

### 3.2 Table II: observed behaviour → attractor [primary, p. 237]

| Observed | Attractor in image space |
|---|---|
| equilibrium image | fixed point |
| temporally repeating images | limit cycle |
| temporally aperiodic images | chaotic attractor |
| random relaxation oscillation | limit cycle with noise-modulated stability |
| spatially decorrelated dynamics (e.g. dislocations) | quasi-attractor with local fixed point / limit cycle / chaotic dynamics |
| spatially complex image | spatial attractor: fixed point / limit cycle / chaotic |
| spatially and temporally aperiodic | nontrivial combination of the above |

### 3.3 Parameter regimes [primary, pp. 237–241]

- **Extreme settings give equilibria.** This covers "small rotation, low contrast, large demagnification". At b ≪ 1 there is an "infinite regression of successively smaller images… with a bit of rotation… an overall 'logarithmic spiral' shape that winds into the origin". "On the large scale video systems are very stable."
- **Moderate settings give limit cycles.** "Because entire images repeat, individual points on the screen exhibit periodic behavior."
- **Near the limit cycles lie aperiodic sequences.** There are three routes [primary, p. 238]:
  1. "simple lengthening of the limit cycle period", e.g. from 10 s to hours;
  2. "subharmonics at frequencies lower than that of the original limit cycle… small modulations of the image's geometric structure";
  3. "suddenly at some critical parameter value, the limit cycle disappears and aperiodicity sets in".
  **[derived]** (2) is consistent with period doubling but is not identified as such. (3) reads like a crisis or a saddle-node.
- **Probing by perturbation.** "Waving a finger between the monitor and camera… the nearby complexity reveals itself by long and convoluted transients." Too large a kick changes the basin: "hand-waving perturbations will leave the screen dark, with the system requiring a 'positive' stimulus of light" [p. 238]. Near a bifurcation the transients are long (critical slowing down **[derived]**).
- **Large zoom (b > 1) gives bursts.** "The system noise is readily (and exponentially) amplified… bursts of light and color… at regular intervals or at random times". He reads this as a limit cycle with noise-modulated stability, after Farmer [p. 238].
- **Symmetry locking (Plate 1)** [p. 240]. All plates were made at φ ≈ 40° and b slightly below 1, unless stated otherwise. Plate 1 has "approximate nine-fold symmetry that comes from the rotation angle: 360/40 = 9". "The parameter window for which a given symmetry dominates decreases in width with increased order of the symmetry. For example, spatially symmetric images of period 31 occur for a much smaller rotation range than those with period 9." **[derived]** This is an Arnold-tongue structure in φ, the spatial analogue of the resonance windows in note 06, Summary 3: at rational rotation p/q the pattern locks to q-fold.
- **A 7 s limit cycle (Plate 2)** [p. 240]:
  - A green disk nucleates inside a light-blue disk and grows to 80%.
  - A red disk nucleates, with an outer ring of **nine** dots. The red disk moves outward and the dots move inward; they collide.
  - The blue annulus closes in, the screen turns light blue, and the cycle repeats.
  - The cycle was "stabilized by a very small marking near the screen's center" and "allowed to oscillate for two hours with no apparent deviation".
- **Dislocations (Plate 3)** [p. 240]:
  - The outside is a laminar region of stripes. Inside it sits a ring of nine dislocations moving CCW.
  - The centre periodically ejects thin white annuli that propagate outward, slowly acquiring CW rotation. The interface between the two is maze-like.
  - Dislocations form in pairs when a stripe breaks and annihilate when stripes coalesce [p. 239].
- **Quasi-attractors** [p. 239]. "When perturbed very similar images reappear." Such an attractor is characterised by global statistics: the relative areas of stripes and maze, the time-averaged number of dislocations, the gross symmetry.
- **Log spirals (Plate 4)** [p. 240–241]. φ = −30°, circulating clockwise outward, periodic. He gives the curve as printed: "(x, y) = (bt cos(φ log t), bt sin(φ log t)), t ∈ [0, 1]". **[derived]** With r ∝ t this is r = e^(θ/φ), a log spiral. "Budding ferns and conch shells."
- **Burst (Plate 5).** At high zoom a burst "spiralled counterclockwise out of the center in about one second". Afterwards the screen is dark with faint flicker until a large enough fluctuation arrives. "The video system's finite resolution can be seen as a graininess on a scale larger than the intrinsic discreteness."
- **Luminance inversion** [p. 241]. It "stabilizes images by amplifying contrast… sharpens boundaries".
  - Plate 6: "pinwheels" at φ = −90°. Rotation, focus or hue reverse their sense. He compares them to Winfree's rotating waves in heart tissue.
  - Plate 7: "outward spiralling 'color waves'", like BZ ion waves, at φ ≈ −40°. "Every point… has a well-defined temporal phase, except for the center where there is a phase singularity."
- **Spatial attractors from pseudo-time** [p. 239]. Intensities sampled along a curve give a "state space" reconstruction (Packard, Crutchfield, Farmer and Shaw 1980). "Data from a circle of fixed radius elucidates the rotational symmetry… data from along a radial line allows one to study radial wave propagation caused by magnification."

### 3.4 Digital simulations reproduced [primary, p. 241]

The simulations reproduced:
1. equilibria with spatial symmetry like Turing's waves;
2. fixed points stable under perturbation;
3. **metastability**: large enough kicks destroy the image;
4. logarithmic spirals;
5. "logarithmic divergence when the rasters are not centered".

"Digital simulations are many orders of magnitude slower than the space-time analog simulations." He suggests special-purpose image processors as an alternative. A GPU fragment shader is exactly that **[derived]**.

### 3.5 Variations and the simulator programme [primary, p. 242]

The possible variations he lists:
1. masking parts of the screen, to study boundary conditions;
2. "optical processing with filters, lenses, mirrors";
3. "magnets to modulate the monitor electron beam scanning";
4. two camera–monitor pairs in series;
5. "nonlinear electronic processing";
6. "a digital computer into the feedback loop via a video frame buffer".

On (5) and (6): "Each pixel and its neighbors are operated on by some (nonlinear) function… stored in a 'look-up' table". This gives local and **nonlocal** cellular automata. "With video feedback one has simple control over the nonlocality of the rules using rotation and spatial magnification, and over the number of neighboring pixels using the focus." "A monochrome system, employing an intensity threshold… could simulate binary cellular automata"; removing the threshold gives lattice dynamical systems [his ref. 13].

---

## 4. Mapping to Hydra 1.4

### 4.1 What plain `src(o0)` feedback already captures

| Model element | Hydra 1.4 | Status |
|---|---|---|
| one pass per raster, I_{n+1} = T(I_n) | `….out(o0)` reading `src(o0)`: an exact one-frame loop | ✅ T1 |
| zoom b (prose sense), rotation φ | `.scale(b).rotate(φ)` (radians; 40° = 0.698) | 🟡 T1: `rotate` is **not aspect-correct** (§4.2) |
| translation | `scale(b, 1, 1, ox, oy)` offsets | ✅ T1. **Not** `scroll`, which wraps with `fract()` [3] |
| f/stop | `.color(f, f, f)` | ✅ T1 |
| s = −1 | `.invert()` = 1 − I (the bias-centred −I) | ✅ T1 |
| contrast / brightness | `.contrast()`, `.brightness()` (contrast is about 0.5, like his AC gain) | ✅ T1 |
| colour / hue | `.saturate()`, `.hue()` (HSV, not a 3×3) | 🟡 T1 |
| L (un-warped stored term) | `.add(src(o0), L)` (add is `c0 + L·c1`) | 🟡 T1: stalls in 8 bits (§4.4) |
| saturation | the RGBA8 clamp at 1 | ✅ for free, but a hard clip, not a knee |
| two camera–monitor pairs | o0 → o1 → o0 | ✅ T1 |
| masks, mirrors, magnets | `.mask(shape())`, `.kaleid()`, `.modulate(osc())` inside the loop | ✅ T1 |
| binary CA by threshold | `.thresh()` in the loop | 🟡 T1 (no neighbourhood rule) |

### 4.2 What is missing (each item → a §6 proposal)

1. **Black outside the screen.** Crutchfield sets I(x′) = 0 for x′ off-screen. Hydra outputs **wrap** outside 0–1 (measured in this project), so `src(o0).scale(0.9)` tiles instead of leaving the dark bezel that bounds the regress. The black border is what sets the outer boundary condition of every plate. → `monitor()` §6.1.
2. **Diffusion, and nearest sampling.** Outputs are nearest-sampled (main doc §4). Under a rotation that is not a multiple of 90°, nearest resampling is close to a *permutation* of pixels: each pass shuffles values instead of averaging them **[derived]**. So the loop lacks the very diffusion (σ∇²) that eq. (7) needs and that sets the minimum feature size (the 250–300 px vidicon). Hydra has no blur built in, and multi-`src()` blurs cost a texture slot per tap (main doc §4: about 15 taps). Bilinear sampling helps but is not calibrated: it adds a position-dependent variance f(1−f) per axis per pass **[derived]**. → `monitor(…, focus)` §6.1, `.diffuse()` §6.5.
3. **Aspect.** Hydra's `rotate` does `mat2(…)·(st − 0.5)` in 0–1 coordinates with no aspect term [3]. On a 16:9 canvas each pass is A·R(φ)·A⁻¹ with A = diag(16/9, 1). That has the same eigenvalues, so the symmetry *order* survives, but every structure is an ellipse and spirals shear **[derived]**. → `.spin()` §6.1.
4. **Separate decay and gain.** The model has three independent gains: L (stored, un-warped), L′ (diffused leak) and s·f (warped incoming). In T1 they are writable, but the stored term stalls. → `.vidicon()` §6.2 (extends `.persist`).
5. **The τ-sum (photoconductor memory, τ_s ≈ 10 frames).** One-frame feedback has no second state. → two-output recipe, §6.2.
6. **An explicit nonlinear response.** γ ∈ [0.6, 0.9], a saturation knee, and the monitor's soft clip. Hydra has only the clamp, `contrast` and `posterize(bins, gamma)` (which quantises). → `.tube()` §6.3.
7. **The noise floor (≈ 1%) and the "flashlight".** Hydra is deterministic, so b > 1 bursts never start from a clean black screen, and a dark screen stays dark. → `.grain()` §6.4.
8. **Pacing.** Hydra steps at the display rate (60/120 Hz), while the paper steps at 30 Hz. Rescaling φ or b changes the symmetry (§2.6). `fps = 30` is the right knob [3]. Rescale only L, by `L^(Δt·30)`, as `hydraScanimate.keep()` already does for phosphors.
9. **8-bit quantisation effects on attractors** (§4.4).
10. **Observation: attractors and bifurcations.** Nothing in Hydra reads back state. The pseudo-time probes on a circle or a radius, and bifurcation diagrams, need an unwrap, a strip chart and a histogram. → `.unwrap()` §6.7, `columnHist()` §6.8; the space-for-parameter lattice in §6.6.
11. **Colour coupling matrices L̄, L̄′.** → `.crosstalk()` §6.9.

### 4.3 Sub-frame / continuous time

- Eq. (7) is continuous in time. Hydra applies one discrete map per frame. **[derived]** For the *linear, local* part of the model, sub-stepping within a frame is possible only for terms that don't need neighbours from the previous sub-step: the decay, the response and the warped read. Diffusion needs the whole previous image, so each diffusion sub-step costs an output pass. Two ways round it:
  - **(a) Iterate across outputs.** o0 → o1 → o2 → o3 → o0 applies the map four times per displayed frame. Each pass is a separate draw, and render order and the cross-output lag (note 04) decide whether o1 sees o0's *current* frame **[uncertain: verify]**.
  - **(b) Closed-form composition.** K passes of a pure similarity map are one map with (b^K, Kφ). The **exposure** along that orbit, light gathered while the map runs, is exactly what `pathStreak(tex, K, zoom, rotate, …)` computes in one frame. So pathStreak is the "continuous-time, linear, no-diffusion" limit of the feedback orbit **[derived]**. Feedback with `.persist` low-passes along the same orbit across frames.
- **The vidicon's own integration** (τ_s ≈ 10 frames) is a temporal low-pass. The second buffer in §6.2 reproduces it, so no sub-frame work is needed for it.

### 4.4 8-bit quantisation effects on attractors

- **Rounding stall** (measured, main doc §4 and note 08). With multiplicative decay k, a level q stops changing once q·(1 − k) < ½ LSB. k = 0.98 stalls at 24–25/255 and k = 0.90 at 5/255. In Crutchfield's terms this creates **spurious fixed points**: a dark ghost that should decay is an equilibrium of the quantised map. `.persist` already fixes it by stochastic rounding (dither).
- **Finite state space** [derived]. A deterministic map on a finite set is eventually periodic. For a full image the period bound is astronomically large and irrelevant, but locally it matters. Stalled or saturated regions become exact fixed points, and small regions can lock into short exact cycles that a noisy analog loop would never hold. Crutchfield's 1% noise is what breaks such locks in the real system.
- **Noise as physics, not only as dither** [derived]. ±½ LSB dither keeps the *mean* right. Matching the paper takes noise of about 2.5 LSB (1%), which also seeds the bursts at b > 1 and restores the "positive stimulus" behaviour. `.persist` dither plus `.grain(0.01)` covers both.
- **Saturation is a ceiling attractor.** For f·(gain) > 1 the loop runs into the 1.0 clamp. That is the nonlinearity which makes patterns possible, but it is a hard clip. `.tube()`'s knee makes the ceiling smooth, which changes where bifurcations fall. Expect parameter values to differ between hard-clip and soft-knee loops.
- **The float path.** A half-float FBO (T4, main doc §4) removes stalls and gives continuous state. It is the only route to quantitative bifurcation work, such as locating the φ windows of the symmetry tongues.

---

## 5. Overlap with the package

| Existing | What it already does for this model | Relation to §6 |
|---|---|---|
| `.persist(prev, k…, floor, dither)` (color) | L·prev + incoming, unbiased in 8 bits | `.vidicon()` **extends** it with L′·G_σ∗prev |
| `.hyperDecay`, `.afterglow`, `keep(T10)` | frame-rate-independent decay | pacing for L (§4.2 item 8) |
| `.halo(tex, radius, amount, taps)` (color) | a ring kernel with jittered taps and DITHER | `monitor`'s focus taps reuse the jitter pattern; halo itself is the wrong kernel (a ring with a moat, not a Gaussian) |
| `pathStreak(tex, K, zoom, rotate, panX, panY, …)` (src) | the similarity-map orbit, integrated within a frame | the continuous-time linear limit (§4.3b); `.spin()` uses the same conventions |
| `timeTunnel(… twist …)` | a log-spiral mapping | same curve as Plate 4 |
| `timeHistory` + `.chrono(K, every, decay, …, mode 1)` | Σ_k decay^k · I_{n−k·every}: a windowed ⟨I⟩_τ | an exact finite τ-sum (with every = 1) as an alternative to the recursive buffer of §6.2 |
| `slit()` + scroll accumulator | strip-photo accumulation | space–time diagrams for probes (§6.7–6.8) |
| `band()` / `.colorize()` | false colour by level | display of CML / attractor states |
| `hydraScanimate.tonic(rate, Q, pull)` | eases a value toward p/q with q ≤ Q | a rotation sweep that dwells on the symmetry-locking windows: `rotate(() => 2*Math.PI*tonic(1/300, 12, .9)())` |

---

## 6. Proposed chain functions (ranked)

Package style: `setFunction` chain elements, literal defaults only, and no `half` identifier. Colour functions read samplers at `gl_FragCoord.xy / resolution` (they get no `_st`), as `.persist` and `.halo` do. **All GLSL below is UNTESTED.** Costs are **[est]**. "Extends X" names the existing function whose role it generalises.

### 6.1 `monitor(tex, focus, taps, bezel)` (src) + `.spin(angle, zoom, cx, cy)` (coord): the camera's view of the screen

- **Why first.** It fixes the three gaps that decide whether plates 1–7 can appear at all: the black boundary, real diffusion, and blocky nearest resampling. The geometry stays with coordinate functions, so the user writes the loop with ordinary Hydra transforms.
- `monitor` reads `tex` at the incoming `_st`, with four upstream transforms already applied. It does bilinear filtering by hand (4 reads), a Gaussian focus over `taps` jittered points, and returns **black outside** [0, 1]², with a soft bezel of width `bezel`. Because it is a src that uses `_st`, `.spin()`, `.scale()`, `.rotate()`, `.modulate(osc())` (variation 3, magnets) and `.kaleid()` (variation 2, mirrors) all act as the camera's optics.
- `.spin(angle, zoom, cx, cy)` is an aspect-correct similarity, Crutchfield's bR in the prose sense: `zoom > 1` magnifies. It fixes the ellipse distortion of built-in `rotate` (§4.2 item 3). It is also useful outside feedback, for example with `whitney(…).spin(…)` (see the Whitney composability review).

```glsl
// spin (coord): x' = c + R(−angle)·(x − c)/zoom in aspect-correct units
vec2 a = vec2(resolution.x / resolution.y, 1.0);
vec2 d = (_st - vec2(cx, cy)) * a;
float cs = cos(angle), sn = sin(angle);
d = mat2(cs, -sn, sn, cs) * d / max(zoom, 1e-4);
return vec2(cx, cy) + d / a;
```

```glsl
// monitor (src): inputs sampler2D tex, float focus (σ, height units), float taps (≤ 16), float bezel
vec2 q = _st;
vec2 e = 1.0 / resolution.xy;
float T = clamp(floor(taps), 1.0, 16.0);
float sg = max(focus, 1e-5);
float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + time * 0.618);
vec4 acc = vec4(0.0); float ws = 0.0;
for (int k = 0; k < 16; k++) {
  float fk = float(k);
  if (fk >= T) break;
  float u = (fk + jit) / T;                       // stratified in area
  float r = sg * 2.0 * sqrt(u) * step(0.5, T);    // r = 0 when taps = 1 (pure bilinear)
  float ang = 2.3999632 * fk + 6.2831853 * jit;
  vec2 qq = q + r * vec2(cos(ang) * resolution.y / resolution.x, sin(ang));
  float w = exp(-0.5 * r * r / (sg * sg));
  vec2 pxl = qq * resolution.xy - 0.5;            // manual bilinear on a nearest-sampled FBO
  vec2 fr = fract(pxl), b0 = (floor(pxl) + 0.5) * e;
  vec4 c = mix(mix(texture2D(tex, b0), texture2D(tex, b0 + vec2(e.x, 0.0)), fr.x),
               mix(texture2D(tex, b0 + vec2(0.0, e.y)), texture2D(tex, b0 + e), fr.x), fr.y);
  acc += w * c; ws += w;
}
vec2 m = smoothstep(vec2(0.0), vec2(bezel + 1e-5), q) * smoothstep(vec2(0.0), vec2(bezel + 1e-5), 1.0 - q);
return vec4(acc.rgb / ws * m.x * m.y, 1.0);
```

- Chained example, Plate 1 settings (φ = 40°, b slightly below 1):

```js
fps = 30                                          // one pass per 1984 raster (§2.6)
monitor(o0, 0.0015, 8, 0.004).spin(0.698, 0.97)   // bR: 40°, b = 0.97
  .color(0.95, 0.95, 0.95)                         // f/stop
  .tube(0.75, 0.85, 1.25)                          // §6.3
  .vidicon(o0, 0.25, 0.08, 0.002)                  // §6.2
  .grain(0.01)                                     // §6.4
  .out(o0)
```

- Cost [est]: taps × 4 reads. 8 taps is 32 reads/px, in the `halo` range. `taps = 1` (bilinear only) is 4 reads.
- Extends: the sampling half of `pathStreak` (same transform conventions); `.spin` matches pathStreak's zoom/rotate maths.

### 6.2 `.vidicon(prev, lag, leak, sigma, dither)` (color): eq. (4)'s storage terms, unbiased in 8 bits

- `_c0` is the incoming term s·f·I(bRx), i.e. the chain before it. The function adds `lag·prev(x) + leak·G_σ∗prev(x)` read at the screen position, and stochastic rounding from `.persist`. This **separates decay (lag), diffusion leak (leak) and gain (the upstream `.color(f)`)**, which T1 feedback merges.
- **Extends `.persist`**: with leak = 0 it is persist with kr = kg = kb = lag.

```glsl
// inputs: sampler2D prev, float lag, float leak, float sigma (height units), float dither
vec2 st = gl_FragCoord.xy / resolution.xy;
vec2 px = vec2(resolution.y / resolution.x, 1.0) * sigma;   // σ in x and y, aspect-correct
vec3 old = texture2D(prev, st).rgb;
vec3 g = vec3(0.0); float ws = 0.0;
for (int j = -2; j <= 2; j++) {
  for (int i = -2; i <= 2; i++) {
    vec2 o = vec2(float(i), float(j)) * 0.5;               // 5×5 taps over ±σ
    float w = exp(-0.5 * dot(o, o));
    g += w * texture2D(prev, st + o * px).rgb; ws += w;
  }
}
vec3 v = lag * old + leak * g / ws + _c0.rgb;
vec2 hc = gl_FragCoord.xy + mod(time * 60.0, 64.0) * 5.588238;
float h = fract(52.9829189 * fract(dot(hc, vec2(0.06711056, 0.00583715))));
return vec4(max(v + dither * (h - 0.5) / 255.0, 0.0), 1.0);
```

- **The τ-sum (photoconductor memory) as a two-output recipe** [derived from §2.4]. Here S_n = I_n + L·S_{n−1}:

```js
src(o0).persist(o1, 0.7).out(o1)                    // o1 = S: the charge on the target (⟨I⟩τ, L = 0.7)
monitor(o0, 0.0015, 8).spin(0.698, 0.97).color(0.9, 0.9, 0.9)
  .add(src(o1).color(0.2, 0.2, 0.2))                // L·⟨I⟩τ   (scaled so the loop gain stays < 1 off-pattern)
  .vidicon(o0, 0.0, 0.08, 0.002)                    // L′·G∗I only
  .tube(0.75, 0.85, 1.2)
  .out(o0)
render(o0)
```

  `.chrono(K, 1, L, 0, 0, 1)` on a `timeHistory.record(o0)` gives the exact finite τ-sum instead. It is T3, and its mean mode normalises, so rescale it.
- Cost [est]: 26 reads/px.

### 6.3 `.tube(gamma, knee, contrast, bright, invert)` (color): the response curve the equations leave out

- This is the vidicon's I^γ, the monitor's contrast and brightness, a soft saturation knee, and s = −1 inversion, in one composable colour stage. It makes the nonlinearity a **control** rather than an accident of the 8-bit clamp. Expect symmetry tongues and burst thresholds to move with `knee` (§4.4).

```glsl
// defaults: gamma 0.75, knee 0.85, contrast 1.0, bright 0.0, invert 0.0
vec3 x = pow(clamp(_c0.rgb, 0.0, 1.0), vec3(gamma));       // vidicon i ∝ I^γ, γ ∈ [0.6, 0.9]
x = (x - 0.5) * contrast + 0.5 + bright;                    // monitor AC gain about mid, DC level
x = mix(x, 1.0 - x, clamp(invert, 0.0, 1.0));               // s = −1 about the bias
float kn = clamp(knee, 0.0, 0.999);
vec3 over = max(x - kn, 0.0);
x = min(x, vec3(kn)) + (1.0 - kn) * (1.0 - exp(-over / (1.0 - kn)));   // soft ceiling at 1
return vec4(max(x, 0.0), _c0.a);
```

- A `.tubeBy(cv, depth)` combine twin (contrast or gamma modulated per pixel by `_c1.r`) is worth adding only for §6.6-style spatial sweeps.
- Chained example, Plate 7 (inversion colour waves at φ ≈ −40°):

```js
monitor(o0, 0.002, 8).spin(-0.698, 0.98).hue(0.02)
  .tube(0.7, 0.8, 1.6, 0, 1).vidicon(o0, 0.2, 0.05, 0.002).grain(0.01).out(o0)
```

### 6.4 `.grain(amount, seed)` (color): the 1% noise floor

- Zero-mean white noise per pixel per frame, from the interleaved-gradient hash. The default amount is 0.01 (40 dB). It seeds the b > 1 bursts (Plate 5) and breaks the locks of §4.4.

```glsl
vec2 hc = gl_FragCoord.xy + vec2(mod(time * 60.0, 997.0) * 7.31, seed * 13.7);
vec3 h3 = fract(vec3(52.9829189, 41.31, 29.17) * fract(dot(hc, vec2(0.06711056, 0.00583715))));
return vec4(_c0.rgb + amount * 2.0 * (h3 - 0.5) * 1.732, _c0.a);    // uniform, σ = amount
```

- T1 fallback: `.add(noise(400, 8).color(0.01, 0.01, 0.01, 0))`. Hydra's `noise` is smooth simplex noise in −1…1, so it is spatially correlated, but zero-mean. Pass 0 as the alpha, because `add` sums alpha (a measured hydra-euro fact).
- **"Flashlight" kick** (T1): `.add(shape(30, 0.05, 0.03).scrollX(() => mouse.x / width - 0.5).scrollY(() => mouse.y / height - 0.5).color(.6,.6,.6,0))`. Here `scroll` wrapping is harmless.

### 6.5 `.diffuse(tex, D)` (color): σ∇² in reaction–diffusion form (eq. 7)

- Returns `_c0 + D·∇²tex` at the screen position, with a 5-point Laplacian in pixel units. **[derived]** It is stable for 0 ≤ D ≤ 0.25 per pass in 2-D explicit Euler. A pass with D adds variance 2D px² per axis, so a Gaussian σ (px) per pass corresponds to D = σ²/2. D < 0 is anti-diffusion: unstable on its own, bounded by the clamp or `.tube`. It is one reading of "one side of exact focus… inverted" **[uncertain]**.

```glsl
vec2 st = gl_FragCoord.xy / resolution.xy, e = 1.0 / resolution.xy;
vec3 c = texture2D(tex, st).rgb;
vec3 lap = texture2D(tex, st + vec2(e.x, 0.0)).rgb + texture2D(tex, st - vec2(e.x, 0.0)).rgb
         + texture2D(tex, st + vec2(0.0, e.y)).rgb + texture2D(tex, st - vec2(0.0, e.y)).rgb - 4.0 * c;
return vec4(_c0.rgb + D * lap, _c0.a);
```

- It is cheaper than `.vidicon`'s 5×5 when σ ≤ 1 px. Use it for the RD/CML recipes in §6.6.

### 6.6 `.logistic(r)` (color) + `.logisticBy(cv, r0, r1)` (combine): Crutchfield's lattice dynamical systems, and real bifurcation diagrams

- His ref. [13] studies "logistic and circle lattices", and §5 of the paper proposes video feedback as their simulator. A *local* map with a parameter that varies over space turns the screen into a bifurcation sweep: each column runs its own r, and weak coupling only blurs neighbouring r values. **This is the one place where space can stand in for a parameter axis.** The video loop itself is nonlocal (rotation and zoom mix the columns), so its sweeps must be done in time (§6.8).

```glsl
// logistic (color):   x' = r·x·(1−x) per channel
return vec4(r * _c0.rgb * (1.0 - _c0.rgb), _c0.a);
// logisticBy (combine): r = mix(r0, r1, _c1.r)  (per-pixel parameter from any chain)
float rr = mix(r0, r1, _c1.r);
return vec4(rr * _c0.rgb * (1.0 - _c0.rgb), _c0.a);
```

- A coupled map lattice, `x' = (1−ε)·f(x) + (ε/4)·Σ f(neighbours)`, takes two outputs **[derived]**:

```js
src(o0).logisticBy(gradient().r(), 2.8, 4.0).grain(0.002).out(o1)   // f(x), r from 2.8 (left) to 4.0 (right)
src(o1).diffuse(o1, 0.05).out(o0)                                     // ε/4 = 0.05 → ε = 0.2
columnHist(o0, 64, 0.004).out(o2)                                      // §6.8: the bifurcation diagram
render()
```

  A `circleMap(K, Ω)` twin, θ' = θ + Ω − (K/2π)·sin 2πθ (mod 1), gives the circle lattice. Its Arnold tongues are the 1-D cousins of the symmetry locking in Plate 1.

### 6.7 `.unwrap(cx, cy, r0, r1, turns)` (coord): pseudo-time probes

- Maps `_st.x` to angle and `_st.y` to radius r0…r1. `src(o0).unwrap(…)` then shows the feedback image's rings as rows. That is Crutchfield's "circle of fixed radius" (rotational symmetry shows as q-periodic rows) and "radial line" (outgoing waves show as slanted bands).

```glsl
vec2 a = vec2(resolution.y / resolution.x, 1.0);
float th = 6.2831853 * turns * _st.x;
float r = mix(r0, r1, _st.y);
return vec2(cx, cy) + r * vec2(cos(th), sin(th)) * a;
```

- **Space–time diagram** with the existing slit accumulator, one probe row per frame:
  `src(o3).scrollY(() => 1/height).layer(src(o0).unwrap(.5,.5,.2,.2).mask(slit(0, () => 1/height, 1))).out(o3)`.
  Here `slit(…, vertical = 1)` is a row mask; check the orientation against `_st.y` = 0 at the top **[uncertain]**.
- Extends: nothing; it is new. It complements `slit()`.

### 6.8 `columnHist(tex, K, sigma)` (src): bifurcation diagram renderer

- For an output pixel (x, y), sum over K rows of `tex` in column x: `exp(−(v(x, row) − (1 − y))² / 2σ²)`. Each column becomes a histogram of the values present, i.e. a bifurcation diagram when x is the parameter (§6.6). Applied to an unwrapped ring, it is a per-frame histogram of a probe. Strip-charted with `slit()`, it gives the *time* bifurcation diagram of a parameter swept with `()=>`, which is how to map the video loop's own routes to chaos (§3.3).

```glsl
float Kc = clamp(floor(K), 1.0, 128.0), acc = 0.0;
float v0 = 1.0 - _st.y;                                   // y = 0 at the top → value 1 at the top
for (int k = 0; k < 128; k++) {
  float fk = float(k);
  if (fk >= Kc) break;
  float v = dot(texture2D(tex, vec2(_st.x, (fk + 0.5) / Kc)).rgb, vec3(0.299, 0.587, 0.114));
  float d = (v - v0) / max(sigma, 1e-4);
  acc += exp(-0.5 * d * d);
}
return vec4(vec3(1.0 - exp(-acc * 4.0 / Kc)), 1.0);
```

- Cost [est]: K reads per pixel. K = 64 is fine at 720p.

### 6.9 `.crosstalk(rg, rb, gr, gb, br, bg)` (color): L̄, L̄′ off-diagonals (eq. 5)

- `rgb' = M·rgb` with a unit diagonal and six off-diagonal couplings (diagonal decay already lives in `.vidicon`/`.color`). Misconvergence and filter overlap are small and positive (≈ 0.02–0.1) **[est]**. Rotating couplings (rg = gb = br > 0, the others 0) drive hue-cycling waves.

```glsl
mat3 M = mat3(1.0, gr, br,   rg, 1.0, bg,   rb, gb, 1.0);   // column-major: column = source channel
return vec4(M * _c0.rgb, _c0.a);
```

### 6.10 Delay-coordinate phase portrait (T3, lowest)

- "Geometry from a time series" [his ref. 8] for a probe pixel: plot (I(t), I(t − τ)). `timeHistory` holds the frames. A src `delayPlot(px, py, lag, K)` gathers K history samples at the probe and splats a Gaussian at (I_k, I_{k−lag}) per output pixel, costing K reads. It extends `timeHistory`/`.chrono` and is useful for telling a limit cycle (closed curve) from chaos (filled region).

### Ranking rationale

1. `monitor` + `.spin`: without black borders, diffusion and true rotation, the loop is not Crutchfield's system.
2. `.vidicon`: it separates L, L′ and f, adds the τ memory, and removes 8-bit ghosts.
3. `.tube`: the nonlinearity that actually forms the patterns.
4. `.grain`: bursts, restarts, realistic noise.
5. `.diffuse`: an exact RD Laplacian.
6. `.logistic`/`By`: the lattice systems he points to, and the only honest spatial bifurcation sweep.
7. `.unwrap`.
8. `columnHist`: observation tools.
9. `.crosstalk`: colour.
10. `delayPlot`: research tool, T3.

---

## 7. Open questions

- **The plates.** The PDF I read has no colour plates. Find a scan with plates 1–7 (the Eigenwelt reprint [2] has them) and match the φ and b values per plate.
- **Hydra test plan.** Build `monitor` + `.spin` + `.vidicon` and sweep φ from 20° to 60° at b = 0.97 under `fps = 30`. Check the nine-fold window at 40° and that higher-order windows narrow. Compare hard clip vs `.tube` knee, and nearest vs bilinear vs Gaussian focus.
- **The cross-output lag** for multi-pass sub-stepping (§4.3a): does o1 read o0's current frame in one `render` tick?
- **Abraham 1976**, "Simulation of Cascades by Video Feedback" (Lect. Notes Math. 525), and **Ferrano & Häusler 1980** (Opt. Eng. 19, 442; §VI on luminance inversion stabilising) were not read. Read them for period-doubling claims and the optical-bistability analysis.
- **Crutchfield's ref. [13]** ("Spatial Complexity in Lattice Dynamical Systems: The Logistic and Circle Lattices", listed "in preparation") and **[7]** (his digital simulations). Find out whether and where these were published **[uncertain]**.
- **"Diffusion orientation can be inverted" at one side of focus.** Is this an image-plane inversion or a sign change of the effective D? Bench test it with a real camera, or find it in Ferrano & Häusler.
- **Eq. (2)'s linear sum σ_f + σ_v** vs quadrature: a typesetting choice or intended?

---

## Sources

1. James P. Crutchfield, "Space-Time Dynamics in Video Feedback", *Physica* 10D (1984) 229–245 (North-Holland). Publisher scan hosted by the author: https://csc.ucdavis.edu/~cmg/papers/Crutchfield.PhysicaD1984.pdf. I read it as `pdftotext -layout` text, with pp. 235, 236 and 240 rendered as images to read eqs. (1)–(7) and the spiral formula. Page numbers are the journal's. The PDF contains no plates. Title page (from note 03): https://csc.ucdavis.edu/~chaos/chaos/pubs/stdvf-title.html
2. The same paper, Eigenwelt der Apparatewelt reprint (Ars Electronica 1992), pp. 191ff: https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_191.pdf (used by note 03 §5; not re-read here).
3. hydra-synth 1.4.0 source, read from the local bundle used by the project's Playwright checks. `glsl-functions`: `rotate` (no aspect term), `scale`, `scrollX` (returns `fract(_st)`), `layer`, `add`, `invert`, `contrast`, `posterize`. `format-arguments` and the eval sandbox's `fps` global, with `synth.fps` gating updates. https://github.com/hydra-synth/hydra-synth
4. This project: main doc §4 (RGBA8, nearest filtering, the 0.98-decay stall at 24/255, texture-slot limit) and note 08 §2 (measured stalls at 5/255 and 25/255; `.persist` dither). Note 03 §5 (earlier reading of [1]). Note 06 (Whitney; Larry Cuba).
5. Works Crutchfield cites, **not read** here, with details as he gives them:
   - R. Abraham, "Simulation of Cascades by Video Feedback", Lect. Notes in Math. 525 (1976) 10;
   - G. Ferrano and G. Häusler, "TV Optical Feedback Systems", Opt. Eng. 19 (1980) 442;
   - A. M. Turing, "The Chemical Basis of Morphogenesis", Phil. Trans. R. Soc. B 237 (1952) 37;
   - N. H. Packard, J. P. Crutchfield, J. D. Farmer and R. S. Shaw, "Geometry from a Time Series", Phys. Rev. Lett. 45 (1980) 712;
   - A. T. Winfree, "Sudden Cardiac Death: A Problem in Topology", Sci. Am. 248(5) (1983) 144;
   - J. P. Crutchfield, *Dynamics in the Space of Images* (1983), 12-min video tape.
